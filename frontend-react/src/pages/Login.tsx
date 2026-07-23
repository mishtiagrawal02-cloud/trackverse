import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");
    try {
      await login();
      navigate("/");
    } catch {
      setError("Couldn't connect — is the backend running on 127.0.0.1:8000?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="orbs">
        <div className="orb o1" /><div className="orb o2" /><div className="orb o3" />
      </div>

      <div className="login-card">
        <div className="logo-row" style={{ justifyContent: "center", marginBottom: 24 }}>
          <div className="logo-gem" style={{ width: 44, height: 44, fontSize: 22 }}>⬡</div>
        </div>
        <h1 className="login-title">TrackVerse</h1>
        <p className="login-sub">
          Automatic application tracking — internships, hackathons, deadlines,
          and academic dates, all in one place.
        </p>

        <button className="google-btn" onClick={handleGoogleLogin} disabled={loading} data-cursor-hover>
          <svg width="18" height="18" viewBox="0 0 18 18" style={{ marginRight: 10 }}>
            <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A9 9 0 0 0 9 18z"/>
            <path fill="#FBBC05" d="M3.95 10.7A5.4 5.4 0 0 1 3.67 9c0-.59.1-1.17.28-1.7V4.97H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.03l2.99-2.33z"/>
            <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.97l2.99 2.33C4.66 5.17 6.65 3.58 9 3.58z"/>
          </svg>
          {loading ? "Connecting…" : "Sign in with Google"}
        </button>

        {error && <div className="login-error">{error}</div>}

        <p className="login-note">
          TrackVerse reads your inbox for application status updates and
          academic deadlines — read-only, nothing is ever sent on your behalf.
        </p>

        <div className="login-demo-note">
          <strong>Demo mode:</strong> real Gmail OAuth needs a Google Cloud
          project that can't ship pre-configured in this codebase. This
          button connects a demo account so the full pipeline is testable —
          see <code>backend/routers/gmail.py</code> to wire up real OAuth.
        </div>
      </div>
    </div>
  );
}
