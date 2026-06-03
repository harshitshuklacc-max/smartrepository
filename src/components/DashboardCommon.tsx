import React, { useState } from "react";
import { GraduationCap, Shield, BookOpen, AlertCircle, Sparkles, Phone, MapPin, Clock } from "lucide-react";
const logoUrl = "/logo.png";

interface PortalLoginProps {
  onLogin: (u: string, p: string) => Promise<boolean>;
  authError: string | null;
  setAuthError: (err: string | null) => void;
}

export const PortalLogin: React.FC<PortalLoginProps> = ({ onLogin, authError, setAuthError }) => {
  const [selectedRole, setSelectedRole] = useState<"ADMIN" | "TEACHER" | "STUDENT">("STUDENT");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setAuthError("Please input username and password credentials");
      return;
    }
    setSubmitting(true);
    setAuthError(null);
    try {
      const success = await onLogin(username, password);
      if (!success) {
        setAuthError("Access rejected. Please verify configured username or password");
      }
    } catch (err) {
      setAuthError("Database lookup timed out. Please contact Smart Step administration.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillQuickDemo = () => {
    if (selectedRole === "ADMIN") {
      setUsername("admin");
      setPassword("admin123");
    } else if (selectedRole === "TEACHER") {
      setUsername("teacher.sharma");
      setPassword("demo123");
    } else {
      setUsername("student.akash");
      setPassword("demo123");
    }
  };

  return (
    <div id="login-layout" className="min-h-screen bg-[#030508] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Visual glowing space background accents */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-550/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-white/[0.01] backdrop-blur-2xl border border-white/[0.04] p-8 md:p-10 rounded-3xl space-y-7 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative z-10 animate-fade-in">
        
        {/* Header decoration */}
        <div className="text-center space-y-2">
          <img 
            src={logoUrl} 
            alt="Smart Step Academy Logo" 
            className="mx-auto w-16 h-16 rounded-2xl object-cover shadow-xl shadow-cyan-500/10 ring-2 ring-white/[0.04] transition-all duration-300"
            referrerPolicy="no-referrer"
          />
          <h2 className="text-2xl font-extrabold tracking-tight mt-3 text-white">Smart Step Portal</h2>
          <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Classrooms & Administration Terminals</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-black/[0.3] rounded-xl border border-white/[0.04] text-xs">
          {[
            { id: "STUDENT", label: "Student", icon: BookOpen },
            { id: "TEACHER", label: "Teacher", icon: Sparkles },
            { id: "ADMIN", label: "Admin", icon: Shield }
          ].map(role => {
            const Icon = role.icon;
            return (
              <button
                key={role.id}
                id={`tab-${role.id}`}
                onClick={() => {
                  setSelectedRole(role.id as any);
                  setAuthError(null);
                }}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-lg font-bold pointer cursor-pointer transition-all duration-300 ${
                  selectedRole === role.id 
                    ? "bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/10" 
                    : "text-slate-400 hover:text-white hover:bg-white/[0.02]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {role.label}
              </button>
            );
          })}
        </div>

        {/* Alert Dialog */}
        {authError && (
          <div id="auth-alert" className="p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs uppercase font-bold text-slate-400 mb-1.5">Academy Username</label>
            <input
              type="text"
              required
              id="input-username"
              placeholder={
                selectedRole === "ADMIN" ? "admin" :
                selectedRole === "TEACHER" ? "teacher.sharma" :
                "student.akash"
              }
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setAuthError(null);
              }}
              className="w-full glass-input px-4.5 py-3 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none transition-colors font-mono"
            />
          </div>

          <div>
            <label className="block text-xs uppercase font-bold text-slate-400 mb-1.5">Access Password</label>
            <input
              type="password"
              required
              id="input-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setAuthError(null);
              }}
              className="w-full glass-input px-4.5 py-3 rounded-xl text-slate-100 placeholder-slate-650 focus:outline-none transition-colors font-mono"
            />
          </div>

          <button
            type="submit"
            id="btn-submit-login"
            disabled={submitting}
            className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:from-cyan-800 disabled:to-indigo-800 text-white font-extrabold rounded-xl transition-all shadow-lg shadow-cyan-600/10 flex items-center justify-center cursor-pointer uppercase text-xs tracking-wider"
          >
            {submitting ? "Validating Session Logs..." : `Access ${selectedRole} Portal`}
          </button>
        </form>

        {/* Quick Credentials Seeder for Demonstration */}
        <div className="pt-3 border-t border-white/[0.04] text-center text-xs text-slate-400">
          <span>Demonstration Check? </span>
          <button 
            type="button"
            onClick={fillQuickDemo}
            className="text-cyan-400 hover:underline font-bold"
          >
            Pre-fill Demo Credentials
          </button>
        </div>

      </div>
    </div>
  );
};
