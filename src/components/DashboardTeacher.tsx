import React, { useState } from "react";
import { User, TeacherUser, Homework, Test, StudentUser, AcademyNotification } from "../types";
type HomeworkAssignment = Homework;
type ScheduledTest = Test;
import { 
  BookOpen, Calendar, Clock, Check, Plus, Trash2, Edit2, 
  RefreshCw, ClipboardList, PenTool, ClipboardCheck, ArrowUpRight, CheckCircle, Award 
} from "lucide-react";

interface DashboardTeacherProps {
  currentUser: User;
  onLogout: () => void;
  notifications: AcademyNotification[];
}

export const DashboardTeacher: React.FC<DashboardTeacherProps> = ({ currentUser, onLogout, notifications }) => {
  const teacherData = currentUser as TeacherUser;
  const [activeTab, setActiveTab] = useState<"classes" | "homework" | "tests" | "attendance">("classes");
  
  // Loaded collections
  const [homework, setHomework] = useState<HomeworkAssignment[]>([]);
  const [tests, setTests] = useState<ScheduledTest[]>([]);
  const [classStudents, setClassStudents] = useState<StudentUser[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>(teacherData.assignedClasses?.[0] || "Class 5");
  const [loading, setLoading] = useState(false);

  // Homework dispatch state
  const [newHw, setNewHw] = useState({
    title: "",
    description: "",
    subject: teacherData.assignedSubjects?.[0] || "Mathematics",
    classId: teacherData.assignedClasses?.[0] || "Class 5",
    dueDate: ""
  });

  // Test schedule state
  const [newTest, setNewTest] = useState({
    title: "",
    subject: teacherData.assignedSubjects?.[0] || "Mathematics",
    classId: teacherData.assignedClasses?.[0] || "Class 5",
    testDate: "",
    testTime: "",
    maxMarks: 50
  });

  // Test grading process state
  const [gradingTestId, setGradingTestId] = useState<string | null>(null);
  const [graderMarks, setGraderMarks] = useState<Record<string, { marks: number; remarks: string }>>({});

  // Instructor Attendance grid state
  const [teacherAttendance, setTeacherAttendance] = useState<{ date: string; status: "PRESENT" | "ABSENT" }[]>([]);
  const [markingClassAttendance, setMarkingClassAttendance] = useState<Record<string, "PRESENT" | "ABSENT">>({});

  const [notificationMsg, setNotificationMsg] = useState("");

  const fetchHomework = async () => {
    try {
      const res = await fetch("/api/teacher/homework");
      if (res.ok) setHomework(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTests = async () => {
    try {
      const res = await fetch("/api/teacher/tests");
      if (res.ok) setTests(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchClassStudents = async (cls: string) => {
    try {
      const res = await fetch(`/api/class-students/${cls}`);
      if (res.ok) {
        const students = await res.json();
        setClassStudents(students);
        
        // Initialize attendance values
        const initialMap: Record<string, "PRESENT" | "ABSENT"> = {};
        students.forEach((s: StudentUser) => {
          initialMap[s.id] = "PRESENT";
        });
        setMarkingClassAttendance(initialMap);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTeacherAttendance = async () => {
    try {
      const res = await fetch("/api/teacher/attendance");
      if (res.ok) setTeacherAttendance(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([
      fetchHomework(), 
      fetchTests(), 
      fetchClassStudents(selectedClass),
      fetchTeacherAttendance()
    ]);
    setLoading(false);
  };

  React.useEffect(() => {
    loadAll();
  }, [selectedClass]);

  const handleSelfMarkPresent = async () => {
    try {
      const todayString = new Date().toISOString().split("T")[0];
      const res = await fetch("/api/teacher/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: todayString, status: "PRESENT" })
      });
      if (res.ok) {
        setNotificationMsg("Class check-in successful. Your attendance is captured!");
        setTimeout(() => setNotificationMsg(""), 3000);
        fetchTeacherAttendance();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHw.title || !newHw.dueDate) {
      alert("Please complete core details");
      return;
    }
    try {
      const res = await fetch("/api/teacher/homework", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newHw)
      });
      if (res.ok) {
        setNewHw({
          title: "",
          description: "",
          subject: teacherData.assignedSubjects?.[0] || "Mathematics",
          classId: teacherData.assignedClasses?.[0] || "Class 5",
          dueDate: ""
        });
        setNotificationMsg("Homework assignment dispatched to student terminals!");
        setTimeout(() => setNotificationMsg(""), 3000);
        fetchHomework();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteHomework = async (id: string) => {
    if (!confirm("Remove this homework assignment?")) return;
    try {
      const res = await fetch(`/api/teacher/homework/${id}`, { method: "DELETE" });
      if (res.ok) fetchHomework();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTest.title || !newTest.testDate || !newTest.testTime) {
      alert("Please enter title and date details");
      return;
    }
    try {
      const res = await fetch("/api/teacher/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTest)
      });
      if (res.ok) {
        setNewTest({
          title: "",
          subject: teacherData.assignedSubjects?.[0] || "Mathematics",
          classId: teacherData.assignedClasses?.[0] || "Class 5",
          testDate: "",
          testTime: "",
          maxMarks: 50
        });
        setNotificationMsg("Assessment parameters scheduled and broadcasted!");
        setTimeout(() => setNotificationMsg(""), 3000);
        fetchTests();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const startGrading = (test: ScheduledTest) => {
    setGradingTestId(test.id);
    const map: Record<string, { marks: number; remarks: string }> = {};
    classStudents.forEach(st => {
      const priorResult = test.results?.find((r: any) => r.studentId === st.id);
      map[st.id] = {
        marks: priorResult ? priorResult.marksObtained : 0,
        remarks: priorResult ? priorResult.remarks : "Sufficient performance"
      };
    });
    setGraderMarks(map);
  };

  const handleSaveGrades = async (testId: string) => {
    try {
      const resultsArray = Object.entries(graderMarks).map(([studentId, data]) => {
        const graderData = data as { marks: number; remarks: string };
        return {
          studentId,
          studentName: classStudents.find(st => st.id === studentId)?.name || "Unknown Student",
          marksObtained: Number(graderData.marks),
          remarks: graderData.remarks
        };
      });

      const res = await fetch(`/api/teacher/tests/${testId}/results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ results: resultsArray })
      });

      if (res.ok) {
        setGradingTestId(null);
        setNotificationMsg("Student marks sheet securely logged and saved!");
        setTimeout(() => setNotificationMsg(""), 3000);
        fetchTests();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkClassAttendance = async () => {
    try {
      const todayString = new Date().toISOString().split("T")[0];
      const attendanceRecords = Object.entries(markingClassAttendance).map(([studentId, status]) => ({
        studentId,
        date: todayString,
        status
      }));

      const res = await fetch("/api/teacher/class-attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: selectedClass,
          date: todayString,
          records: attendanceRecords
        })
      });

      if (res.ok) {
        setNotificationMsg(`Daily attendance recorded successfully for ${selectedClass}!`);
        setTimeout(() => setNotificationMsg(""), 3000);
      } else {
        alert("Submission failed");
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div id="teacher-portal" className="min-h-screen bg-[#030508] text-slate-100 flex flex-col md:flex-row relative overflow-hidden font-sans">
      {/* Background ambient spots */}
      <div className="absolute top-[-250px] left-[-250px] w-96 h-96 bg-cyan-500/5 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute bottom-[-150px] right-[-150px] w-96 h-96 bg-indigo-505/5 rounded-full blur-[110px] pointer-events-none" />

      {/* Teacher Navigation Sidebar */}
      <aside className="w-full md:w-64 bg-white/[0.01] backdrop-blur-xl border-b md:border-b-0 md:border-r border-white/[0.04] p-6 flex flex-col justify-between relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <span className="p-2.5 bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-600 rounded-xl text-white shadow-lg shadow-cyan-600/15">
              <BookOpen className="w-6 h-6 text-glow-cyan" />
            </span>
            <div>
              <h2 className="font-bold text-lg leading-tight tracking-tight">Smart Step</h2>
              <span className="text-xs text-cyan-400 font-semibold font-mono uppercase tracking-wider">Faculty Room</span>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              { id: "classes", label: "My Classes", icon: ClipboardList },
              { id: "homework", label: "Homework Manager", icon: PenTool },
              { id: "tests", label: "Assessment Office", icon: Award },
              { id: "attendance", label: "Roster Attendance", icon: ClipboardCheck }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`nav-${tab.id}`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-all duration-300 ${
                    activeTab === tab.id 
                      ? "bg-gradient-to-r from-cyan-500 to-indigo-650 text-white shadow-lg shadow-cyan-600/10 font-bold" 
                      : "text-slate-400 hover:bg-white/[0.02] hover:text-white"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-white/[0.04] space-y-3">
          <div className="bg-white/[0.01] p-3 rounded-xl border border-white/[0.04] text-xs">
            <p className="text-slate-500 uppercase font-mono tracking-wider text-[9px] font-bold">Instructor Name</p>
            <p className="text-sm font-semibold truncate text-slate-200 mt-1">{currentUser.name}</p>
          </div>
          <button
            onClick={onLogout}
            className="w-full px-4 py-2.5 bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-bold tracking-wider uppercase transition cursor-pointer text-center"
          >
            Log Out Terminal
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl mx-auto w-full space-y-6 relative z-10 scroll-custom overflow-y-auto max-h-screen">
        
        {notificationMsg && (
          <div className="bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 p-4 rounded-xl text-sm flex items-center gap-3 animate-pulse">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>{notificationMsg}</span>
          </div>
        )}

        {/* ==================== TAB: CLASSES OVERVIEW & CHECK IN ==================== */}
        {activeTab === "classes" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">Academic Scope</h1>
                <p className="text-sm text-slate-400">Your mapped academic classrooms and real-time biometric check-in log</p>
              </div>

              <div className="flex gap-2">
                <button
                  id="btn-self-attendance"
                  onClick={handleSelfMarkPresent}
                  className="px-5 py-3 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl shadow-lg shadow-cyan-600/10 font-bold transition flex items-center gap-2 cursor-pointer text-xs"
                >
                  <Check className="w-5 h-5 animate-bounce" />
                  Clock In Today
                </button>
              </div>
            </div>

            {/* Quick Overview Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.04] p-6 rounded-2xl space-y-4">
                <h3 className="font-bold text-lg text-white tracking-tight">Your Teaching Jurisdictions</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-[10px] text-slate-500 uppercase font-bold tracking-wider font-mono">Assigned Levels</h4>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {teacherData.assignedClasses?.map(cl => (
                        <span key={cl} className="px-3 py-1.5 bg-cyan-500/5 text-cyan-400 rounded-lg text-xs font-bold border border-cyan-500/15">
                          {cl}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[10px] text-slate-500 uppercase font-bold tracking-wider font-mono">Instruction Subjects</h4>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {teacherData.assignedSubjects?.map(su => (
                        <span key={su} className="px-3 py-1.5 bg-indigo-505/5 text-indigo-400 rounded-lg text-xs font-bold border border-indigo-550/15">
                          {su}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Monthly Attendance Calendar Check */}
              <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.04] p-6 rounded-2xl space-y-4">
                <h3 className="font-bold text-lg text-white tracking-tight">Clock In Calendar History</h3>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto index-scroll pr-1">
                  {teacherAttendance.length === 0 ? (
                    <p className="text-sm text-slate-500 italic">No attendance records clocked for this session yet.</p>
                  ) : (
                    teacherAttendance.map(att => (
                      <div key={att.date} className="px-2.5 py-1.5 bg-emerald-500/10 text-emerald-400 font-mono text-xs rounded-lg border border-emerald-500/15 flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block shadow-md shadow-emerald-550/30" />
                        <span>{att.date}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

            {/* Select class and list children */}
            <div className="bg-white/[0.01] border border-white/[0.04] p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-white tracking-tight">Classroom Roster</h3>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="bg-black/30 border border-white/[0.05] px-3 py-2 rounded-lg text-xs font-mono font-bold text-slate-350 text-slate-300 focus:outline-none cursor-pointer"
                >
                  {teacherData.assignedClasses?.map(cl => <option key={cl} value={cl}>{cl}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {classStudents.length === 0 ? (
                  <p className="text-sm text-slate-500 col-span-3 text-center py-6 bg-black/[0.1] rounded-xl border border-white/[0.02]">No students map to this classroom level.</p>
                ) : (
                  classStudents.map(st => (
                    <div key={st.id} className="p-4 bg-white/[0.01] border border-white/[0.04] rounded-xl space-y-1 hover:border-cyan-500/10 transition-all duration-300">
                      <p className="font-bold text-slate-200">{st.name}</p>
                      <p className="text-xs text-slate-500 font-mono">Reg Id: {st.admissionNo}</p>
                      <p className="text-xs text-slate-400">Guardian Name: {st.parentName}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* ==================== TAB: HOMEWORK MANAGER ==================== */}
        {activeTab === "homework" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Assignment Publisher</h1>
              <p className="text-sm text-slate-400">Create and oversee curriculum homework tasks with due dates for classrooms</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Publisher Form */}
              <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.04] p-6 rounded-2xl md:col-span-1 space-y-4 h-fit">
                <h3 className="font-bold text-lg text-white tracking-tight">Publish Assignment</h3>
                <form onSubmit={handleCreateHomework} className="space-y-3.5 text-sm">
                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Homework Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Exercise 3.2 Trigonometry Questions"
                      value={newHw.title}
                      onChange={(e) => setNewHw({ ...newHw, title: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Assigned Subject</label>
                    <select
                      value={newHw.subject}
                      onChange={(e) => setNewHw({ ...newHw, subject: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-300 focus:outline-none cursor-pointer"
                    >
                      {teacherData.assignedSubjects?.map(su => <option key={su} value={su} className="bg-slate-950 text-slate-350">{su}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Target Class Level</label>
                    <select
                      value={newHw.classId}
                      onChange={(e) => setNewHw({ ...newHw, classId: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-300 focus:outline-none cursor-pointer"
                    >
                      {teacherData.assignedClasses?.map(cl => <option key={cl} value={cl} className="bg-slate-950 text-slate-350">{cl}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Due Date</label>
                    <input
                      type="date"
                      required
                      value={newHw.dueDate}
                      onChange={(e) => setNewHw({ ...newHw, dueDate: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-200 focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Syllabus / Guidelines</label>
                    <textarea
                      rows={3}
                      placeholder="Input core assignments steps or chapter guidelines..."
                      value={newHw.description}
                      onChange={(e) => setNewHw({ ...newHw, description: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-200 focus:outline-none resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl font-bold transition shadow-lg shadow-cyan-600/10 cursor-pointer"
                  >
                    Publish Assignment
                  </button>
                </form>
              </div>

              {/* Assignments History */}
              <div className="bg-white/[0.01] border border-white/[0.04] p-6 rounded-2xl md:col-span-2 space-y-4">
                <h3 className="font-bold text-lg text-white tracking-tight">Dispatched Assignments</h3>
                <div className="space-y-4 max-h-[500px] overflow-y-auto index-scroll pr-1">
                  {homework.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-12 bg-black/[0.1] rounded-xl border border-white/[0.02]">No homework posted. Complete the form to dispatch tasks.</p>
                  ) : (
                    homework.map(hwItem => (
                      <div key={hwItem.id} className="p-5 bg-white/[0.01] border border-white/[0.04] hover:border-cyan-500/20 rounded-xl space-y-2.5 flex flex-col justify-between transition-all duration-300">
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-2.5 py-1 rounded-full font-bold border border-cyan-500/25 font-mono tracking-wider uppercase">
                              {hwItem.classId} • {hwItem.subject}
                            </span>
                            <h4 className="font-extrabold text-slate-200 text-base mt-2 tracking-tight">{hwItem.title}</h4>
                          </div>
                          <button
                            onClick={() => handleDeleteHomework(hwItem.id)}
                            className="p-1.5 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 rounded-lg transition border border-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-sm text-slate-400 bg-black/25 p-3 rounded-lg border border-white/[0.02]">{hwItem.description || "No supplemental details."}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-white/[0.04] text-xs text-slate-500 font-mono">
                          <span>Syllabus Due: <span className="text-slate-350 font-bold">{hwItem.dueDate}</span></span>
                          <span className="text-cyan-400 font-extrabold">{hwItem.submissions?.length || 0} active submissions</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ==================== TAB: ASSESSMENT OFFICE ==================== */}
        {activeTab === "tests" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Assessment Portal</h1>
              <p className="text-sm text-slate-400 font-medium">Draft tests, manage score sheets, and register marks for class curriculums</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Test Scheduler Form */}
              <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.04] p-6 rounded-2xl md:col-span-1 space-y-4 h-fit">
                <h3 className="font-bold text-lg text-white tracking-tight">Arrange Test</h3>
                <form onSubmit={handleCreateTest} className="space-y-3.5 text-sm">
                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Assessment Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Unit-Test 2 Integration Math"
                      value={newTest.title}
                      onChange={(e) => setNewTest({ ...newTest, title: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Maximum Marks</label>
                    <input
                      type="number"
                      required
                      value={newTest.maxMarks}
                      onChange={(e) => setNewTest({ ...newTest, maxMarks: Number(e.target.value) })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-200 focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Scheduled Date</label>
                    <input
                      type="date"
                      required
                      value={newTest.testDate}
                      onChange={(e) => setNewTest({ ...newTest, testDate: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-200 focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Scheduled Time</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 10:30 AM"
                      value={newTest.testTime}
                      onChange={(e) => setNewTest({ ...newTest, testTime: e.target.value })}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-slate-200 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl font-bold transition shadow-lg shadow-cyan-600/10 cursor-pointer"
                  >
                    Schedule Assessment
                  </button>
                </form>
              </div>

              {/* Assessment Records list */}
              <div className="bg-white/[0.01] border border-white/[0.04] p-6 rounded-2xl md:col-span-2 space-y-4">
                <h3 className="font-bold text-lg text-white tracking-tight">Active Assessment Catalog</h3>
                
                {gradingTestId ? (
                  /* Score grading sheet overlay */
                  <div className="space-y-4 bg-black/40 p-6 rounded-xl border border-cyan-500/20">
                    <div className="flex items-center justify-between pb-3 border-b border-white/[0.04]">
                      <div>
                        <h4 className="text-base font-bold text-white tracking-tight">Grades Sheet Allocation</h4>
                        <p className="text-xs text-slate-400">Add test scores with academic remarks below.</p>
                      </div>
                      <button
                        onClick={() => setGradingTestId(null)}
                        className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="space-y-3 max-h-80 overflow-y-auto index-scroll pr-1">
                      {classStudents.map(student => (
                        <div key={student.id} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center py-2 border-b border-white/[0.02]">
                          <span className="text-sm text-slate-300 font-semibold">{student.name}</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              placeholder="Marks"
                              value={graderMarks[student.id]?.marks ?? 0}
                              onChange={(e) => setGraderMarks({
                                ...graderMarks,
                                [student.id]: { ...graderMarks[student.id], marks: Number(e.target.value) }
                              })}
                              className="bg-black/40 border border-white/[0.05] px-3 py-1.5 rounded text-sm text-slate-200 w-24 font-mono focus:border-cyan-500 focus:ring-0"
                            />
                            <span className="text-xs text-slate-500">/{tests.find(t=>t.id===gradingTestId)?.maxMarks}</span>
                          </div>
                          <input
                            type="text"
                            placeholder="Add Teacher remarks..."
                            value={graderMarks[student.id]?.remarks ?? ""}
                            onChange={(e) => setGraderMarks({
                              ...graderMarks,
                              [student.id]: { ...graderMarks[student.id], remarks: e.target.value }
                            })}
                            className="bg-black/40 border border-white/[0.05] px-3 py-1.5 rounded text-xs text-slate-350 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => handleSaveGrades(gradingTestId)}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition mt-4 cursor-pointer"
                    >
                      Authenticate and Lock Grades
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[500px] overflow-y-auto index-scroll pr-1">
                    {tests.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-12 bg-black/[0.1] rounded-xl border border-white/[0.02]">No active upcoming tests listed.</p>
                    ) : (
                      tests.map(testItem => (
                        <div key={testItem.id} className="p-5 bg-white/[0.01] border border-white/[0.04] hover:border-cyan-500/20 rounded-xl space-y-3 flex flex-col justify-between transition-all duration-300">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-2.5 py-1 rounded-full font-bold border border-cyan-500/25 font-mono tracking-wider uppercase">
                                {testItem.classId} • {testItem.subject}
                              </span>
                              <h4 className="font-extrabold text-slate-200 text-base mt-2.5 tracking-tight">{testItem.title}</h4>
                            </div>
                            <span className="text-sm font-bold text-slate-400 font-mono">Max: {testItem.maxMarks}m</span>
                          </div>

                          <div className="flex items-center gap-4 text-xs text-slate-500 font-mono">
                            <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-cyan-400" /> {testItem.testDate}</span>
                            <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-indigo-400" /> {testItem.testTime}</span>
                          </div>

                          <div className="pt-2.5 border-t border-white/[0.04] flex items-center justify-between">
                            <span className="text-xs text-slate-400">
                              Grading: {testItem.results && testItem.results.length > 0 ? (
                                <span className="text-emerald-400 font-bold font-mono">Graded • {testItem.results.length} results logged</span>
                              ) : (
                                <span className="text-amber-500 italic">Marks sheet pending allocation</span>
                              )}
                            </span>
                            <button
                              onClick={() => startGrading(testItem)}
                              className="px-3.5 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 font-bold rounded-lg text-xs transition cursor-pointer"
                            >
                              Grade Assessment Marks
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* ==================== TAB: ROSTER ATTENDANCE MARKING ==================== */}
        {activeTab === "attendance" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">Roster Classroom Attendance</h1>
                <p className="text-sm text-slate-400">Perform daily student attendance checks and submit values into cloud logs</p>
              </div>

              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="bg-black/30 border border-white/[0.05] px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold text-slate-300 focus:outline-none cursor-pointer"
              >
                {teacherData.assignedClasses?.map(cl => <option key={cl} value={cl} className="bg-slate-950 text-slate-350">{cl}</option>)}
              </select>
            </div>

            <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.04] p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.04]">
                <span className="text-sm text-slate-400 font-semibold uppercase font-mono tracking-wider">Today's Class Checklist: {selectedClass}</span>
                <span className="text-xs text-cyan-400 font-mono font-bold uppercase tracking-widest">{new Date().toISOString().split("T")[0]}</span>
              </div>

              <div className="space-y-3.5 max-h-80 overflow-y-auto index-scroll pr-1">
                {classStudents.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-8 bg-black/[0.1] rounded-xl border border-white/[0.02]">No students listed for this class level.</p>
                ) : (
                  classStudents.map(student => (
                    <div key={student.id} className="flex items-center justify-between py-2 border-b border-white/[0.02]">
                      <div>
                        <span className="text-slate-200 font-bold block">{student.name}</span>
                        <span className="text-[11px] text-slate-500 font-mono">Registry Reg: {student.admissionNo}</span>
                      </div>
                      
                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => setMarkingClassAttendance({ ...markingClassAttendance, [student.id]: "PRESENT" })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
                            markingClassAttendance[student.id] === "PRESENT"
                              ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400"
                              : "bg-black/20 border-white/[0.05] text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => setMarkingClassAttendance({ ...markingClassAttendance, [student.id]: "ABSENT" })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
                            markingClassAttendance[student.id] === "ABSENT"
                              ? "bg-rose-500/10 border-rose-500/40 text-rose-450 text-rose-400"
                              : "bg-black/20 border-white/[0.05] text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          Absent
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={handleMarkClassAttendance}
                  className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl shadow-lg font-extrabold transition cursor-pointer text-sm"
                >
                  Confirm and Submit Daily Attendance Report
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
