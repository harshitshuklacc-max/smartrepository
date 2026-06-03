import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { UserRole } from "./src/types";

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "smart-step-academy-secret-key-123456";

// Ensure data directory exists
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, "db.json");

// Define DB structure
interface DatabaseSchema {
  users: any[];
  attendance: any[];
  homework: any[];
  tests: any[];
  fees: any[];
  notifications: any[];
}

// Inline hash function
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Inline custom JWT Token generator
function generateToken(payload: { userId: string; username: string; role: string; name: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString("base64url");
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

// Inline custom JWT Token verifier
function verifyToken(token: string): any | null {
  try {
    const [header, body, signature] = token.split(".");
    if (!header || !body || !signature) return null;
    const expectedSignature = crypto.createHmac("sha256", JWT_SECRET).update(`${header}.${body}`).digest("base64url");
    if (signature !== expectedSignature) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

// Simple cookie parser helper
function parseCookies(cookieHeader?: string): Record<string, string> {
  const list: Record<string, string> = {};
  if (!cookieHeader) return list;
  cookieHeader.split(";").forEach((cookie) => {
    const parts = cookie.split("=");
    const key = parts.shift()?.trim();
    if (key) {
      list[key] = decodeURIComponent(parts.join("="));
    }
  });
  return list;
}

// Initialize Firebase
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import firebaseConfig from "./firebase-applet-config.json";

const firebaseApp = initializeApp(firebaseConfig);
const firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

// Init database with fallback seed values
async function loadDatabaseFromFirestore(): Promise<DatabaseSchema> {
  const schema: DatabaseSchema = {
    users: [],
    attendance: [],
    homework: [],
    tests: [],
    fees: [],
    notifications: []
  };

  try {
    const usersSnap = await getDocs(collection(firestoreDb, "users"));
    schema.users = usersSnap.docs.map(doc => doc.data());

    const attendanceSnap = await getDocs(collection(firestoreDb, "attendance"));
    schema.attendance = attendanceSnap.docs.map(doc => doc.data());

    const homeworkSnap = await getDocs(collection(firestoreDb, "homework"));
    schema.homework = homeworkSnap.docs.map(doc => doc.data());

    const testsSnap = await getDocs(collection(firestoreDb, "tests"));
    schema.tests = testsSnap.docs.map(doc => doc.data());

    const feesSnap = await getDocs(collection(firestoreDb, "fees"));
    schema.fees = feesSnap.docs.map(doc => doc.data());

    const notificationsSnap = await getDocs(collection(firestoreDb, "notifications"));
    schema.notifications = notificationsSnap.docs.map(doc => doc.data());

    // Fallback seed if Firestore has no users
    if (schema.users.length === 0) {
      const initialAdmin = {
        id: "admin-root",
        username: "admin",
        name: "Academy Director",
        role: UserRole.ADMIN,
        passwordHash: hashPassword("admin123"),
        createdAt: Date.now()
      };
      await setDoc(doc(firestoreDb, "users", "admin-root"), initialAdmin);
      schema.users.push(initialAdmin);
    }

    // Ensure the specific smartstep05618 admin exists with the requested password
    const smartStepAdminIndex = schema.users.findIndex(u => u.username.toLowerCase() === "smartstep05618");
    const smartStepAdminPayload = {
      id: "admin-smartstep",
      username: "smartstep05618",
      name: "Smart Step Admin",
      role: UserRole.ADMIN,
      passwordHash: hashPassword("smartstep#123"),
      createdAt: Date.now()
    };

    if (smartStepAdminIndex === -1) {
      await setDoc(doc(firestoreDb, "users", "admin-smartstep"), smartStepAdminPayload);
      schema.users.push(smartStepAdminPayload);
    } else {
      const existingUser = schema.users[smartStepAdminIndex];
      const targetHash = hashPassword("smartstep#123");
      if (existingUser.passwordHash !== targetHash || existingUser.role !== UserRole.ADMIN) {
        existingUser.passwordHash = targetHash;
        existingUser.role = UserRole.ADMIN;
        await setDoc(doc(firestoreDb, "users", existingUser.id), existingUser);
      }
    }

    if (schema.notifications.length === 0) {
      const initialNotif = {
        id: "welcome-notif",
        title: "Welcome to Smart Step Academy ERP",
        message: "The platform is fully live. Administrators can now provision accounts for teachers and students.",
        type: "ANNOUNCEMENT",
        createdAt: Date.now()
      };
      await setDoc(doc(firestoreDb, "notifications", "welcome-notif"), initialNotif);
      schema.notifications.push(initialNotif);
    }
  } catch (err) {
    console.error("Error reading from Firestore database on startup, using local backup", err);
    if (fs.existsSync(DB_PATH)) {
      try {
        return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
      } catch {
        // use empty
      }
    }
  }

  return schema;
}

function saveDatabase(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch (e) {
    console.error("Local backup write failed", e);
  }

  // Asynchronously synchronize all tables back to Firestore
  syncToFirestoreBackground(db);
}

async function syncToFirestoreBackground(db: DatabaseSchema) {
  try {
    const promises: Promise<any>[] = [];
    db.users.forEach((u) => {
      promises.push(setDoc(doc(firestoreDb, "users", u.id), u));
    });
    db.attendance.forEach((a) => {
      promises.push(setDoc(doc(firestoreDb, "attendance", a.id), a));
    });
    db.homework.forEach((h) => {
      promises.push(setDoc(doc(firestoreDb, "homework", h.id), h));
    });
    db.tests.forEach((t) => {
      promises.push(setDoc(doc(firestoreDb, "tests", t.id), t));
    });
    db.fees.forEach((f) => {
      promises.push(setDoc(doc(firestoreDb, "fees", f.id), f));
    });
    db.notifications.forEach((n) => {
      promises.push(setDoc(doc(firestoreDb, "notifications", n.id), n));
    });
    await Promise.all(promises);
  } catch (err) {
    console.error("Background Firestore sync failed", err);
  }
}

async function deleteFromFirestore(collectionName: string, docId: string) {
  try {
    await deleteDoc(doc(firestoreDb, collectionName, docId));
  } catch (err) {
    console.error(`Error deleting doc ${docId} from col ${collectionName}:`, err);
  }
}

// Global active database instance
let dbInstance: DatabaseSchema = {
  users: [],
  attendance: [],
  homework: [],
  tests: [],
  fees: [],
  notifications: []
};

// SSE active clients
let sseClients: any[] = [];

function broadcastRealtimeUpdate(event: string, data: any) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach((client) => {
    try {
      client.res.write(payload);
    } catch {
      // client broken connection
    }
  });
}

// Middleware to parse JSON
app.use(express.json());

// Auth Middleware
app.use((req: any, res, next) => {
  const cookies = parseCookies(req.headers.cookie);
  const token = req.headers.authorization?.replace("Bearer ", "") || cookies["session_token"];
  
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      req.user = decoded;
    }
  }
  next();
});

// Require Auth Helper
function requireRole(roles: string[]) {
  return (req: any, res: express.Response, next: express.NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Authentication is required." });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden. Insufficient permissions." });
    }
    next();
  };
}

