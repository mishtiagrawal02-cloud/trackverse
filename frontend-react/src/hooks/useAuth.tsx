import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from "react";
import { api } from "../api";
import type { Student } from "../types";

interface AuthState {
  isAuthed: boolean;
  gmailEmail: string | null;
  student: Student | null;
  checking: boolean;
  syncing: boolean;
  login: () => void;
  logout: () => void;
  refreshStudent: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const API_BASE = "http://127.0.0.1:8000";
const AUTO_SYNC_FLAG = "tv_auto_sync_after_auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthed, setIsAuthed] = useState(false);
  const [gmailEmail, setGmailEmail] = useState<string | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [checking, setChecking] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const syncedRef = useRef(false);

  // On load, ask the backend directly whether Gmail is connected —
  // source of truth is the UserToken row, not localStorage, so a
  // page refresh reflects the real session state.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/gmail/status`);
        const data = await res.json();
        if (data.connected) {
          setIsAuthed(true);
          setGmailEmail(data.gmail_email ?? null);
          // Also load the student profile
          try {
            const s = await api.getStudent();
            setStudent(s);
          } catch {
            console.warn("TV: Could not load student profile");
          }
        }
      } catch {
        // backend unreachable — treat as not authed, Login page will surface the error
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  // Separate effect: trigger Gmail auto-sync AFTER auth check finishes
  // so the UI renders immediately instead of blocking on sync.
  useEffect(() => {
    if (!checking && isAuthed) {
      const shouldAutoSync = sessionStorage.getItem(AUTO_SYNC_FLAG) === "true";
      if (shouldAutoSync && !syncedRef.current) {
        syncedRef.current = true;
        sessionStorage.removeItem(AUTO_SYNC_FLAG);
        setSyncing(true);
        api.gmailSync()
          .then((r) => {
            console.log(
              `TV: Auto-sync complete — ${r.applications_updated} statuses updated, `
              + `${r.calendar_events_created} academic dates found`
            );
          })
          .catch(() => {
            console.warn("TV: Auto-sync after auth failed — will retry on manual sync");
          })
          .finally(() => setSyncing(false));
      }
    }
  }, [checking, isAuthed]);

  async function refreshStudent() {
    try {
      const s = await api.getStudent();
      setStudent(s);
      setGmailEmail(s.email);
    } catch {
      console.warn("TV: Could not refresh student profile");
    }
  }

  function login() {
    sessionStorage.setItem(AUTO_SYNC_FLAG, "true");
    window.location.href = `${API_BASE}/api/auth/gmail/start`;
  }

  function logout() {
    setIsAuthed(false);
    setGmailEmail(null);
    setStudent(null);
    syncedRef.current = false;
  }

  return (
    <AuthContext.Provider value={{ isAuthed, gmailEmail, student, checking, syncing, login, logout, refreshStudent }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
