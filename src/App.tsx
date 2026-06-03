import React, { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PortalLogin } from "./components/DashboardCommon";
import { DashboardAdmin } from "./components/DashboardAdmin";
import { DashboardTeacher } from "./components/DashboardTeacher";
import { DashboardStudent } from "./components/DashboardStudent";
import { UserRole } from "./types";
import { 
  GraduationCap, BookOpen, Clock, Phone, MapPin, Search, Plus, 
  ChevronRight, Award, Sparkles, Building, Settings, Shield, UserCheck, 
  Star, MessageSquare, Compass, Send 
} from "lucide-react";
const logoUrl = "/logo.png";
const buildingUrl = "/academy_building.png";

export default function App() {
  return (
    <AuthProvider>
      <SmartStepAcademyMain />
    </AuthProvider>
  );
}

function SmartStepAcademyMain() {
  const { user, loading, login, logout, notifications } = useAuth();
  const [viewState, setViewState] = useState<"landing" | "login">("landing");
  const [authError, setAuthError] = useState<string | null>(null);

  // Landing form state
  const [contactForm, setContactForm] = useState({ name: "", email: "", message: "" });
  const [contactSuccess, setContactSuccess] = useState(false);

  const handlePortalLogin = async (username: string, pass: string): Promise<boolean> => {
    const res = await login(username, pass);
    if (res.success) {
      setAuthError(null);
      return true;
    } else {
      setAuthError(res.error || "Authentication failed");
      return false;
    }
  };

  const handleLogout = async () => {
    await logout();
    setViewState("landing");
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSuccess(true);
    setContactForm({ name: "", email: "", message: "" });
    setTimeout(() => setContactSuccess(false), 4000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030508] relative overflow-hidden flex flex-col items-center justify-center text-slate-300 font-medium select-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/3 w-65 h-65 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="relative flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.08] flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(6,182,212,0.15)]">
            <span className="w-9 h-9 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          </div>
          <h2 className="text-xs font-bold tracking-widest text-slate-300 uppercase font-mono">LOADING MAPPED ROUTERS</h2>
          <p className="text-[11px] text-slate-500 mt-2 tracking-wide font-mono">Smart Step Academy Enterprise Portal</p>
        </div>
      </div>
    );
  }

  // If user is authenticated, route to their enterprise dashboard
  if (user) {
    if (user.role === UserRole.ADMIN) {
      return <DashboardAdmin currentUser={user} onLogout={handleLogout} notifications={notifications} />;
    }
    if (user.role === UserRole.TEACHER) {
      return <DashboardTeacher currentUser={user} onLogout={handleLogout} notifications={notifications} />;
    }
    if (user.role === UserRole.STUDENT) {
      return <DashboardStudent currentUser={user} onLogout={handleLogout} notifications={notifications} />;
    }
  }

  // Render Login overlay state
  if (viewState === "login") {
    return (
      <div className="relative bg-[#030508] min-h-screen flex items-center justify-center p-4">
        <button
          onClick={() => setViewState("landing")}
          className="absolute top-6 left-6 px-4 py-2 bg-white/[0.02] hover:bg-white/[0.06] text-slate-300 font-bold border border-white/[0.08] rounded-xl text-xs z-50 shadow-md hover:text-white transition cursor-pointer flex items-center gap-1.5"
        >
          ← Back to Academy Home
        </button>
        <PortalLogin onLogin={handlePortalLogin} authError={authError} setAuthError={setAuthError} />
      </div>
    );
  }

  return (
    <div id="landing-page" className="min-h-screen bg-[#030508] text-slate-100 scroll-smooth relative font-sans overflow-hidden">
      {/* Immersive background ambient light source nodes */}
      <div className="absolute top-[-200px] left-[-200px] w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-[30vh] right-[-100px] w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[10vh] left-[20%] w-[700px] h-[700px] bg-purple-500/300 bg-opacity-3 blur-[150px] pointer-events-none" />

      {/* 1. STICKY DOCK GLASS NAVIGATION HEADER */}
      <header className="sticky top-0 z-40 w-full glass-header">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3 group">
            <img 
              src={logoUrl} 
              alt="Smart Step Academy Logo" 
              className="w-10 h-10 rounded-xl object-contain shadow-lg shadow-cyan-500/10 group-hover:scale-105 transition-all duration-300 ring-2 ring-white/[0.04]"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="font-extrabold text-white text-base leading-none tracking-tight">Smart Step Academy</h1>
              <span className="text-[10px] text-slate-400 font-semibold font-mono tracking-wider">ESTD. 2018 • BILASPUR CG</span>
            </div>
          </a>

          {/* Quick links */}
          <nav className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <a href="#about" className="hover:text-cyan-400 hover:text-glow-cyan transition-all">About Academy</a>
            <a href="#classes" className="hover:text-cyan-400 hover:text-glow-cyan transition-all">Offered Batches</a>
            <a href="#facilities" className="hover:text-cyan-400 hover:text-glow-cyan transition-all">Facilities</a>
            <a href="#contact" className="hover:text-cyan-400 hover:text-glow-cyan transition-all">Hours & Location</a>
          </nav>

          <button
            onClick={() => setViewState("login")}
            className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold tracking-wider uppercase transition-all shadow-lg shadow-cyan-600/10 shrink-0 cursor-pointer hover:shadow-cyan-400/20 hover:scale-[1.02]"
          >
            Enter Portal Terminal
          </button>
        </div>
      </header>

      {/* 2. MAIN HERO CURRICULUM DISPLAY */}
      <section className="relative min-h-[85vh] flex items-center justify-center p-6 select-none overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 items-center relative z-10 px-4 py-8 md:py-12">
          
          <div className="md:col-span-7 text-left space-y-7 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-cyan-500/10 text-cyan-400 text-[10px] font-bold border border-cyan-400/20 rounded-full uppercase tracking-widest leading-none">
              <Sparkles className="w-3.5 h-3.5" /> High Performance Guidance Portal
            </div>

            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-tight md:leading-[1.1] text-white">
              Interactive guidance. Expert instruction.<br className="hidden lg:block"/>
              {" "}
              <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-violet-500 bg-clip-text text-transparent">
                Smart Step Academy
              </span>
            </h2>

            <p className="text-slate-400 text-sm md:text-base leading-relaxed max-w-xl">
              A premier educational institution in Bilaspur providing state-of-the-art assessments, professional commerce levels stream instruction, computerized evaluations, and fee bookkeeping.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-4">
              <button
                onClick={() => setViewState("login")}
                className="px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-lg hover:shadow-cyan-600/30 cursor-pointer flex items-center gap-2 hover:scale-[1.02]"
              >
                Access Member Dashboard
                <ChevronRight className="w-4 h-4" />
              </button>
              <a
                href="#classes"
                className="px-6 py-3.5 bg-white/[0.02] hover:bg-white/[0.06] text-slate-300 font-bold border border-white/[0.08] rounded-xl text-xs sm:text-sm transition-all hover:text-white"
              >
                Explore Course Levels
              </a>
            </div>
          </div>

          <div className="md:col-span-12 lg:col-span-5 relative w-full h-full max-w-[500px] mx-auto lg:max-w-none animate-fade-in">
            {/* Visual background atmospheric lights */}
            <div className="absolute inset-x-0 -bottom-6 h-40 bg-gradient-to-t from-cyan-500/10 to-transparent blur-3xl rounded-3xl pointer-events-none" />
            <div className="absolute inset-x-0 -top-6 h-40 bg-gradient-to-b from-indigo-500/10 to-transparent blur-3xl rounded-3xl pointer-events-none" />
            
            <div className="relative rounded-2xl overflow-hidden border border-white/[0.05] bg-black/40 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] group hover:border-cyan-500/25 transition-all duration-500">
              <img 
                src={buildingUrl} 
                alt="Smart Step Academy headquarters at Gaurav Path Bilaspur" 
                className="w-full h-[320px] md:h-[380px] object-cover rounded-xl transition-transform duration-700 ease-out group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-1.5 bg-gradient-to-t from-[#030508]/95 via-[#030508]/20 to-transparent rounded-xl pointer-events-none" />
              <div className="absolute bottom-5 left-5 right-5 text-left select-none">
                <span className="text-[9px] font-bold text-cyan-400 font-mono tracking-widest uppercase block mb-1">Campus Spotlights</span>
                <h4 className="text-white font-extrabold text-sm tracking-tight leading-none">Our Premium Bilaspur Headquarters</h4>
                <p className="text-[10px] text-slate-400 mt-1.5 font-mono">2nd Floor, City Tower, Gaurav Path, Bilaspur CG</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. INTERACTIVE COUNTER TICKERS */}
      <section className="border-y border-white/[0.04] bg-white/[0.01] py-12 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center select-none">
          <div className="space-y-1">
            <span className="text-3xl md:text-4xl font-extrabold text-cyan-400 block font-mono text-glow-cyan">100%</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Board Success Record</span>
          </div>
          <div className="space-y-1">
            <span className="text-3xl md:text-4xl font-extrabold text-indigo-400 block font-mono text-glow-indigo">10+</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Expert Mentors</span>
          </div>
          <div className="space-y-1">
            <span className="text-3xl md:text-4xl font-extrabold text-purple-400 block font-mono">5 - 12th</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Class Segments</span>
          </div>
          <div className="space-y-1">
            <span className="text-3xl md:text-4xl font-extrabold text-pink-400 block font-mono">24/7</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold block">Personal Assistance</span>
          </div>
        </div>
      </section>

      {/* 4. ABOUT ACADEMY */}
      <section id="about" className="max-w-5xl mx-auto px-6 py-24 space-y-16">
        <div className="text-center space-y-3">
          <span className="text-[10px] text-cyan-400 uppercase font-bold tracking-widest block font-mono">Core Values</span>
          <h3 className="text-3xl md:text-4xl font-extrabold text-white">Why Smart Step Academy?</h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto">We focus on micro-level student comprehension, providing structured evaluations and professional mentor support systems.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white/[0.02] border border-white/[0.04] rounded-2xl space-y-4 shadow-lg hover:border-white/[0.08] hover:bg-white/[0.04] transition-all">
            <span className="p-3 bg-cyan-500/10 text-cyan-400 inline-block rounded-lg border border-cyan-500/20 shadow-inner">
              <Award className="w-6 h-6" />
            </span>
            <h4 className="font-bold text-white text-lg">Expert Mentors</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Highly experienced, dedicated faculty mapping secondary segments through Commerce boards with customized lesson guides.
            </p>
          </div>

          <div className="p-6 bg-white/[0.02] border border-white/[0.04] rounded-2xl space-y-4 shadow-lg hover:border-white/[0.08] hover:bg-white/[0.04] transition-all">
            <span className="p-3 bg-indigo-500/10 text-indigo-400 inline-block rounded-lg border border-indigo-500/20 shadow-inner">
              <Building className="w-6 h-6" />
            </span>
            <h4 className="font-bold text-white text-lg">Infrastructure</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Fully air-conditioned classrooms, CCTV surveillance, computerized mock terminals, and custom evaluation desks.
            </p>
          </div>

          <div className="p-6 bg-white/[0.02] border border-white/[0.04] rounded-2xl space-y-4 shadow-lg hover:border-white/[0.08] hover:bg-white/[0.04] transition-all">
            <span className="p-3 bg-purple-500/10 text-purple-400 inline-block rounded-lg border border-purple-500/20 shadow-inner">
              <Compass className="w-6 h-6" />
            </span>
            <h4 className="font-bold text-white text-lg">Regular Assessments</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Continuous weekly mock checks, detailed evaluations, and parent coordination via our computerized enterprise ERP.
            </p>
          </div>
        </div>
      </section>

      {/* 5. OFFERED CURRICULUMS */}
      <section id="classes" className="border-t border-white/[0.04] bg-white/[0.01] py-24 px-6">
        <div className="max-w-5xl mx-auto space-y-16">
          <div className="text-center space-y-3">
            <span className="text-[10px] text-indigo-400 uppercase font-bold tracking-widest block font-mono">Academic Paths</span>
            <h3 className="text-3xl md:text-4xl font-extrabold text-white">Course Curriculum Offerings</h3>
            <p className="text-sm text-slate-400 max-w-sm mx-auto">Providing structured and certified grade levels training modules</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Box 1: Foundation classes */}
            <div className="p-8 bg-white/[0.02] border border-white/[0.04] hover:border-white/[0.08] rounded-2xl space-y-5 transition-all shadow-xl">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20">
                  <BookOpen className="w-5 h-5 text-glow-cyan" />
                </span>
                <h4 className="text-xl font-bold text-slate-150">Classes 5th to 10th (Secondary)</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Complete secondary curriculum targeting state board guidelines with supreme instruction in Mathematics, Science, English, and Social Studies. Program incorporates worksheets, biweekly checks, and personal review terminals.
              </p>
              <div className="border-t border-white/[0.04] pt-4 flex justify-between items-center text-[10px] text-slate-500 font-mono">
                <span className="tracking-widest uppercase">FOUNDATION PREPARATION GRID</span>
                <a href="#contact" className="text-cyan-400 hover:underline cursor-pointer font-bold tracking-wider">INQUIRE SPEC &rarr;</a>
              </div>
            </div>

            {/* Box 2: Commerce stream */}
            <div className="p-8 bg-white/[0.02] border border-white/[0.04] hover:border-white/[0.08] rounded-2xl space-y-5 transition-all shadow-xl">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                  <Star className="w-5 h-5 text-glow-indigo" />
                </span>
                <h4 className="text-xl font-bold text-slate-150">Classes 11th & 12th Commerce</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Premium curriculum catering to Senior Secondary level Commerce streams including masterclasses in Accountancy, Financial Analysis, Macro/Micro Economics, and Business Studies. Equipped with mock board test banks.
              </p>
              <div className="border-t border-white/[0.04] pt-4 flex justify-between items-center text-[10px] text-slate-500 font-mono">
                <span className="tracking-widest uppercase">SENIOR COMMERCE EXPERTISE</span>
                <a href="#contact" className="text-indigo-400 hover:underline cursor-pointer font-bold tracking-wider">INQUIRE STREAM &rarr;</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. SCHOOL FACILITIES */}
      <section id="facilities" className="max-w-5xl mx-auto px-6 py-24 space-y-16">
        <div className="text-center space-y-3">
          <span className="text-[10px] text-pink-400 uppercase font-bold tracking-widest block font-mono">Environment & Infrastructure</span>
          <h3 className="text-3xl md:text-4xl font-extrabold text-white">Academy Advanced Facilities</h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto">Engineered diligently to maximize educational productivity and visual comfort.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            "Air-Conditioned Classrooms",
            "Personalized Mentoring Desks",
            "CCTV Surveillance Labs",
            "Computerized Test Terminals",
            "Continuous Progress Checks",
            "Catered commerce worksheets",
            "Academic feedback cycles",
            "Digital smart projector rooms"
          ].map((fac, idx) => (
            <div key={idx} className="p-4 bg-white/[0.02] border border-white/[0.04] hover:border-white/[0.08] hover:bg-white/[0.04] rounded-xl font-bold text-xs text-center text-slate-300 transition-all font-sans">
              {fac}
            </div>
          ))}
        </div>
      </section>

      {/* 7. CONTACT DETAILS, ADDRESS, AND MAP */}
      <section id="contact" className="border-t border-white/[0.04] bg-white/[0.01] py-24 px-6 relative">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          
          <div className="space-y-8">
            <div className="space-y-3">
              <span className="text-[10px] text-cyan-400 uppercase font-bold tracking-widest font-mono">Location & Operation</span>
              <h3 className="text-3xl font-extrabold text-white leading-tight">Connect with Academy Desk</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Connect with our administrative desk to schedule a personalized tour, review curriculum structures, or map out an educational roadmap.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-4 text-sm bg-white/[0.01] border border-white/[0.03] p-4 rounded-xl">
                <MapPin className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-200 font-bold text-xs">Academy Location</p>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                    2nd Floor, City Tower, Gaurav Path, Opposite Umang Hospital, Bilaspur, Chhattisgarh 495001, India
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 text-sm bg-white/[0.01] border border-white/[0.03] p-4 rounded-xl">
                <Phone className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-200 font-bold text-xs">Communication Channels</p>
                  <p className="text-slate-400 text-xs font-mono mt-1">+91 97522 55335</p>
                </div>
              </div>

              <div className="flex items-start gap-4 text-sm bg-white/[0.01] border border-white/[0.03] p-4 rounded-xl">
                <Clock className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-200 font-bold text-xs">Operation Timings</p>
                  <p className="text-slate-400 text-xs mt-1">Open Daily — Closes at 9:00 PM (IST)</p>
                </div>
              </div>
            </div>

            {/* Custom high-fidelity mock Map block */}
            <div className="h-48 rounded-2xl bg-[#010204] border border-white/[0.05] flex items-center justify-center p-4 relative overflow-hidden text-center cursor-pointer select-none shadow-2xl group">
              <div className="absolute inset-0 opacity-10 bg-radial-at-c from-cyan-500/20 to-transparent flex flex-wrap gap-2 p-3 transition-opacity duration-500 group-hover:opacity-15">
                {[...Array(60)].map((_, i) => (
                  <span key={i} className="w-1.5 h-1.5 bg-cyan-500/40 rounded-full" />
                ))}
              </div>
              <div className="relative z-10 space-y-1.5">
                <MapPin className="w-7 h-7 text-cyan-400 mx-auto animate-bounce" />
                <p className="text-xs font-bold text-slate-200 uppercase tracking-widest font-sans">GUARAV PATH, BILASPUR • OPP. UMANG HOSPITAL</p>
                <p className="text-[10px] text-slate-500 font-mono">LAT_LON: 22.0744° N, 82.1400° E • IN-CG 495001</p>
              </div>
            </div>
          </div>

          {/* Contact messages form */}
          <div className="p-8 bg-white/[0.02] border border-white/[0.04] rounded-2xl space-y-6 shadow-2xl relative">
            <h4 className="font-bold text-white text-lg">Leave a Callback Query</h4>
            
            {contactSuccess ? (
              <div className="p-5 bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 rounded-xl text-xs font-mono font-bold leading-relaxed text-center animate-pulse">
                ✓ Callback query submitted! Our administration officer will contact you shortly.
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4 text-sm font-medium">
                <div>
                  <label className="block text-xs uppercase text-slate-400 font-bold tracking-wider mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Ramesh Saxena"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full glass-input px-4.5 py-3 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-slate-400 font-bold tracking-wider mb-1.5">Parent Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="parent@gmail.com"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full glass-input px-4.5 py-3 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-slate-400 font-bold tracking-wider mb-1.5">Message Inquiry</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Provide details regarding the Class 11 Commerce schedules or tuition queries..."
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    className="w-full glass-input px-4.5 py-3 rounded-xl text-sm resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-bold rounded-xl text-xs leading-none transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-cyan-500/20"
                >
                  <Send className="w-4 h-4" /> Send Request Callback
                </button>
              </form>
            )}
          </div>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.04] bg-[#020305] py-12 text-center text-xs text-slate-500 space-y-1">
        <p>&copy; 2026 Smart Step Academy. All rights reserved.</p>
        <p className="font-mono text-[10px] text-slate-600 uppercase tracking-widest">Enterprise Educational ERP Terminal • Bilaspur CG</p>
      </footer>
    </div>
  );
}