// ==========================================
// AUTH ROUTER
// ==========================================

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  const user = dbInstance.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: "Invalid username or password" });
  }

  const token = generateToken({
    userId: user.id,
    username: user.username,
    role: user.role,
    name: user.name
  });

  // Set HTTPOnly Cookie
  res.setHeader(
    "Set-Cookie",
    `session_token=${token}; Path=/; HttpOnly; Max-Age=86400; SameSite=Lax`
  );

  return res.json({
    success: true,
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      assignedClass: user.assignedClass,
      assignedClasses: user.assignedClasses,
      assignedSubjects: user.assignedSubjects,
      parentName: user.parentName,
      parentPhone: user.parentPhone
    }
  });
});

app.post("/api/auth/logout", (req, res) => {
  res.setHeader(
    "Set-Cookie",
    `session_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax`
  );
  return res.json({ success: true, message: "Logged out successfully" });
});

app.get("/api/auth/current", (req: any, res) => {
  if (!req.user) {
    return res.json({ authenticated: false });
  }
  const user = dbInstance.users.find((u) => u.id === req.user.userId);
  if (!user) {
    return res.json({ authenticated: false });
  }
  return res.json({
    authenticated: true,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      assignedClass: user.assignedClass,
      assignedClasses: user.assignedClasses,
      assignedSubjects: user.assignedSubjects,
      parentName: user.parentName,
      parentPhone: user.parentPhone
    }
  });
});

