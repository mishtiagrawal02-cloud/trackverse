import { useState } from "react";
import { useApplications } from "../hooks/useApplications";
import StatsGrid from "../components/StatsGrid";
import ApplicationTable from "../components/ApplicationTable";
import AddApplicationModal from "../components/AddApplicationModal";

const FILTERS = ["All", "Internship", "Hackathon", "Fellowship", "Research"];

export default function Dashboard() {
  const { apps, addApp, updateStatus, remove, syncGmail } = useApplications();
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [bannerVisible, setBannerVisible] = useState(true);

  return (
    <>
      <div className="topbar">
        <div className="tb-left">
          <h1>Dashboard</h1>
          <p>Everything you've applied to — tracked automatically.</p>
        </div>
        <div className="tb-right">
          <button className="btn btn-ghost" onClick={() => setModalOpen(true)} data-cursor-hover>+ Manual add</button>
          <button className="btn btn-primary" onClick={syncGmail} data-cursor-hover>✉ Sync Gmail</button>
        </div>
      </div>

      {bannerVisible && (
        <div className="install-banner">
          <div className="ib-icon">🧩</div>
          <div className="ib-text">
            <h3>Install the TrackVerse Chrome Extension</h3>
            <p>Auto-captures every application — zero manual input.</p>
          </div>
          <div className="ib-right">
            <a className="ext-download" href="/trackverse-extension.zip" download data-cursor-hover>
              ⬇ Download Extension
            </a>
            <button className="ib-close" onClick={() => setBannerVisible(false)} data-cursor-hover>✕</button>
          </div>
        </div>
      )}

      <StatsGrid apps={apps} />

      <div className="fbar">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`chip${filter === f ? " on" : ""}`}
            onClick={() => setFilter(f)}
            data-cursor-hover
          >
            {f}
          </button>
        ))}
        <div className="srch">
          <span className="srch-ic">⌕</span>
          <input
            type="text"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-cursor-hover
          />
        </div>
      </div>

      <ApplicationTable apps={apps} filter={filter} search={search} onStatusChange={updateStatus} onDelete={remove} />

      <AddApplicationModal open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={(p) => { addApp(p); setModalOpen(false); }} />
    </>
  );
}
