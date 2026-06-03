export enum UserRole {
  ADMIN = "ADMIN",
  TEACHER = "TEACHER",
  STUDENT = "STUDENT"
}

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  passwordHash: string;
  createdAt: number;
}

export interface AdminUser extends User {
  role: UserRole.ADMIN;
}

export interface TeacherUser extends User {
  role: UserRole.TEACHER;
  assignedClasses: string[]; // e.g., ["Class 9", "Class 10", "Class 11 Commerce", "Class 12 Commerce"]
  assignedSubjects: string[]; // e.g., ["Mathematics", "Science", "Accountancy", "Economics"]
}

export interface StudentUser extends User {
  role: UserRole.STUDENT;
  assignedClass: string; // e.g., "Class 10"
  parentName: string;
  parentPhone: string;
  feeStatus: "ALL_PAID" | "PENDING";
  admissionNo: string;
}

export interface Attendance {
  id: string;
  userId: string; // Student or Teacher
  userRole: UserRole;
  date: string; // YYYY-MM-DD
  status: "PRESENT" | "ABSENT";
}

export interface HomeworkSubmission {
  studentId: string;
  studentName: string;
  submittedAt: number;
  fileName: string;
  content: string; // text response or attachment description
}

export interface Homework {
  id: string;
  title: string;
  description: string;
  classId: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD
  teacherId: string;
  teacherName: string;
  createdAt: number;
  submissions: HomeworkSubmission[];
}

export interface TestResult {
  studentId: string;
  studentName: string;
  marksObtained: number;
  remarks: string;
}

export interface Test {
  id: string;
  title: string;
  subject: string;
  classId: string;
  testDate: string; // YYYY-MM-DD
  testTime: string; // HH:MM
  maxMarks: number;
  teacherId: string;
  teacherName: string;
  createdAt: number;
  results: TestResult[]; // Admin or Teacher uploads results
}

export interface FeePayment {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  month: string; // e.g., "June 2026"
  amount: number;
  status: "PAID" | "PENDING";
  paidDate?: string; // YYYY-MM-DD
  receiptNo?: string;
  remarks?: string;
}

export interface AcademyNotification {
  id: string;
  title: string;
  message: string;
  type: "HOMEWORK" | "TEST" | "ANNOUNCEMENT" | "FEES";
  targetClassId?: string; // empty means all classes or general
  createdAt: number;
}
