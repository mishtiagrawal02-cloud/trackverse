import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { api } from "../api";
import type { StudentUpdate } from "../types";

export default function Sidebar() {
  const { student, gmailEmail, logout, refreshStudent } = useAuth();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function openEdit() {
    setForm({
      name: student?.name ?? undefined,
      college: student?.college ?? undefined,
      major: student?.major ?? undefined,
      graduation_year: student?.graduation_year ?? undefined,
      linkedin_url: student?.linkedin_url ?? undefined,
      github_url: student?.github_url ?? undefined,
      portfolio_url: student?.portfolio_url ?? undefined,
      bio: student?.bio ?? undefined,
    });
    setEditOpen(true);
  }

  async function saveProfile() {
    setSaving(true);
    try {
      await api.updateStudent(form);
      await refreshStudent();
      setEditOpen(false);
    } catch {
      console.warn("Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  const displayName = student?.name || gmailEmail?.split("@")[0] || "Student";
  const avatarLetter = (displayName[0] || "S").toUpperCase();
  const hasExtraInfo = student?.college || student?.major;

  return (
    <aside className="sidebar">
      <div className="sb-logo">
        <div className="logo-row">
          <div className="logo-gem" data-cursor-hover>⬡</div>
          <span className="logo-name">TrackVerse</span>
        </div>
        <div className="logo-ver">v1.0 · PHASE 1 &amp; 2</div>
      </div>

      <div className="nl">Workspace</div>
      <NavLink to="/" end className={({ isActive }) => `ni${isActive ? " on" : ""}`} data-cursor-hover>
        <span className="ni-ic">◈</span>Dashboard
      </NavLink>
      <NavLink to="/calendar" className={({ isActive }) => `ni${isActive ? " on" : ""}`} data-cursor-hover>
        <span className="ni-ic">📅</span>Calendar
        <span className="nb" style={{ background: "var(--amberdim)", color: "var(--amber)" }}>New</span>
      </NavLink>
      <div className="ni" data-cursor-hover>
        <span className="ni-ic">✉</span>Gmail Sync
        <span className="nb" style={{ background: "var(--adim)", color: "var(--accent)" }}>Live</span>
      </div>
      <div className="ni" data-cursor-hover>
        <span className="ni-ic">◇</span>Analytics
        <span className="nb nb-soon">Phase 4</span>
      </div>

      <div className="nl" style={{ marginTop: 8 }}>Intelligence</div>
      <div className="ni" data-cursor-hover>
        <span className="ni-ic">◈</span>Market Fit
        <span className="nb nb-soon">Phase 5</span>
      </div>
      <div className="ni" data-cursor-hover>
        <span className="ni-ic">◎</span>Interview Prep
        <span className="nb nb-soon">Phase 8</span>
      </div>

      <div className="nl" style={{ marginTop: 8 }}>Setup</div>
      <a
        className="ni"
        href="/trackverse-extension.zip"
        download
        data-cursor-hover
      >
        <span className="ni-ic">🧩</span>Download Extension
      </a>

      <div className="sb-foot">
        <div className="user-pill" onClick={openEdit} data-cursor-hover>
          <div className="uav">{avatarLetter}</div>
          <div>
            <div className="uname">{displayName}</div>
            <div className="live-dot">
              {hasExtraInfo
                ? `${student?.college || ""}${student?.college && student?.major ? " · " : ""}${student?.major || ""}`
                : gmailEmail ?? "Connected"
              }
            </div>
          </div>
          <span className="edit-badge" title="Edit profile">✎</span>
        </div>
        <button
          className="ni"
          style={{ width: "100%", marginTop: 8, background: "transparent", border: "none", textAlign: "left" }}
          onClick={handleLogout}
          data-cursor-hover
        >
          <span className="ni-ic">⏻</span>Sign out
        </button>
      </div>

      {/* ── Edit Profile Modal ── */}
      {editOpen && (
        <div className="overlay open" onClick={(e) => { if (e.target === e.currentTarget) setEditOpen(false); }}>
          <div className="modal profile-modal">
            <button className="m-close" onClick={() => setEditOpen(false)} data-cursor-hover>✕</button>
            <div className="m-title">Edit Profile</div>
            <div className="m-sub">Tell us about yourself — helps personalize your dashboard.</div>
            <div className="fg">
              <div className="ff full">
                <label className="fl">Full name</label>
                <input className="fi" value={form.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jane Doe" data-cursor-hover />
              </div>
              <div className="ff">
                <label className="fl">College / University</label>
                <input className="fi" value={form.college ?? ""} onChange={(e) => setForm({ ...form, college: e.target.value })} placeholder="MIT" data-cursor-hover />
              </div>
              <div className="ff">
                <label className="fl">Major / Field</label>
                <input className="fi" value={form.major ?? ""} onChange={(e) => setForm({ ...form, major: e.target.value })} placeholder="Computer Science" data-cursor-hover />
              </div>
              <div className="ff">
                <label className="fl">Graduation year</label>
                <input className="fi" type="number" value={form.graduation_year ?? ""} onChange={(e) => setForm({ ...form, graduation_year: e.target.value ? parseInt(e.target.value) : undefined })} placeholder="2027" data-cursor-hover />
              </div>
              <div className="ff">
                <label className="fl">LinkedIn</label>
                <input className="fi" value={form.linkedin_url ?? ""} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} placeholder="https://linkedin.com/in/..." data-cursor-hover />
              </div>
              <div className="ff">
                <label className="fl">GitHub</label>
                <input className="fi" value={form.github_url ?? ""} onChange={(e) => setForm({ ...form, github_url: e.target.value })} placeholder="https://github.com/..." data-cursor-hover />
              </div>
              <div className="ff full">
                <label className="fl">Portfolio</label>
                <input className="fi" value={form.portfolio_url ?? ""} onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })} placeholder="https://your-site.com" data-cursor-hover />
              </div>
              <div className="ff full">
                <label className="fl">Bio</label>
                <textarea className="fi" rows={3} value={form.bio ?? ""} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="A short bio..." data-cursor-hover />
              </div>
            </div>
            <div className="m-acts">
              <button className="btn btn-ghost" onClick={() => setEditOpen(false)} data-cursor-hover>Cancel</button>
              <button className="btn btn-primary" onClick={saveProfile} disabled={saving} data-cursor-hover>
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
