import React, { createContext, useContext, useState, useEffect } from "react";
import { User, AcademyNotification } from "../types";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  notifications: AcademyNotification[];
  refreshUser: () => Promise<void>;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  addNotification: (n: AcademyNotification) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<AcademyNotification[]>([]);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (e) {
      console.error("Failed to load notifications", e);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await fetch("/api/auth/current");
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      }
    } catch (err) {
      console.error("Error verifying current auth status", err);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        fetchNotifications();
        return { success: true };
      }
      return { success: false, error: data.error || "Authentication failed" };
    } catch (err) {
      return { success: false, error: "Network error occurred. Please try again." };
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
    } catch (err) {
      console.error("Logout fail", err);
    }
  };

  const addNotification = (n: AcademyNotification) => {
    setNotifications((prev) => {
      // Prevent duplicate notification IDs
      if (prev.some((e) => e.id === n.id)) return prev;
      return [n, ...prev];
    });
  };

  // Run on mount
  useEffect(() => {
    refreshUser();
  }, []);

  // Sync Notifications & open live SSE feed if logged in
  useEffect(() => {
    fetchNotifications();

    // Configure HTML5 EventSource for real-time announcements
    const eventSource = new EventSource("/api/realtime/stream");

    eventSource.addEventListener("notification", (event: any) => {
      try {
        const notif = JSON.parse(event.data);
        addNotification(notif);
      } catch (err) {
        console.error("Error reading live notification", err);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, notifications, refreshUser, login, logout, addNotification }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be nested within AuthProvider");
  }
  return context;
};