// ==========================================
// SSE STREAM FOR REAL-TIME INTERACTION
// ==========================================
app.get("/api/realtime/stream", (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive"
  });
  res.write("\n");

  const clientId = Date.now().toString();
  const newClient = { id: clientId, res };
  sseClients.push(newClient);

  req.on("close", () => {
    sseClients = sseClients.filter((c) => c.id !== clientId);
  });
});

// ==========================================
// ADMIN WORKFLOWS
// ==========================================

// Students Management
app.get("/api/admin/students", requireRole([UserRole.ADMIN]), (req, res) => {
  const students = dbInstance.users.filter((u) => u.role === UserRole.STUDENT);
  res.json(students);
});

app.post("/api/admin/students", requireRole([UserRole.ADMIN]), (req, res) => {
  const { name, assignedClass, parentName, parentPhone } = req.body;
  if (!name || !assignedClass) {
    return res.status(400).json({ error: "Name and Class assignment are required." });
  }

  // Auto-generate credentials
  const slug = name.toLowerCase().replace(/\s+/g, "").slice(0, 8);
  const randomDigits = Math.floor(100 + Math.random() * 900);
  const username = `student.${slug}${randomDigits}`;
  const temporaryPassword = `smart${Math.floor(1000 + Math.random() * 9000)}`;

  const newStudent = {
    id: `student-${crypto.randomUUID()}`,
    username,
    name,
    role: UserRole.STUDENT,
    passwordHash: hashPassword(temporaryPassword),
    assignedClass,
    parentName: parentName || "Not Provided",
    parentPhone: parentPhone || "Not Provided",
    feeStatus: "PENDING",
    admissionNo: `SSA-${Date.now().toString().slice(-6)}`,
    createdAt: Date.now()
  };

  dbInstance.users.push(newStudent);

  // Generate 3 pending fee items automatically for this student
  const months = ["June 2026", "July 2026", "August 2026"];
  months.forEach((month, idx) => {
    dbInstance.fees.push({
      id: `fee-${crypto.randomUUID()}`,
      studentId: newStudent.id,
      studentName: newStudent.name,
      classId: newStudent.assignedClass,
      month,
      amount: assignedClass.includes("11") || assignedClass.includes("12") ? 2500 : 1800,
      status: "PENDING"
    });
  });

  saveDatabase(dbInstance);

  // Send real-time announcement
  const announcement = {
    id: `notif-${crypto.randomUUID()}`,
    title: "New Student Admitted",
    message: `${newStudent.name} has enrolled in ${newStudent.assignedClass}.`,
    type: "ANNOUNCEMENT",
    createdAt: Date.now()
  };
  dbInstance.notifications.unshift(announcement);
  saveDatabase(dbInstance);

  broadcastRealtimeUpdate("notification", announcement);
  broadcastRealtimeUpdate("student_change", { action: "add", student: newStudent });

  res.json({
    success: true,
    student: newStudent,
    generatedUsername: username,
    generatedPassword: temporaryPassword
  });
});

app.put("/api/admin/students/:id", requireRole([UserRole.ADMIN]), (req, res) => {
  const { id } = req.params;
  const { name, assignedClass, parentName, parentPhone, action } = req.body;
  
  const studentIdx = dbInstance.users.findIndex((u) => u.id === id && u.role === UserRole.STUDENT);
  if (studentIdx === -1) {
    return res.status(404).json({ error: "Student not found" });
  }

  if (action === "PROMOTE") {
    // Promote logic e.g Class 9 -> Class 10
    const prevClass = dbInstance.users[studentIdx].assignedClass;
    let nextClass = prevClass;
    if (prevClass === "Class 5") nextClass = "Class 6";
    else if (prevClass === "Class 6") nextClass = "Class 7";
    else if (prevClass === "Class 7") nextClass = "Class 8";
    else if (prevClass === "Class 8") nextClass = "Class 9";
    else if (prevClass === "Class 9") nextClass = "Class 10";
    else if (prevClass === "Class 10") nextClass = "Class 11 Commerce";
    else if (prevClass === "Class 11 Commerce") nextClass = "Class 12 Commerce";
    else if (prevClass === "Class 12 Commerce") nextClass = "Graduate/Alumni";

    dbInstance.users[studentIdx].assignedClass = nextClass;
    saveDatabase(dbInstance);

    const promotionNotif = {
      id: `notif-${crypto.randomUUID()}`,
      title: "Student Promoted academically",
      message: `${dbInstance.users[studentIdx].name} was promoted from ${prevClass} to ${nextClass}.`,
      type: "ANNOUNCEMENT",
      createdAt: Date.now()
    };
    dbInstance.notifications.unshift(promotionNotif);
    saveDatabase(dbInstance);
    broadcastRealtimeUpdate("notification", promotionNotif);
    return res.json({ success: true, student: dbInstance.users[studentIdx] });
  }

  // General Update
  if (name) dbInstance.users[studentIdx].name = name;
  if (assignedClass) dbInstance.users[studentIdx].assignedClass = assignedClass;
  if (parentName) dbInstance.users[studentIdx].parentName = parentName;
  if (parentPhone) dbInstance.users[studentIdx].parentPhone = parentPhone;

  saveDatabase(dbInstance);
  broadcastRealtimeUpdate("student_change", { action: "update", student: dbInstance.users[studentIdx] });
  res.json({ success: true, student: dbInstance.users[studentIdx] });
});

