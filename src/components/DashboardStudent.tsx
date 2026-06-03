import React, { useState } from "react";
import { User, StudentUser, Homework, Test, FeePayment, AcademyNotification } from "../types";
type HomeworkAssignment = Homework;
type ScheduledTest = Test;
import { 
  BookOpen, Calendar, Clock, DollarSign, Award, Bell, 
  Check, RefreshCw, Layers, FileText, ChevronRight, CheckCircle, HelpCircle 
} from "lucide-react";

interface DashboardStudentProps {
  currentUser: User;
  onLogout: () => void;
  notifications: AcademyNotification[];
}

export const DashboardStudent: React.FC<DashboardStudentProps> = ({ currentUser, onLogout, notifications }) => {
  const studentData = currentUser as StudentUser;
  const [activeTab, setActiveTab] = useState<"homework" | "tests" | "attendance" | "fees">("homework");
  
  // States
  const [homework, setHomework] = useState<HomeworkAssignment[]>([]);
  const [tests, setTests] = useState<ScheduledTest[]>([]);
  const [fees, setFees] = useState<FeePayment[]>([]);
  const [studentAttendance, setStudentAttendance] = useState<{ date: string; status: "PRESENT" | "ABSENT" }[]>([]);
  const [loading, setLoading] = useState(false);

  // Homework submission text state
  const [submissionTexts, setSubmissionTexts] = useState<Record<string, string>>({});

  const [notificationMsg, setNotificationMsg] = useState("");

  const fetchHomework = async () => {
    try {
      const res = await fetch("/api/student/homework");
      if (res.ok) setHomework(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTests = async () => {
    try {
      const res = await fetch("/api/student/tests");
      if (res.ok) setTests(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchFees = async () => {
    try {
      const res = await fetch("/api/student/fees");
      if (res.ok) setFees(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStudentAttendance = async () => {
    try {
      const res = await fetch("/api/student/attendance");
      if (res.ok) setStudentAttendance(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([
      fetchHomework(),
      fetchTests(),
      fetchFees(),
      fetchStudentAttendance()
    ]);
    setLoading(false);
  };

  React.useEffect(() => {
    loadAll();
  }, []);

  const handleSelfMarkPresent = async () => {
    try {
      const todayString = new Date().toISOString().split("T")[0];
      const res = await fetch("/api/student/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: todayString, status: "PRESENT" })
      });
      if (res.ok) {
        setNotificationMsg("Today's lecture check-in accepted successfully!");
        setTimeout(() => setNotificationMsg(""), 3000);
        fetchStudentAttendance();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmitHomework = async (hwId: string) => {
    const text = submissionTexts[hwId];
    if (!text || text.trim() === "") {
      alert("Please type a response description for your submission first");
      return;
    }
    try {
      const res = await fetch(`/api/student/homework/${hwId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ solution: text })
      });
      if (res.ok) {
        setSubmissionTexts({ ...submissionTexts, [hwId]: "" });
        setNotificationMsg("Assignment response logged successfully!");
        setTimeout(() => setNotificationMsg(""), 3000);
        fetchHomework();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const myClassNotifications = notifications.filter(
    n => !n.targetClassId || n.targetClassId === studentData.assignedClass
  );

  return (
    <div id="student-portal" className="min-h-screen bg-[#030508] text-slate-100 flex flex-col md:flex-row relative overflow-hidden font-sans">
      {/* Background ambient spots */}
      <div className="absolute top-[-200px] left-[-200px] w-96 h-96 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-96 h-96 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Student Navigation Sidebar */}
      <aside className="w-full md:w-64 bg-white/[0.01] backdrop-blur-xl border-b md:border-b-0 md:border-r border-white/[0.04] p-6 flex flex-col justify-between relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <span className="p-2.5 bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-600 rounded-xl text-white shadow-lg shadow-cyan-500/15">
              <Layers className="w-6 h-6 text-glow-cyan" />
            </span>
            <div>
              <h2 className="font-bold text-lg leading-tight tracking-tight">Smart Step</h2>
              <span className="text-xs text-cyan-450 font-semibold text-cyan-400 font-mono">{studentData.assignedClass} Terminal</span>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              { id: "homework", label: "My Assignments", icon: FileText },
              { id: "tests", label: "Upcoming Exams", icon: Award },
              { id: "attendance", label: "Attendance Calendar", icon: Calendar },
              { id: "fees", label: "Fee Ledger", icon: DollarSign }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`nav-${tab.id}`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-all duration-300 ${
                    activeTab === tab.id 
                      ? "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-600/10" 
                      : "text-slate-400 hover:bg-white/[0.02] hover:text-white"
                  }`}
                >
                  <Icon className="w-5 h-5 animate-pulse" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-white/[0.04] space-y-3">
          <div className="bg-white/[0.01] p-3 rounded-xl border border-white/[0.04] text-xs">
            <p className="text-slate-500 uppercase font-mono tracking-wider text-[9px] font-bold">Student Profile</p>
            <p className="text-sm font-semibold truncate text-slate-200 mt-1">{currentUser.name}</p>
            <p className="text-[10px] text-slate-500 mt-0.5 font-mono">Reg: {studentData.admissionNo}</p>
          </div>
          <button
            onClick={onLogout}
            className="w-full px-4 py-2.5 bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-bold tracking-wider uppercase transition-all cursor-pointer text-center"
          >
            Log Out Terminal
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl mx-auto w-full space-y-6 relative z-10 scroll-custom overflow-y-auto max-h-screen">
        
        {notificationMsg && (
          <div className="bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 p-4 rounded-xl text-sm flex items-center gap-3 animate-pulse">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>{notificationMsg}</span>
          </div>
        )}

        {/* ==================== TAB: MY ASSIGNMENTS ==================== */}
        {activeTab === "homework" && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">Assigned Homeworks</h1>
                <p className="text-sm text-slate-400">Class homework boards and text response submission logs</p>
              </div>
              <button 
                onClick={loadAll}
                className="p-2.5 bg-white/[0.02] border border-white/[0.04] rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.05] transition cursor-pointer"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>

            {/* Bulletins ticker for class */}
            {myClassNotifications.length > 0 && (
              <div className="p-5 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl space-y-2">
                <span className="flex items-center gap-1.5 text-xs text-indigo-400 font-bold uppercase tracking-wider"><Bell className="w-4 h-4" /> Class Bulletins</span>
                <p className="text-sm text-slate-200 font-semibold">{myClassNotifications[0].title}</p>
                <p className="text-xs text-slate-400 leading-relaxed">{myClassNotifications[0].message}</p>
              </div>
            )}

            {/* Assignments stream */}
            <div className="space-y-4 font-sans">
              {homework.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-12 border border-dashed border-white/[0.04] bg-white/[0.01] rounded-2xl">
                  Hurrah! Your active assignment checklist is completely clean. Safe skies!
                </p>
              ) : (
                homework.map(hw => {
                  const hasSubmitted = hw.submissions?.some(s => s.studentId === currentUser.id);
                  const submissionText = submissionTexts[hw.id] || "";

                  return (
                    <div key={hw.id} className="p-5 bg-white/[0.01] border border-white/[0.04] rounded-2xl space-y-4 flex flex-col justify-between hover:border-cyan-500/20 transition-all duration-350">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-2.5">
                        <div>
                          <span className="text-[10px] bg-cyan-500/[0.08] text-cyan-400 border border-cyan-500/20 px-2.5 py-0.5 rounded font-bold uppercase tracking-wider">
                            {hw.subject}
                          </span>
                          <h3 className="font-extrabold text-slate-200 text-lg mt-1.5 tracking-tight">{hw.title}</h3>
                          <span className="text-[10px] text-slate-500 block mt-1 font-mono">Dispenced by: {hw.teacherName}</span>
                        </div>
                        <div className="text-right">
                          <span className={`px-2.5 py-0.5  rounded text-xs font-bold leading-tight ${
                            hasSubmitted 
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                              : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          }`}>
                            {hasSubmitted ? "SUBMITTED" : "PENDING ACTION"}
                          </span>
                          <span className="text-xs text-slate-500 block font-mono mt-1">Due: {hw.dueDate}</span>
                        </div>
                      </div>

                      <p className="text-sm text-slate-400 leading-relaxed bg-black/[0.2] p-3 rounded-lg border border-white/[0.04]">
                        {hw.description || "Refer to core chapter problems mapped in lectures."}
                      </p>

                      {/* If not submitted, show solution box */}
                      {!hasSubmitted ? (
                        <div className="space-y-2">
                          <label className="block text-xs uppercase font-bold text-slate-400 font-mono tracking-wider">Draft Solution Response</label>
                          <textarea
                            rows={2}
                            placeholder="Type your brief homework solutions steps or submission text answer..."
                            value={submissionText}
                            onChange={(e) => setSubmissionTexts({ ...submissionTexts, [hw.id]: e.target.value })}
                            className="w-full glass-input px-3.5 py-2.5 rounded-xl text-sm text-slate-200 focus:outline-none"
                          />
                          <button
                            onClick={() => handleSubmitHomework(hw.id)}
                            className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold rounded-lg text-xs tracking-wider transition-all cursor-pointer shadow-md shadow-cyan-600/15"
                          >
                            Submit Draft Response
                          </button>
                        </div>
                      ) : (
                        <div className="bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/10 text-xs text-emerald-400 font-mono">
                          ✓ Response successfully dispatched to teacher's grading system terminal. Check back soon.
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}        {/* ==================== TAB: UPCOMING EXAMS ==================== */}
        {activeTab === "tests" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Assessment Center</h1>
              <p className="text-sm text-slate-400 font-medium">Your upcoming test syllabus sheets and declared performance scorecard index</p>
            </div>

            <div className="space-y-4">
              {tests.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-12 border border-dashed border-white/[0.04] bg-white/[0.01] rounded-2xl">
                  No upcoming assessments mapped for this cycle. Relax and prepare daily!
                </p>
              ) : (
                tests.map(test => {
                  const myResult = test.results?.find(r => r.studentId === currentUser.id);

                  return (
                    <div key={test.id} className="p-6 bg-white/[0.01] backdrop-blur-xl border border-white/[0.04] rounded-2xl grid grid-cols-1 md:grid-cols-4 items-center gap-4 hover:border-cyan-500/20 transition-all duration-300">
                      
                      <div className="md:col-span-2 space-y-1.5">
                        <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                          {test.subject}
                        </span>
                        <h4 className="font-extrabold text-slate-200 text-lg leading-tight tracking-tight mt-1">{test.title}</h4>
                        <div className="flex items-center gap-4 text-xs text-slate-500 font-mono pt-1.5">
                          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-cyan-400" /> {test.testDate}</span>
                          <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-indigo-400" /> {test.testTime}</span>
                        </div>
                      </div>

                      <div className="text-xs text-slate-400 font-mono">
                        <span className="block">Max Marks: <strong className="text-slate-200">{test.maxMarks}m</strong></span>
                        <span className="block mt-1">Publisher: {test.teacherName}</span>
                      </div>

                      <div className="text-right">
                        {myResult ? (
                          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/15 inline-block text-left">
                            <span className="text-[10px] text-emerald-400 font-mono uppercase block">Grade Secured</span>
                            <span className="text-lg font-mono font-bold text-emerald-400">
                              {myResult.marks} <span className="text-xs text-slate-500">/ {test.maxMarks}</span>
                            </span>
                            <p className="text-[10px] text-slate-400 italic block mt-1.5 truncate max-w-xs">{myResult.remarks}</p>
                          </div>
                        ) : (
                          <span className="px-3 py-1.5 bg-white/[0.02] text-slate-400 border border-white/[0.04] text-xs font-semibold rounded-lg">
                            Score Pending Release
                          </span>
                        )}
                      </div>

                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB: ATTENDANCE CALENDAR ==================== */}
        {activeTab === "attendance" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">Attendance Ledger</h1>
                <p className="text-sm text-slate-400">Tap to "Check In" or review your verified calendar records</p>
              </div>

              <button
                id="btn-student-self"
                onClick={handleSelfMarkPresent}
                className="px-5 py-3 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl shadow-lg font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-5 h-5" />
                Lecture Check-In
              </button>
            </div>

            {/* Attendance list blocks */}
            <div className="bg-white/[0.01] backdrop-blur-xl border border-white/[0.04] p-6 rounded-2xl min-h-[300px]">
              <h3 className="font-bold text-lg text-white mb-4 tracking-tight">Your Attendance Ledger History</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {studentAttendance.length === 0 ? (
                  <p className="text-sm text-slate-500 italic col-span-4 py-12 text-center bg-black/[0.1] rounded-xl border border-white/[0.02]">No attendance logged for this session yet.</p>
                ) : (
                  studentAttendance.map(att => (
                    <div 
                      key={att.date} 
                      className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-mono font-bold leading-none ${
                        att.status === "PRESENT" 
                          ? "bg-emerald-500/10 border-emerald-500/15 text-emerald-400 animate-pulse"
                          : "bg-rose-500/10 border-rose-500/15 text-rose-400"
                      }`}
                    >
                      <span>{att.date}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${att.status === "PRESENT" ? "bg-emerald-500 shadow-md shadow-emerald-500/40" : "bg-rose-500 animate-pulse"}`} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: FEES LEDGER ==================== */}
        {activeTab === "fees" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Active Payments Ledgers</h1>
              <p className="text-sm text-slate-400">Access registered receipts, billing cycles, and visual invoice status panels</p>
            </div>

            <div className="space-y-4">
              {fees.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-12 border border-dashed border-white/[0.04] rounded-2xl bg-white/[0.01]">
                  No tuition invoices published to your account. Enjoy premium educational access.
                </p>
              ) : (
                fees.map(fee => (
                  <div key={fee.id} className="p-6 bg-white/[0.01] border border-white/[0.04] rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-cyan-500/20 transition-all duration-300">
                    
                    <div className="space-y-1">
                      <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 px-2.5 py-1 rounded font-mono font-bold tracking-wider">
                        TUITION FEE TERM
                      </span>
                      <h4 className="font-extrabold text-slate-200 text-lg mt-2 tracking-tight">{fee.month} Cycle</h4>
                      <p className="text-xs text-indigo-400/80 font-bold">Academic Room: {fee.classId}</p>
                    </div>

                    <div className="text-left font-mono">
                      <span className="text-xs text-slate-550 text-slate-400 block">Amount Due</span>
                      <span className="text-2xl font-bold text-slate-200">₹{fee.amount}</span>
                    </div>

                    <div className="text-right">
                      {fee.status === "PAID" ? (
                        <div className="bg-emerald-500/10 p-3.5 rounded-xl border border-emerald-500/15 inline-block text-left text-xs text-emerald-400">
                          <span className="font-semibold block uppercase tracking-wider">✓ Paid Invoice Voucher</span>
                          <span className="block text-[11px] font-mono text-slate-400 mt-1">Receipt ID: {fee.receiptNo}</span>
                          <span className="block text-[10px] font-mono text-slate-500">Paid Date: {fee.paidDate}</span>
                        </div>
                      ) : (
                        <div className="bg-rose-500/10 p-3.5 rounded-xl border border-rose-500/15 inline-block text-left text-xs text-rose-450 text-rose-400">
                          <span className="font-semibold block uppercase tracking-wider">⚠ Pending Billing Cycle</span>
                          <span className="block text-[11px] text-slate-455 text-slate-400 mt-1 leading-relaxed">
                            Remit payment directly via Academy fee desk.
                          </span>
                        </div>
                      )}
                    </div>

                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
};
