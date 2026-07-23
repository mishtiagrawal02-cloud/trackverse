import type { Application, AppStatus } from "../types";

const PLATFORM_COLORS: Record<string, string> = {
  LinkedIn: "#0A66C2", Unstop: "#219EBC", Devfolio: "#8ECAE6",
  Devpost: "#023047", Internshala: "#FFB703", Dare2Compete: "#FB8500", Other: "#5B7D8A",
};
const STATUS_OPTIONS: AppStatus[] = ["Applied", "Shortlisted", "Selected", "Rejected", "Ghosted"];

function deadlineInfo(dl: string | null) {
  if (!dl) return { text: "—", cls: "dl-ok" };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(dl);
  const diff = Math.ceil((d.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return { text: `${Math.abs(diff)}d ago`, cls: "dl-past" };
  if (diff === 0) return { text: "Today", cls: "dl-near" };
  if (diff <= 5) return { text: `${diff}d left`, cls: "dl-near" };
  return { text: dl, cls: "dl-ok" };
}

interface Props {
  apps: Application[];
  filter: string;
  search: string;
  onStatusChange: (id: number, status: AppStatus) => void;
  onDelete: (id: number) => void;
}

export default function ApplicationTable({ apps, filter, search, onStatusChange, onDelete }: Props) {
  const q = search.toLowerCase();
  const rows = apps.filter((a) => {
    const matchFilter = filter === "All" || a.type === filter;
    const matchSearch = !q || a.name.toLowerCase().includes(q) || (a.role ?? "").toLowerCase().includes(q) || a.platform.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  if (!rows.length) {
    return (
      <div className="tbl-wrap">
        <div className="empty">
          <div className="empty-ic">◈</div>
          <div className="empty-t">{apps.length === 0 ? "No applications yet" : "No results"}</div>
          <div className="empty-s">{apps.length === 0 ? "Install the extension or add one manually." : "Try a different filter."}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="tbl-wrap">
      <div className="tbl-head">
        <div className="th">Application</div><div className="th">Platform</div>
        <div className="th">Type</div><div className="th">Status</div>
        <div className="th">Deadline</div><div className="th"></div>
      </div>
      {rows.map((a) => {
        const dl = deadlineInfo(a.deadline);
        return (
          <div className="row" key={a.id} data-cursor-hover>
            <div>
              <div className="rname">{a.name}</div>
              <div className="rorg">{a.role ?? ""}</div>
            </div>
            <div className="rpf">
              <span className="rpdot" style={{ background: PLATFORM_COLORS[a.platform] ?? "#5B7D8A" }} />
              {a.platform}
            </div>
            <div><span className={`ttag tt-${a.type.toLowerCase()}`}>{a.type}</span></div>
            <div>
              <select
                className={`sstat ss-${a.status.toLowerCase()}`}
                value={a.status}
                onChange={(e) => onStatusChange(a.id, e.target.value as AppStatus)}
                data-cursor-hover
              >
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className={`rdl ${dl.cls}`}>{dl.text}</div>
            <div className="racts">
              <button className="ract del" onClick={() => onDelete(a.id)} data-cursor-hover>✕</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