app.delete("/api/admin/students/:id", requireRole([UserRole.ADMIN]), (req, res) => {
  const { id } = req.params;
  const exists = dbInstance.users.some((u) => u.id === id && u.role === UserRole.STUDENT);
  if (!exists) {
    return res.status(404).json({ error: "Student not found" });
  }

  // Fetch items to prune from Firestore before altering arrays
  const feesToRemove = dbInstance.fees.filter((f) => f.studentId === id);
  const attendanceToRemove = dbInstance.attendance.filter((a) => a.userId === id);

  dbInstance.users = dbInstance.users.filter((u) => u.id !== id);
  // Clean up related fees & metrics
  dbInstance.fees = dbInstance.fees.filter((f) => f.studentId !== id);
  dbInstance.attendance = dbInstance.attendance.filter((a) => a.userId !== id);

  saveDatabase(dbInstance);

  // Clean from Firestore database
  deleteFromFirestore("users", id);
  feesToRemove.forEach((f) => deleteFromFirestore("fees", f.id));
  attendanceToRemove.forEach((a) => deleteFromFirestore("attendance", a.id));

  broadcastRealtimeUpdate("student_change", { action: "delete", id });
  res.json({ success: true, message: "Student deleted successfully" });
});

// Teachers Management
app.get("/api/admin/teachers", requireRole([UserRole.ADMIN]), (req, res) => {
  const teachers = dbInstance.users.filter((u) => u.role === UserRole.TEACHER);
  res.json(teachers);
});

app.post("/api/admin/teachers", requireRole([UserRole.ADMIN]), (req, res) => {
  const { name, assignedClasses, assignedSubjects } = req.body;
  if (!name || !assignedClasses || !assignedSubjects || assignedClasses.length === 0) {
    return res.status(400).json({ error: "Name, Assigned Classes and Subjects are required." });
  }

  // Auto-generate credentials
  const slug = name.toLowerCase().replace(/\s+/g, "").slice(0, 8);
  const randomDigits = Math.floor(100 + Math.random() * 900);
  const username = `teacher.${slug}${randomDigits}`;
  const password = `teach${Math.floor(1000 + Math.random() * 9000)}`;

  const newTeacher = {
    id: `teacher-${crypto.randomUUID()}`,
    username,
    name,
    role: UserRole.TEACHER,
    passwordHash: hashPassword(password),
    assignedClasses,
    assignedSubjects,
    createdAt: Date.now()
  };

  dbInstance.users.push(newTeacher);
  saveDatabase(dbInstance);

  const announcement = {
    id: `notif-${crypto.randomUUID()}`,
    title: "New Faculty Appointed",
    message: `${newTeacher.name} has joined Smart Step Academy as an instructor.`,
    type: "ANNOUNCEMENT",
    createdAt: Date.now()
  };
  dbInstance.notifications.unshift(announcement);
  saveDatabase(dbInstance);

  broadcastRealtimeUpdate("notification", announcement);
  broadcastRealtimeUpdate("teacher_change", { action: "add", teacher: newTeacher });

  res.json({
    success: true,
    teacher: newTeacher,
    generatedUsername: username,
    generatedPassword: password
  });
});

