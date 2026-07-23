import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthed, checking } = useAuth();

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--sub)", fontSize: 13 }}>
        Checking session…
      </div>
    );
  }

  if (!isAuthed) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
