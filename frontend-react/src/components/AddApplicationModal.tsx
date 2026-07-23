import { useState } from "react";
import type { ApplicationCreate, AppType, Platform, AppStatus } from "../types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: ApplicationCreate) => void;
}

const PLATFORMS: Platform[] = ["LinkedIn", "Unstop", "Devfolio", "Devpost", "Internshala", "Dare2Compete", "Other"];
const TYPES: AppType[] = ["Internship", "Hackathon", "Fellowship", "Research", "Competition", "Other"];
const STATUSES: AppStatus[] = ["Applied", "Shortlisted", "Selected", "Rejected", "Ghosted"];

export default function AddApplicationModal({ open, onClose, onSubmit }: Props) {
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("");
  const [platform, setPlatform] = useState<Platform>("LinkedIn");
  const [type, setType] = useState<AppType>("Internship");
  const [status, setStatus] = useState<AppStatus>("Applied");
  const [deadline, setDeadline] = useState("");

  if (!open) return null;

  function reset() {
    setName(""); setOrganization(""); setRole(""); setDeadline("");
    setPlatform("LinkedIn"); setType("Internship"); setStatus("Applied");
  }

  function handleSubmit() {
    if (!name.trim() || !organization.trim()) return;
    onSubmit({
      name: name.trim(),
      organization: organization.trim(),
      role: role.trim() || undefined,
      platform, type, status,
      deadline: deadline || null,
    });
    reset();
  }

  return (
    <div className="overlay open" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <button className="m-close" onClick={onClose} data-cursor-hover>✕</button>
        <div className="m-title">Add application</div>
        <div className="m-sub">Log manually — the extension does this automatically.</div>
        <div className="fg">
          <div className="ff full">
            <label className="fl">Organisation / Company</label>
            <input className="fi" value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="e.g. Google" data-cursor-hover />
          </div>
          <div className="ff full">
            <label className="fl">Application title</label>
            <input className="fi" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. SWE Intern 2026" data-cursor-hover />
          </div>
          <div className="ff">
            <label className="fl">Role (optional)</label>
            <input className="fi" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Backend, ML, etc." data-cursor-hover />
          </div>
          <div className="ff">
            <label className="fl">Platform</label>
            <select className="fsel" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} data-cursor-hover>
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="ff">
            <label className="fl">Type</label>
            <select className="fsel" value={type} onChange={(e) => setType(e.target.value as AppType)} data-cursor-hover>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="ff">
            <label className="fl">Status</label>
            <select className="fsel" value={status} onChange={(e) => setStatus(e.target.value as AppStatus)} data-cursor-hover>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="ff">
            <label className="fl">Deadline</label>
            <input className="fi" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} data-cursor-hover />
          </div>
        </div>
        <div className="m-acts">
          <button className="btn btn-ghost" onClick={onClose} data-cursor-hover>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} data-cursor-hover>Add</button>
        </div>
      </div>
    </div>
  );
}
