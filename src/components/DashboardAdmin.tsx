import React, { useState } from "react";
import { 
  User, 
  UserRole, 
  StudentUser, 
  TeacherUser, 
  FeePayment, 
  AcademyNotification 
} from "../types";
import { 
  Plus, Search, Trash2, Shield, UserCheck, DollarSign, Award, Bell, 
  RefreshCw, TrendingUp, CheckCircle, Clock, Volume2, UserPlus, Milestone, Printer, CreditCard 
} from "lucide-react";

interface DashboardAdminProps {
  currentUser: User;
  onLogout: () => void;
  notifications: AcademyNotification[];
}

export const DashboardAdmin: React.FC<DashboardAdminProps> = ({ currentUser, onLogout, notifications }) => {
  const [activeTab, setActiveTab] = useState<"analytics" | "students" | "teachers" | "fees" | "announcements">("analytics");
  
  // States
  const [students, setStudents] = useState<StudentUser[]>([]);
  const [teachers, setTeachers] = useState<TeacherUser[]>([]);
  const [fees, setFees] = useState<FeePayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [analytics, setAnalytics] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    collectedAmount: 0,
    pendingAmount: 0,
    homeworkCount: 0,
    testsCount: 0
  });

  // Search & Filters
  const [studentSearch, setStudentSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [feeSearch, setFeeSearch] = useState("");
  const [feeFilter, setFeeFilter] = useState("");

  // Modals / Forms
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [showAnnounceModal, setShowAnnounceModal] = useState(false);
  
  // Auto-credentials display
  const [generatedCredentials, setGeneratedCredentials] = useState<{
    name: string;
    username: string;
    pass: string;
    role: string;
  } | null>(null);

  // New Student input State
  const [newStudent, setNewStudent] = useState({
    name: "",
    assignedClass: "Class 5",
    parentName: "",
    parentPhone: ""
  });

  // New Teacher input State
  const [newTeacher, setNewTeacher] = useState({
    name: "",
    assignedClasses: [] as string[],
    assignedSubjects: [] as string[]
  });

  // New Announcement
  const [newAnnounce, setNewAnnounce] = useState({
    title: "",
    message: ""
  });

  const [notificationMsg, setNotificationMsg] = useState("");

  const fetchAnalytics = async () => {
    try {
      const res = await fetch("/api/admin/analytics");
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await fetch("/api/admin/students");
      if (res.ok) {
        const data = await res.json();
        setStudents(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTeachers = async () => {
    try {
      const res = await fetch("/api/admin/teachers");
      if (res.ok) {
        const data = await res.json();
        setTeachers(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchFees = async () => {
    try {
      const res = await fetch("/api/admin/fees");
      if (res.ok) {
        const data = await res.json();
        setFees(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([fetchAnalytics(), fetchStudents(), fetchTeachers(), fetchFees()]);
    setLoading(false);
  };

  React.useEffect(() => {
    loadAll();
    
    // Setup interval to keep analytics live
    const interval = setInterval(() => {
      fetchAnalytics();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStudent)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGeneratedCredentials({
          name: data.student.name,
          username: data.generatedUsername,
          pass: data.generatedPassword,
          role: "STUDENT"
        });
        setNewStudent({ name: "", assignedClass: "Class 5", parentName: "", parentPhone: "" });
        setShowStudentModal(false);
        loadAll();
      } else {
        alert(data.error || "Failed to create student");
      }
    } catch (err) {
      alert("Error contacting the server");
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTeacher.assignedClasses.length === 0 || newTeacher.assignedSubjects.length === 0) {
      alert("Please map at least one Class and Subject to the instructor");
      return;
    }
    try {
      const res = await fetch("/api/admin/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTeacher)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setGeneratedCredentials({
          name: data.teacher.name,
          username: data.generatedUsername,
          pass: data.generatedPassword,
          role: "TEACHER"
        });
        setNewTeacher({ name: "", assignedClasses: [], assignedSubjects: [] });
        setShowTeacherModal(false);
        loadAll();
      } else {
        alert(data.error || "Failed to create teacher");
      }
    } catch (err) {
      alert("Error contacting the server");
    }
  };

  const handleDeleteUser = async (id: string, role: UserRole) => {
    if (!confirm(`Are you sure you want to permanently delete this ${role.toLowerCase()} account? All associated metrics will be lost.`)) return;
    try {
      const endpoint = role === UserRole.STUDENT ? `/api/admin/students/${id}` : `/api/admin/teachers/${id}`;
      const res = await fetch(endpoint, { method: "DELETE" });
      if (res.ok) {
        loadAll();
      } else {
        alert("Deletion failed.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePromoteStudent = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/students/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PROMOTE" })
      });
      if (res.ok) {
        loadAll();
      } else {
        alert("Promotion action failed.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSettleFee = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/fees/${id}/pay`, { method: "POST" });
      if (res.ok) {
        loadAll();
      } else {
        alert("Failed to settle transaction");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendReminder = async (studentId: string, month: string) => {
    try {
      const res = await fetch("/api/admin/fees/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, month })
      });
      if (res.ok) {
        setNotificationMsg(`Fee alert notification delivered to Class representative!`);
        setTimeout(() => setNotificationMsg(""), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAnnounce)
      });
      if (res.ok) {
        setNewAnnounce({ title: "", message: "" });
        setShowAnnounceModal(false);
        setNotificationMsg("Global Announcement streamed to all dashboards instantly!");
        setTimeout(() => setNotificationMsg(""), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const printCredentials = () => {
    window.print();
  };

  const classesList = ["Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11 Commerce", "Class 12 Commerce"];
  const subjectsList = ["Mathematics", "Science", "English", "Social Science", "Accountancy", "Economics", "Business Studies"];

  // Filter lists
  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) &&
    (!classFilter || s.assignedClass === classFilter)
  );

  const filteredTeachers = teachers.filter(t => 
    t.name.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  const filteredFees = fees.filter(f => 
    f.studentName.toLowerCase().includes(feeSearch.toLowerCase()) &&
    (!feeFilter || f.status === feeFilter)
  );

  return (
    <div id="admin-portal" className="min-h-screen bg-[#030508] text-slate-100 flex flex-col md:flex-row relative overflow-hidden font-sans">
      {/* Background ambient spots */}
      <div className="absolute top-[-250px] left-[-250px] w-96 h-96 bg-cyan-500/5 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute bottom-[-150px] right-[-150px] w-96 h-96 bg-indigo-505/5 rounded-full blur-[110px] pointer-events-none" />

      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 bg-white/[0.01] backdrop-blur-xl border-b md:border-b-0 md:border-r border-white/[0.04] p-6 flex flex-col justify-between relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <span className="p-2.5 bg-gradient-to-tr from-cyan-400 via-indigo-500 to-purple-600 rounded-xl text-white shadow-lg shadow-cyan-600/15">
              <Shield className="w-6 h-6 text-glow-cyan" />
            </span>
            <div>
              <h2 className="font-bold text-lg leading-tight tracking-tight">Smart Step</h2>
              <span className="text-xs text-cyan-400 font-semibold font-mono uppercase tracking-wider">Enterprise Admin</span>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              { id: "analytics", label: "Overview", icon: TrendingUp },
              { id: "students", label: "Students", icon: UserPlus },
              { id: "teachers", label: "Faculty", icon: UserCheck },
              { id: "fees", label: "Fee Records", icon: DollarSign },
              { id: "announcements", label: "Broadcasts", icon: Volume2 }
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
            <p className="text-slate-500 uppercase font-mono tracking-wider text-[9px] font-bold">Signed in as</p>
            <p className="text-sm font-semibold truncate text-slate-200 mt-1">{currentUser.name}</p>
          </div>
          <button
            id="btn-logout"
            onClick={onLogout}
            className="w-full px-4 py-2.5 bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-bold tracking-wider uppercase transition cursor-pointer text-center"
          >
            Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full space-y-6 relative z-10 scroll-custom overflow-y-auto max-h-screen">
        
        {notificationMsg && (
          <div className="bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 p-4 rounded-xl text-sm flex items-center gap-3 animate-pulse">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>{notificationMsg}</span>
          </div>
        )}

        {/* Credentials Generation Banner */}
        {generatedCredentials && (
          <div className="bg-white/[0.01] backdrop-blur-xl border-2 border-indigo-500/30 p-6 rounded-2xl relative shadow-2xl animate-fade-in print-preview">
            <button 
              onClick={() => setGeneratedCredentials(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-xl cursor-pointer"
            >
              &times;
            </button>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 bg-indigo-500/10 border border-indigo-400/30 text-indigo-405 text-indigo-400 text-xs font-semibold rounded-full uppercase tracking-wider font-mono">
                  Authentication Credentials Created
                </span>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Award className="w-6 h-6 text-indigo-400" />
                  Account generated for {generatedCredentials.name}
                </h3>
                <p className="text-sm text-slate-400">
                  Provide these credentials to the respective member for direct access. They can modify their details on login.
                </p>
              </div>
              <button
                onClick={printCredentials}
                className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/10 transition shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Voucher
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 bg-black/40 p-4 rounded-xl border border-white/[0.04]">
              <div>
                <p className="text-xs text-slate-500 uppercase font-mono tracking-wider">Assigned Username</p>
                <p className="font-mono text-base font-bold text-cyan-400">{generatedCredentials.username}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-mono tracking-wider">Configured Password</p>
                <p className="font-mono text-base font-bold text-emerald-400">{generatedCredentials.pass}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 uppercase font-mono tracking-wider">Access Role</p>
                <p className="font-mono text-base font-bold text-amber-400">{generatedCredentials.role}</p>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TABS: OVERVIEW ==================== */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                  Academy Metrics
                </h1>
                <p className="text-sm text-slate-400">System overview and automated fee tracking analysis</p>
              </div>
              <button 
                onClick={loadAll}
                className="p-2.5 bg-white/[0.02] border border-white/[0.04] rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
                title="Refresh Live Data"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>

            {/* Quick stats grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white/[0.01] backdrop-blur-md border border-white/[0.04] p-6 rounded-2xl flex items-center gap-4 hover:border-cyan-500/10 transition duration-305">
                <span className="p-3 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/15">
                  <UserPlus className="w-6 h-6" />
                </span>
                <div>
                  <p className="text-xs text-slate-400 uppercase font-mono tracking-wider">Total Students</p>
                  <p className="text-2xl font-bold mt-1">{analytics.totalStudents}</p>
                </div>
              </div>

              <div className="bg-white/[0.01] backdrop-blur-md border border-white/[0.04] p-6 rounded-2xl flex items-center gap-4 hover:border-purple-500/10 transition duration-305">
                <span className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/15">
                  <UserCheck className="w-6 h-6" />
                </span>
                <div>
                  <p className="text-xs text-slate-400 uppercase font-mono tracking-wider">Faculty Members</p>
                  <p className="text-2xl font-bold mt-1">{analytics.totalTeachers}</p>
                </div>
              </div>

              <div className="bg-white/[0.01] backdrop-blur-md border border-white/[0.04] p-6 rounded-2xl flex items-center gap-4 hover:border-emerald-500/10 transition duration-305">
                <span className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/15">
                  <DollarSign className="w-6 h-6" />
                </span>
                <div>
                  <p className="text-xs text-slate-400 uppercase font-mono tracking-wider font-semibold">Collected Fees</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">₹{analytics.collectedAmount}</p>
                </div>
              </div>

              <div className="bg-white/[0.01] backdrop-blur-md border border-white/[0.04] p-6 rounded-2xl flex items-center gap-4 hover:border-rose-500/10 transition duration-305">
                <span className="p-3 bg-rose-500/10 text-rose-450 text-rose-400 rounded-xl border border-rose-550/15">
                  <Clock className="w-6 h-6" />
                </span>
                <div>
                  <p className="text-xs text-slate-400 uppercase font-mono tracking-wider">Pending Unpaid</p>
                  <p className="text-2xl font-bold text-rose-400 mt-1">₹{analytics.pendingAmount}</p>
                </div>
              </div>
            </div>

            {/* Activity Lists splits */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Financial Progress Panel */}
              <div className="bg-white/[0.01] backdrop-blur-md border border-white/[0.04] p-6 rounded-2xl md:col-span-1 space-y-4">
                <h3 className="font-bold text-lg text-white">Billing Progress</h3>
                
                <div className="flex items-center justify-between text-sm py-2 border-b border-white/[0.04]">
                  <span className="text-slate-400">Homework Count</span>
                  <span className="font-bold text-cyan-400">{analytics.homeworkCount} assignments</span>
                </div>
                <div className="flex items-center justify-between text-sm py-2 border-b border-white/[0.04]">
                  <span className="text-slate-400">Exams Scheduled</span>
                  <span className="font-bold text-indigo-400">{analytics.testsCount} assessments</span>
                </div>

                {/* Micro visual bars representation */}
                <div className="pt-2">
                  <p className="text-xs text-slate-400 mb-2 font-mono uppercase tracking-wider">Collection Ratio</p>
                  <div className="w-full h-3 bg-white/[0.03] rounded-full overflow-hidden flex">
                    <div 
                      className="bg-emerald-500 h-full" 
                      style={{ 
                        width: `${analytics.collectedAmount + analytics.pendingAmount > 0 
                          ? (analytics.collectedAmount / (analytics.collectedAmount + analytics.pendingAmount)) * 100 
                          : 0}%` 
                      }}
                    />
                    <div 
                      className="bg-rose-500 h-full" 
                      style={{ 
                        width: `${analytics.collectedAmount + analytics.pendingAmount > 0 
                          ? (analytics.pendingAmount / (analytics.collectedAmount + analytics.pendingAmount)) * 105 
                          : 0}%` 
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 font-mono">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 md:w-2.5 h-2 bg-emerald-500 rounded-full" />
                      Paid
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 md:w-2.5 h-2 bg-rose-500 rounded-full" />
                      Pending
                    </span>
                  </div>
                </div>
              </div>

              {/* Announcements Feed in admin */}
              <div className="bg-white/[0.01] border border-white/[0.04] p-6 rounded-2xl md:col-span-2 space-y-4">
                <h3 className="font-bold text-lg text-white">Live System Dispatches</h3>
                <div className="max-h-60 overflow-y-auto index-scroll space-y-3 pr-2 select-none">
                  {notifications.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">No announcements published yet.</p>
                  ) : (
                    notifications.map(notif => (
                      <div key={notif.id} className="p-3.5 bg-black/40 rounded-xl border border-white/[0.04] flex gap-3 text-sm">
                        <span className={`p-2 rounded-lg shrink-0 ${
                          notif.type === "FEES" ? "bg-rose-500/10 text-rose-400" :
                          notif.type === "TEST" ? "bg-cyan-500/10 text-cyan-400" :
                          notif.type === "HOMEWORK" ? "bg-indigo-500/10 text-indigo-400" :
                          "bg-amber-500/10 text-amber-400"
                        }`}>
                          <Bell className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="font-bold text-slate-200">{notif.title}</p>
                          <p className="text-slate-400 text-xs mt-1">{notif.message}</p>
                          <span className="text-[10px] text-slate-500 block mt-1.5 font-mono">
                            {new Date(notif.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

                {/* ==================== TABS: STUDENT MANAGEMENT ==================== */}
        {activeTab === "students" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">Student Directory</h1>
                <p className="text-sm text-slate-400">Provision interactive student accounts and track academic classrooms</p>
              </div>
              <button
                id="btn-add-student-modal"
                onClick={() => setShowStudentModal(true)}
                className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl shadow-lg shadow-cyan-600/10 font-bold transition flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <Plus className="w-5 h-5 animate-pulse" />
                Add Student
              </button>
            </div>

            {/* Filters bar */}
            <div className="flex flex-col md:flex-row items-center gap-4 bg-white/[0.01] p-4 rounded-xl border border-white/[0.04]">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Query student name..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full glass-input pl-10 pr-4 py-2.5 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none"
                />
              </div>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="bg-black/30 border border-white/[0.05] px-4 py-2.5 rounded-xl text-sm text-slate-350 focus:outline-none w-full md:w-48 cursor-pointer"
              >
                <option value="" className="bg-slate-950">All Classrooms</option>
                {classesList.map(c => <option key={c} value={c} className="bg-slate-950">{c}</option>)}
              </select>
            </div>

            {/* Students Table */}
            <div className="bg-white/[0.01] border border-white/[0.04] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-[#0b0f19] text-xs text-slate-400 uppercase tracking-widest border-b border-white/[0.04]">
                    <tr>
                      <th className="px-6 py-4 font-mono font-bold">Admission No</th>
                      <th className="px-6 py-4">Student Name</th>
                      <th className="px-6 py-4">Active Class</th>
                      <th className="px-6 py-4">Credentials Preview</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.02]">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-500 font-mono">
                          No students enrolled. Tap "Add Student" to create one.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map(student => (
                        <tr key={student.id} className="hover:bg-white/[0.02] transition-colors duration-300">
                          <td className="px-6 py-4 font-mono font-bold text-cyan-400/90">{student.admissionNo}</td>
                          <td className="px-6 py-4">
                            <div>
                              <p className="font-extrabold text-slate-200 tracking-tight">{student.name}</p>
                              <p className="text-[11px] text-slate-500 font-mono mt-0.5">Parent: {student.parentName}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2.5 py-1 bg-cyan-500/10 text-cyan-400 rounded-lg font-bold text-xs border border-cyan-500/15">
                              {student.assignedClass}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono text-xs text-slate-400">
                            Username: <span className="text-slate-300">{student.username}</span>
                          </td>
                          <td className="px-6 py-4 text-right space-x-2">
                            {student.assignedClass !== "Graduate/Alumni" && (
                              <button
                                onClick={() => handlePromoteStudent(student.id)}
                                className="px-2.5 py-1.5 bg-indigo-600/10 hover:bg-indigo-600/30 border border-indigo-600/30 text-indigo-300 rounded-lg text-xs font-bold tracking-wider transition cursor-pointer font-mono"
                                title="Promote Student to next class"
                              >
                                PROMOTE
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteUser(student.id, UserRole.STUDENT)}
                              className="p-1.5 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 rounded-lg border border-rose-500/10 transition cursor-pointer"
                              title="Delete Account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TABS: TEACHERS MANAGEMENT ==================== */}
        {activeTab === "teachers" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">Faculty Registry</h1>
                <p className="text-sm text-slate-400">Manage expert instructors, multi-grade assignments, and academic subjects</p>
              </div>
              <button
                id="btn-add-teacher-modal"
                onClick={() => setShowTeacherModal(true)}
                className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl shadow-lg shadow-cyan-600/10 font-bold transition flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <Plus className="w-5 h-5 animate-pulse" />
                Appoint Instructor
              </button>
            </div>

            {/* Filter Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
              <input
                type="text"
                placeholder="Query faculty member name..."
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                className="w-full glass-input pl-10 pr-4 py-2.5 rounded-xl text-sm placeholder-slate-500 focus:outline-none"
              />
            </div>

            {/* Teachers Table */}
            <div className="bg-white/[0.01] border border-white/[0.04] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-[#0b0f19] text-xs text-slate-400 uppercase tracking-widest border-b border-white/[0.04]">
                    <tr>
                      <th className="px-6 py-4">Faculty Name</th>
                      <th className="px-6 py-4 font-mono">Account ID</th>
                      <th className="px-6 py-4">Assigned Subjects</th>
                      <th className="px-6 py-4">Class Jurisdictions</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.02]">
                    {filteredTeachers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-500 font-mono">
                          No faculty registered. Tap "Appoint Instructor" to onboard teachers.
                        </td>
                      </tr>
                    ) : (
                      filteredTeachers.map(teacher => (
                        <tr key={teacher.id} className="hover:bg-white/[0.02] transition-colors duration-300">
                          <td className="px-6 py-4">
                            <span className="font-extrabold text-slate-200 tracking-tight">{teacher.name}</span>
                          </td>
                          <td className="px-6 py-4 font-mono text-xs text-cyan-400/90">{teacher.username}</td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {teacher.assignedSubjects.map(sub => (
                                <span key={sub} className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-350 px-2 py-0.5 rounded font-mono font-bold tracking-wider uppercase">
                                  {sub}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {teacher.assignedClasses.map(cl => (
                                <span key={cl} className="text-[10px] bg-cyan-500/10 text-cyan-405 text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/15 font-mono font-bold uppercase tracking-wider">
                                  {cl}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => handleDeleteUser(teacher.id, UserRole.TEACHER)}
                              className="p-1.5 bg-rose-500/5 hover:bg-rose-500/15 text-rose-450 text-rose-400 rounded-lg border border-rose-500/10 transition cursor-pointer"
                              title="Dismiss Faculty Member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TABS: FEES MANAGEMENT ==================== */}
        {activeTab === "fees" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Tuition Fee Reconciliation</h1>
              <p className="text-sm text-slate-400">Generate statements, record client transitions, and send automated billing reminders</p>
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row items-center gap-4 bg-white/[0.01] p-4 rounded-xl border border-white/[0.04]">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search student payment ledger..."
                  value={feeSearch}
                  onChange={(e) => setFeeSearch(e.target.value)}
                  className="w-full glass-input pl-10 pr-4 py-2.5 rounded-xl text-sm placeholder-slate-500 focus:outline-none"
                />
              </div>
              <select
                value={feeFilter}
                onChange={(e) => setFeeFilter(e.target.value)}
                className="bg-black/30 border border-white/[0.05] px-4 py-2.5 rounded-xl text-sm text-slate-350 focus:outline-none w-full md:w-48 cursor-pointer"
              >
                <option value="" className="bg-slate-950">All Invoices</option>
                <option value="PAID" className="bg-slate-950">PAID</option>
                <option value="PENDING" className="bg-slate-950">PENDING</option>
              </select>
            </div>

            {/* Invoices grid */}
            <div className="bg-white/[0.01] border border-white/[0.04] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-[#0b0f19] text-xs text-slate-400 uppercase tracking-widest border-b border-white/[0.04]">
                    <tr>
                      <th className="px-6 py-4">Student Client</th>
                      <th className="px-6 py-4 font-mono">Reference Cycle</th>
                      <th className="px-6 py-4">Amount Due</th>
                      <th className="px-6 py-4">Receipt Info</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.02]">
                    {filteredFees.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-500 font-mono">
                          No active payment statements generated yet.
                        </td>
                      </tr>
                    ) : (
                      filteredFees.map(fee => (
                        <tr key={fee.id} className="hover:bg-white/[0.02] transition-colors duration-300">
                          <td className="px-6 py-4 border-l-2 border-l-transparent hover:border-l-cyan-500">
                            <div>
                              <p className="font-extrabold text-slate-200 tracking-tight">{fee.studentName}</p>
                              <span className="text-xs text-slate-500 font-mono">{fee.classId}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-400 font-mono">{fee.month}</td>
                          <td className="px-6 py-4 font-mono font-extrabold text-slate-200">₹{fee.amount}</td>
                          <td className="px-6 py-4">
                            {fee.receiptNo ? (
                              <div className="space-y-0.5">
                                <span className="font-mono text-xs font-bold text-emerald-450 text-emerald-400 block">{fee.receiptNo}</span>
                                <span className="text-[10px] text-slate-500 block font-mono">Date: {fee.paidDate}</span>
                              </div>
                            ) : (
                              <span className="text-xs italic text-slate-500 font-mono">— Unsettled</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono tracking-wider ${
                              fee.status === "PAID" 
                                ? "bg-emerald-500/10 text-emerald-450 text-emerald-400 border border-emerald-500/20" 
                                : "bg-rose-500/10 text-rose-455 text-rose-400 border border-rose-500/20"
                            }`}>
                              {fee.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right space-x-2">
                            {fee.status === "PENDING" ? (
                              <>
                                <button
                                  onClick={() => handleSettleFee(fee.id)}
                                  className="px-2.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold rounded-lg text-xs scale-100 hover:scale-[1.03] transition cursor-pointer"
                                  title="Mark PAID and print bill slip"
                                >
                                  Settle Bill
                                </button>
                                <button
                                  onClick={() => handleSendReminder(fee.studentId, fee.month)}
                                  className="px-2.5 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-405 text-indigo-400 border border-indigo-500/25 rounded-lg text-xs font-bold font-mono transition cursor-pointer"
                                  title="Deliver fee warning to student"
                                >
                                  Send Alert
                                </button>
                              </>
                            ) : (
                              <button 
                                onClick={() => {
                                  alert(`BILL INVOICE RECORD: ${fee.receiptNo}\nStudent: ${fee.studentName}\nCycle: ${fee.month}\nAmount: ₹${fee.amount}\nStatus: Paid on ${fee.paidDate}`);
                                }}
                                className="px-2.5 py-1.5 bg-white/[0.02] border border-white/[0.04] text-slate-350 rounded-lg text-xs hover:bg-white/[0.05] transition cursor-pointer"
                              >
                                View Voucher
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TABS: ANNOUNCEMENTS BROADCASTS ==================== */}
        {activeTab === "announcements" && (
          <div className="space-y-6 animate-fade-in font-sans">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight">Global Broadcast System</h1>
                <p className="text-sm text-slate-400 font-medium">Publish real-time global notifications immediately to classroom terminals</p>
              </div>
              <button
                onClick={() => setShowAnnounceModal(true)}
                className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white font-bold rounded-xl shadow-lg shadow-cyan-600/10 flex items-center gap-2 transition cursor-pointer text-sm"
              >
                <Plus className="w-5 h-5 animate-pulse" />
                Dispatch Broadcast
              </button>
            </div>

            {/* Broadcast history feed */}
            <div className="space-y-4">
              <h3 className="font-bold text-slate-300 tracking-tight">Sent Announcements Log</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notifications.filter(n => n.type === "ANNOUNCEMENT").length === 0 ? (
                  <p className="text-sm text-slate-500 py-10 col-span-2 text-center bg-black/10 border border-white/[0.02] rounded-2xl font-mono">
                    No customized global bulletins published. Tap 'Dispatch Broadcast' to post.
                  </p>
                ) : (
                  notifications.filter(n => n.type === "ANNOUNCEMENT").map(notif => (
                    <div key={notif.id} className="p-5 bg-white/[0.01] border border-white/[0.04] hover:border-cyan-500/20 rounded-2xl space-y-3 flex flex-col justify-between transition-all duration-300">
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-500 font-mono mb-2">
                          <span className="text-cyan-400 font-bold bg-cyan-500/5 border border-cyan-500/10 rounded px-2 py-0.5">BROADCAST BULLET</span>
                          <span className="text-slate-550">{new Date(notif.createdAt).toLocaleDateString()}</span>
                        </div>
                        <h4 className="font-extrabold text-slate-200 text-base tracking-tight">{notif.title}</h4>
                        <p className="text-sm text-slate-400 mt-2 leading-relaxed bg-black/25 p-3.5 rounded-xl border border-white/[0.02]">{notif.message}</p>
                      </div>
                      <div className="pt-3 border-t border-white/[0.04] text-right">
                        <span className="text-[10px] text-indigo-400 font-mono font-bold tracking-wider uppercase">CHANNEL: PUBLIC LIVE</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ==================== MODAL: ADD STUDENT ==================== */}
      {showStudentModal && (
        <div className="fixed inset-0 bg-[#000000]/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b0f19] border border-white/[0.04] p-6 rounded-2xl w-full max-w-md space-y-4 shadow-2xl animate-fade-in relative overflow-hidden">
            <div className="absolute top-[-80px] right-[-80px] w-40 h-40 bg-cyan-500/10 rounded-full blur-[40px] pointer-events-none" />
            <div className="flex items-center justify-between relative z-10">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2.5 tracking-tight">
                <UserPlus className="w-5 h-5 text-cyan-450 text-cyan-400" />
                Register New Student
              </h3>
              <button 
                onClick={() => setShowStudentModal(false)}
                className="text-slate-400 hover:text-white text-xl cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="space-y-4 text-sm relative z-10">
              <div>
                <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Student Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Akash Sharma"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                  className="w-full glass-input px-4 py-2.5 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Classroom Term</label>
                <select
                  value={newStudent.assignedClass}
                  onChange={(e) => setNewStudent({ ...newStudent, assignedClass: e.target.value })}
                  className="w-full glass-input px-4 py-2.5 rounded-xl text-slate-305 focus:outline-none cursor-pointer"
                >
                  {classesList.map(cl => <option key={cl} value={cl} className="bg-slate-950 font-sans text-slate-300">{cl}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Primary Guardian Name</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Sharma"
                  value={newStudent.parentName}
                  onChange={(e) => setNewStudent({ ...newStudent, parentName: e.target.value })}
                  className="w-full glass-input px-4 py-2.5 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Guardian Contact Phone</label>
                <input
                  type="tel"
                  placeholder="e.g. +91 98765 43210"
                  value={newStudent.parentPhone}
                  onChange={(e) => setNewStudent({ ...newStudent, parentPhone: e.target.value })}
                  className="w-full glass-input px-4 py-2.5 rounded-xl text-slate-200 focus:outline-none font-mono"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl font-bold transition shadow-lg shadow-cyan-600/10 cursor-pointer text-sm"
                >
                  Generate Profile & Credentials
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: APPOINT TEACHER ==================== */}
      {showTeacherModal && (
        <div className="fixed inset-0 bg-[#000000]/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b0f19] border border-white/[0.04] p-6 rounded-2xl w-full max-w-lg space-y-4 shadow-2xl animate-fade-in relative overflow-hidden">
            <div className="absolute top-[-80px] left-[-80px] w-40 h-40 bg-indigo-500/10 rounded-full blur-[40px] pointer-events-none" />
            <div className="flex items-center justify-between relative z-10">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2.5 tracking-tight">
                <UserCheck className="w-5 h-5 text-indigo-400" />
                Appoint Faculty Instructor
              </h3>
              <button 
                onClick={() => setShowTeacherModal(false)}
                className="text-slate-400 hover:text-white text-xl cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateTeacher} className="space-y-4 text-sm relative z-10 font-sans">
              <div>
                <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Faculty Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prof. Vinay K. Verma"
                  value={newTeacher.name}
                  onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
                  className="w-full glass-input px-4 py-2.5 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 uppercase font-bold mb-1.5 font-mono tracking-wider">Assign Classes</label>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto border border-white/[0.04] p-2.5 rounded-xl bg-black/40 pr-1 index-scroll">
                    {classesList.map(cl => (
                      <label key={cl} className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newTeacher.assignedClasses.includes(cl)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewTeacher({ ...newTeacher, assignedClasses: [...newTeacher.assignedClasses, cl] });
                            } else {
                              setNewTeacher({ ...newTeacher, assignedClasses: newTeacher.assignedClasses.filter(x => x !== cl) });
                            }
                          }}
                          className="rounded text-cyan-500 focus:ring-0 border-white/[0.05] text-xs"
                        />
                        {cl}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 uppercase font-bold mb-1.5 font-mono tracking-wider">Assign Subjects</label>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto border border-white/[0.04] p-2.5 rounded-xl bg-black/40 pr-1 index-scroll">
                    {subjectsList.map(sub => (
                      <label key={sub} className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newTeacher.assignedSubjects.includes(sub)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewTeacher({ ...newTeacher, assignedSubjects: [...newTeacher.assignedSubjects, sub] });
                            } else {
                              setNewTeacher({ ...newTeacher, assignedSubjects: newTeacher.assignedSubjects.filter(x => x !== sub) });
                            }
                          }}
                          className="rounded text-cyan-500 focus:ring-0 border-white/[0.05]"
                        />
                        {sub}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl font-bold transition shadow-lg shadow-cyan-600/10 cursor-pointer text-sm"
                >
                  Onboard Instructor & Generate Logs
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: SEND BROADCAST ==================== */}
      {showAnnounceModal && (
        <div className="fixed inset-0 bg-[#000000]/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b0f19] border border-white/[0.04] p-6 rounded-2xl w-full max-w-md space-y-4 shadow-2xl animate-fade-in relative overflow-hidden">
            <div className="absolute top-[-80px] right-[-80px] w-40 h-40 bg-indigo-500/10 rounded-full blur-[40px] pointer-events-none" />
            <div className="flex items-center justify-between relative z-10">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2.5 tracking-tight">
                <Bell className="w-5 h-5 text-indigo-405 text-indigo-400" />
                Dispatch Bulletin Broadcaster
              </h3>
              <button 
                onClick={() => setShowAnnounceModal(false)}
                className="text-slate-400 hover:text-white text-xl cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handlePostAnnouncement} className="space-y-4 text-sm relative z-10">
              <div>
                <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Bulletin Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mid-Term Assessments Circular"
                  value={newAnnounce.title}
                  onChange={(e) => setNewAnnounce({ ...newAnnounce, title: e.target.value })}
                  className="w-full glass-input px-4 py-2.5 rounded-xl text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 uppercase font-semibold mb-1 font-mono tracking-wider">Detailed Message</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Draft your announcement message detailing important updates and dates..."
                  value={newAnnounce.message}
                  onChange={(e) => setNewAnnounce({ ...newAnnounce, message: e.target.value })}
                  className="w-full glass-input px-4 py-2.5 rounded-xl text-slate-200 focus:outline-none resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-650 hover:from-cyan-400 hover:to-indigo-550 text-white rounded-xl font-bold transition shadow-lg shadow-cyan-600/10 cursor-pointer text-sm"
                >
                  Send Global Announcement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