app.put("/api/admin/teachers/:id", requireRole([UserRole.ADMIN]), (req, res) => {
  const { id } = req.params;
  const { name, assignedClasses, assignedSubjects } = req.body;

  const idx = dbInstance.users.findIndex((u) => u.id === id && u.role === UserRole.TEACHER);
  if (idx === -1) {
    return res.status(404).json({ error: "Teacher not found" });
  }

  if (name) dbInstance.users[idx].name = name;
  if (assignedClasses) dbInstance.users[idx].assignedClasses = assignedClasses;
  if (assignedSubjects) dbInstance.users[idx].assignedSubjects = assignedSubjects;

  saveDatabase(dbInstance);
  broadcastRealtimeUpdate("teacher_change", { action: "update", teacher: dbInstance.users[idx] });
  res.json({ success: true, teacher: dbInstance.users[idx] });
});

app.delete("/api/admin/teachers/:id", requireRole([UserRole.ADMIN]), (req, res) => {
  const { id } = req.params;
  const exists = dbInstance.users.some((u) => u.id === id && u.role === UserRole.TEACHER);
  if (!exists) {
    return res.status(404).json({ error: "Teacher not found" });
  }

  const attendanceToRemove = dbInstance.attendance.filter((a) => a.userId === id);

  dbInstance.users = dbInstance.users.filter((u) => u.id !== id);
  dbInstance.attendance = dbInstance.attendance.filter((a) => a.userId !== id);

  saveDatabase(dbInstance);

  // Clean from Firestore database
  deleteFromFirestore("users", id);
  attendanceToRemove.forEach((a) => deleteFromFirestore("attendance", a.id));

  broadcastRealtimeUpdate("teacher_change", { action: "delete", id });
  res.json({ success: true, message: "Teacher deleted successfully" });
});

// Admin Fee Management
app.get("/api/admin/fees", requireRole([UserRole.ADMIN]), (req, res) => {
  res.json(dbInstance.fees);
});

app.post("/api/admin/fees/:id/pay", requireRole([UserRole.ADMIN]), (req, res) => {
  const { id } = req.params;
  const fIdx = dbInstance.fees.findIndex((f) => f.id === id);
  if (fIdx === -1) {
    return res.status(404).json({ error: "Fee record not found" });
  }

  dbInstance.fees[fIdx].status = "PAID";
  dbInstance.fees[fIdx].paidDate = new Date().toISOString().split("T")[0];
  dbInstance.fees[fIdx].receiptNo = `REC-${Date.now().toString().slice(-6)}`;

  // Update corresponding student status
  const studentIdx = dbInstance.users.findIndex((u) => u.id === dbInstance.fees[fIdx].studentId);
  if (studentIdx !== -1) {
    // If there are no other pending fees, mark as paid
    const pendingCount = dbInstance.fees.filter((f) => f.studentId === dbInstance.fees[fIdx].studentId && f.status === "PENDING" && f.id !== id).length;
    dbInstance.users[studentIdx].feeStatus = pendingCount === 0 ? "ALL_PAID" : "PENDING";
  }

  saveDatabase(dbInstance);

  const receiptNotif = {
    id: `notif-${crypto.randomUUID()}`,
    title: "Fee Receipt Generated",
    message: `Receipt generated for ${dbInstance.fees[fIdx].studentName}. Invoice number ${dbInstance.fees[fIdx].receiptNo} for ${dbInstance.fees[fIdx].month} is now PAID.`,
    type: "FEES",
    createdAt: Date.now()
  };
  dbInstance.notifications.unshift(receiptNotif);
  saveDatabase(dbInstance);

  broadcastRealtimeUpdate("notification", receiptNotif);
  broadcastRealtimeUpdate("fee_update", dbInstance.fees[fIdx]);

  res.json({ success: true, fee: dbInstance.fees[fIdx] });
});

app.post("/api/admin/fees/remind", requireRole([UserRole.ADMIN]), (req, res) => {
  const { studentId, month } = req.body;
  const student = dbInstance.users.find((u) => u.id === studentId);
  if (!student) return res.status(404).json({ error: "Student not found" });

  const reminder = {
    id: `notif-${crypto.randomUUID()}`,
    title: "Pending Fee Reminder",
    message: `Attention Parent of ${student.name} (${student.assignedClass}): The tuition fee for ${month || "this month"} is pending. Please complete payment.`,
    type: "FEES",
    createdAt: Date.now()
  };
  dbInstance.notifications.unshift(reminder);
  saveDatabase(dbInstance);

  broadcastRealtimeUpdate("notification", reminder);

  res.json({ success: true, message: "Reminder sent successfully" });
});

