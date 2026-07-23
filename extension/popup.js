const STATUS_COLORS = { Applied:"#8ECAE6", Shortlisted:"#FFB703", Selected:"#219EBC", Rejected:"#FB8500", Ghosted:"#5B7D8A" };
const STATUS_BG = { Applied:"rgba(142,202,230,.15)", Shortlisted:"rgba(255,183,3,.15)", Selected:"rgba(33,158,188,.15)", Rejected:"rgba(251,133,0,.15)", Ghosted:"rgba(91,125,138,.15)" };
const TYPE_COLORS = { Internship:"#8ECAE6", Hackathon:"#219EBC", Fellowship:"#FFB703", Research:"#FB8500", Other:"#5B7D8A" };

function timeAgo(dateStr) {
  const diff = Math.floor((new Date() - new Date(dateStr)) / 86400000);
  if (diff === 0) return "today";
  if (diff === 1) return "yesterday";
  return `${diff}d ago`;
}

chrome.storage.local.get("recentCaptures", ({ recentCaptures = [] }) => {
  const lc = recentCaptures[0];
  if (lc) {
    document.getElementById("lc-content").innerHTML = `
      <div class="lc-name">${lc.name}${lc.role ? " — " + lc.role : ""}</div>
      <div class="lc-meta">
        <span class="lc-badge" style="background:${STATUS_BG[lc.status]||STATUS_BG.Applied};color:${STATUS_COLORS[lc.status]||STATUS_COLORS.Applied}">${lc.status||"Applied"}</span>
        <span class="lc-badge" style="background:rgba(255,255,255,.06);color:#9FC3D1">${lc.type}</span>
        <span class="lc-time">${lc.platform} · ${timeAgo(lc.savedAt||Date.now())}</span>
      </div>`;
  }

  const counts = { Applied:0, Shortlisted:0, Selected:0 };
  recentCaptures.forEach((a) => { if (counts[a.status] !== undefined) counts[a.status]++; });
  document.getElementById("stats-row").innerHTML = `
    <div class="mini-stat"><div class="ms-val" style="color:#EAF6FB">${recentCaptures.length}</div><div class="ms-label">Total</div></div>
    <div class="mini-stat"><div class="ms-val" style="color:#8ECAE6">${counts.Applied}</div><div class="ms-label">Applied</div></div>
    <div class="mini-stat"><div class="ms-val" style="color:#FFB703">${counts.Shortlisted}</div><div class="ms-label">Short</div></div>
    <div class="mini-stat"><div class="ms-val" style="color:#219EBC">${counts.Selected}</div><div class="ms-label">Selected</div></div>
  `;

  const recents = recentCaptures.slice(0, 4);
  document.getElementById("recent-list").innerHTML = recents.length
    ? recents.map(a => `
      <div class="recent-item">
        <span class="ri-dot" style="background:${TYPE_COLORS[a.type]||"#5B7D8A"}"></span>
        <div class="ri-info"><div class="ri-name">${a.name}</div><div class="ri-sub">${a.platform} · ${timeAgo(a.savedAt||Date.now())}</div></div>
        <span class="ri-badge" style="background:${STATUS_BG[a.status]||STATUS_BG.Applied};color:${STATUS_COLORS[a.status]||STATUS_COLORS.Applied}">${a.status||"Applied"}</span>
      </div>`).join("")
    : '<div class="empty-capture">No applications yet</div>';
});

document.getElementById("open-options").addEventListener("click", () => chrome.runtime.openOptionsPage());
document.getElementById("open-dashboard").addEventListener("click", async () => {
  const { apiUrl } = await chrome.storage.sync.get("apiUrl");
  chrome.tabs.create({ url: "http://127.0.0.1:5500/frontend/index.html" }); // adjust to your local server
});