// Admin Reports and Dashboard Analytics
app.get("/api/admin/analytics", requireRole([UserRole.ADMIN]), (req, res) => {
  const totalStudents = dbInstance.users.filter((u) => u.role === UserRole.STUDENT).length;
  const totalTeachers = dbInstance.users.filter((u) => u.role === UserRole.TEACHER).length;
  
  const paidFees = dbInstance.fees.filter((f) => f.status === "PAID");
  const pendingFees = dbInstance.fees.filter((f) => f.status === "PENDING");
  
  const collectedAmount = paidFees.reduce((acc, f) => acc + f.amount, 0);
  const pendingAmount = pendingFees.reduce((acc, f) => acc + f.amount, 0);

  // Sample quick overview statistics
  res.json({
    totalStudents,
    totalTeachers,
    collectedAmount,
    pendingAmount,
    homeworkCount: dbInstance.homework.length,
    testsCount: dbInstance.tests.length
  });
});

// General Notifications dispatch by admin
app.post("/api/admin/announcements", requireRole([UserRole.ADMIN]), (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) {
    return res.status(400).json({ error: "Title and message are required." });
  }

  const announcement = {
    id: `notif-${crypto.randomUUID()}`,
    title,
    message,
    type: "ANNOUNCEMENT" as const,
    createdAt: Date.now()
  };

  dbInstance.notifications.unshift(announcement);
  saveDatabase(dbInstance);
  broadcastRealtimeUpdate("notification", announcement);

  res.json({ success: true, announcement });
});

// ==========================================
// TEACHER WORKFLOWS
// ==========================================

// Middleware validation that current user is a teacher
app.get("/api/teacher/my-classes", requireRole([UserRole.TEACHER]), (req: any, res) => {
  const teacher = dbInstance.users.find((u) => u.id === req.user.userId);
  res.json({
    classes: teacher?.assignedClasses || [],
    subjects: teacher?.assignedSubjects || []
  });
});

// Get homework for class target
app.get("/api/teacher/homework", requireRole([UserRole.TEACHER]), (req: any, res) => {
  const homeworkList = dbInstance.homework.filter((h) => h.teacherId === req.user.userId);
  res.json(homeworkList);
});

app.post("/api/teacher/homework", requireRole([UserRole.TEACHER]), (req: any, res) => {
  const { title, description, classId, subject, dueDate } = req.body;
  if (!title || !classId || !subject || !dueDate) {
    return res.status(400).json({ error: "Title, Class, Subject, and Due Date are required." });
  }

  const newHomework = {
    id: `homework-${crypto.randomUUID()}`,
    title,
    description: description || "",
    classId,
    subject,
    dueDate,
    teacherId: req.user.userId,
    teacherName: req.user.name,
    createdAt: Date.now(),
    submissions: []
  };

  dbInstance.homework.unshift(newHomework);
  
  // Auto announce to students in class
  const hwNotif = {
    id: `notif-${crypto.randomUUID()}`,
    title: `New Homework: ${subject}`,
    message: `${req.user.name} posted homework for ${classId} of ${subject}. Deadline: ${dueDate}.`,
    type: "HOMEWORK" as const,
    targetClassId: classId,
    createdAt: Date.now()
  };

  dbInstance.notifications.unshift(hwNotif);
  saveDatabase(dbInstance);

  broadcastRealtimeUpdate("notification", hwNotif);
  broadcastRealtimeUpdate("homework_new", newHomework);

  res.json({ success: true, homework: newHomework });
});

app.delete("/api/teacher/homework/:id", requireRole([UserRole.TEACHER]), (req: any, res) => {
  const { id } = req.params;
  const index = dbInstance.homework.findIndex((h) => h.id === id && h.teacherId === req.user.userId);
  if (index === -1) {
    return res.status(444).json({ error: "Homework assignment not found or unauthorised." });
  }

  dbInstance.homework.splice(index, 1);
  saveDatabase(dbInstance);

  // Clean from Firestore database
  deleteFromFirestore("homework", id);

  res.json({ success: true, message: "Homework removed successfully" });
});

// Schedules Test
app.get("/api/teacher/tests", requireRole([UserRole.TEACHER]), (req: any, res) => {
  const tests = dbInstance.tests.filter((t) => t.teacherId === req.user.userId);
  res.json(tests);
});

app.post("/api/teacher/tests", requireRole([UserRole.TEACHER]), (req: any, res) => {
  const { title, subject, classId, testDate, testTime, maxMarks } = req.body;
  if (!title || !subject || !classId || !testDate || !testTime || !maxMarks) {
    return res.status(400).json({ error: "Complete test parameters are required." });
  }

  const newTest = {
    id: `test-${crypto.randomUUID()}`,
    title,
    subject,
    classId,
    testDate,
    testTime,
    maxMarks: Number(maxMarks),
    teacherId: req.user.userId,
    teacherName: req.user.name,
    createdAt: Date.now(),
    results: []
  };

  dbInstance.tests.unshift(newTest);

  // Send real-time notification
  const testNotif = {
    id: `notif-${crypto.randomUUID()}`,
    title: `Calculated Test: ${subject}`,
    message: `Test scheduled for ${classId} on ${testDate} at ${testTime}. Cover chapters correctly.`,
    type: "TEST" as const,
    targetClassId: classId,
    createdAt: Date.now()
  };

  dbInstance.notifications.unshift(testNotif);
  saveDatabase(dbInstance);

  broadcastRealtimeUpdate("notification", testNotif);
  broadcastRealtimeUpdate("test_new", newTest);

  res.json({ success: true, test: newTest });
});

// Update test marks/results
app.post("/api/teacher/tests/:id/results", requireRole([UserRole.TEACHER]), (req: any, res) => {
  const { id } = req.params;
  const { results } = req.body; // array of { studentId, studentName, marksObtained, remarks }
  
  const testIdx = dbInstance.tests.findIndex((t) => t.id === id && t.teacherId === req.user.userId);
  if (testIdx === -1) {
    return res.status(404).json({ error: "Test representation not found matching this account." });
  }

  dbInstance.tests[testIdx].results = results;
  saveDatabase(dbInstance);

  const resultNotif = {
    id: `notif-${crypto.randomUUID()}`,
    title: `Results Declared: ${dbInstance.tests[testIdx].subject}`,
    message: `Academic scores have been uploaded for ${dbInstance.tests[testIdx].title}. Students can review their results in the portal.`,
    type: "TEST" as const,
    targetClassId: dbInstance.tests[testIdx].classId,
    createdAt: Date.now()
  };

  dbInstance.notifications.unshift(resultNotif);
  saveDatabase(dbInstance);

  broadcastRealtimeUpdate("notification", resultNotif);

  res.json({ success: true, test: dbInstance.tests[testIdx] });
});

// ==========================================
// ATTENDANCE SYSTEMS
// ==========================================

// Mark self attendance teachers or mark students
app.get("/api/attendance", (req: any, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
  
  if (req.user.role === UserRole.STUDENT) {
    const list = dbInstance.attendance.filter((a) => a.userId === req.user.userId);
    return res.json(list);
  } else {
    // Admin or Teacher sees everything
    res.json(dbInstance.attendance);
  }
});

// Post individual (self or student) attendance
app.post("/api/attendance", (req: any, res) => {
  if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
  
  const { date, status, targetUserId } = req.body;
  if (!date || !status) {
    return res.status(400).json({ error: "Date and Status are required." });
  }

  const identityId = targetUserId || req.user.userId;
  const user = dbInstance.users.find((u) => u.id === identityId);
  if (!user) return res.status(404).json({ error: "User identity does not exist." });

  // Prevent multiple records for the exact same date & entity
  const existingIdx = dbInstance.attendance.findIndex((a) => a.userId === identityId && a.date === date);
  if (existingIdx !== -1) {
    dbInstance.attendance[existingIdx].status = status;
  } else {
    dbInstance.attendance.push({
      id: `att-${crypto.randomUUID()}`,
      userId: identityId,
      userRole: user.role,
      date,
      status
    });
  }

  saveDatabase(dbInstance);
  broadcastRealtimeUpdate("attendance_change", { userId: identityId, date, status });

  res.json({ success: true });
});

// ==========================================
// STUDENT WORKFLOWS
// ==========================================

// Get Homework matching Student's Class
app.get("/api/student/homework", requireRole([UserRole.STUDENT]), (req: any, res) => {
  const student = dbInstance.users.find((u) => u.id === req.user.userId);
  if (!student) return res.status(404).json({ error: "Student profile mismatch." });

  const list = dbInstance.homework.filter((h) => h.classId === student.assignedClass);
  res.json(list);
});

// Submit Homework execution
app.post("/api/student/homework/:id/submit", requireRole([UserRole.STUDENT]), (req: any, res) => {
  const { id } = req.params;
  const { content, fileName } = req.body;

  const hwIdx = dbInstance.homework.findIndex((h) => h.id === id);
  if (hwIdx === -1) {
    return res.status(404).json({ error: "Homework module not found." });
  }

  // Add submission
  const newSubmission = {
    studentId: req.user.userId,
    studentName: req.user.name,
    submittedAt: Date.now(),
    fileName: fileName || "text_response.md",
    content: content || "Submitted via Smart Step portal."
  };

  // Remove existing submission from same student if re-submitting
  dbInstance.homework[hwIdx].submissions = dbInstance.homework[hwIdx].submissions.filter((s) => s.studentId !== req.user.userId);
  dbInstance.homework[hwIdx].submissions.push(newSubmission);

  saveDatabase(dbInstance);
  broadcastRealtimeUpdate("homework_submit", { homeworkId: id, submission: newSubmission });

  res.json({ success: true, homework: dbInstance.homework[hwIdx] });
});

// Get Tests matching Student's Class
app.get("/api/student/tests", requireRole([UserRole.STUDENT]), (req: any, res) => {
  const student = dbInstance.users.find((u) => u.id === req.user.userId);
  if (!student) return res.status(404).json({ error: "Student profile mismatch." });

  const list = dbInstance.tests.filter((t) => t.classId === student.assignedClass);
  res.json(list);
});

// Get Student individual Fees balance
app.get("/api/student/fees", requireRole([UserRole.STUDENT]), (req: any, res) => {
  const payments = dbInstance.fees.filter((f) => f.studentId === req.user.userId);
  res.json(payments);
});

// ==========================================
// CENTRAL NOTIFICATION READ
// ==========================================
app.get("/api/notifications", (req: any, res) => {
  if (!req.user) {
    // Public updates only
    const publicUpdates = dbInstance.notifications.slice(0, 5);
    return res.json(publicUpdates);
  }

  if (req.user.role === UserRole.ADMIN) {
    return res.json(dbInstance.notifications);
  } else if (req.user.role === UserRole.TEACHER) {
    // Teachers get general announcements
    return res.json(dbInstance.notifications.filter((n) => !n.targetClassId));
  } else {
    // Students get general plus class-specific
    const student = dbInstance.users.find((u) => u.id === req.user.userId);
    const classId = student?.assignedClass;
    return res.json(dbInstance.notifications.filter((n) => !n.targetClassId || n.targetClassId === classId));
  }
});

// Get classmates for test lists or attendance
app.get("/api/class-students/:classId", requireRole([UserRole.TEACHER, UserRole.ADMIN]), (req, res) => {
  const { classId } = req.params;
  const list = dbInstance.users.filter((u) => u.role === UserRole.STUDENT && u.assignedClass === classId);
  res.json(list);
});


// Serves public or compiled react resources under production mode
async function startServer() {
  // Pull from Cloud Firestore first
  dbInstance = await loadDatabaseFromFirestore();

  // Dual-assurance check to make sure smartstep05618 is in dbInstance.users list
  const smartStepAdminIdx = dbInstance.users.findIndex(u => u.username.toLowerCase() === "smartstep05618");
  const smartStepAdminPayload = {
    id: "admin-smartstep",
    username: "smartstep05618",
    name: "Smart Step Admin",
    role: UserRole.ADMIN,
    passwordHash: hashPassword("smartstep#123"),
    createdAt: Date.now()
  };

  if (smartStepAdminIdx === -1) {
    dbInstance.users.push(smartStepAdminPayload);
    saveDatabase(dbInstance); // Writes back local backup and background syncs to Firestore
  } else {
    const existing = dbInstance.users[smartStepAdminIdx];
    const targetHash = hashPassword("smartstep#123");
    if (existing.passwordHash !== targetHash || existing.role !== UserRole.ADMIN) {
      existing.passwordHash = targetHash;
      existing.role = UserRole.ADMIN;
      saveDatabase(dbInstance);
    }
  }

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Step Academy Backend Server active on port ${PORT}`);
  });
}

startServer();
