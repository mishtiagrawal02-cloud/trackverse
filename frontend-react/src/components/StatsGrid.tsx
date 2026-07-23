import type { Application } from "../types";

export default function StatsGrid({ apps }: { apps: Application[] }) {
  const count = (s: Application["status"]) => apps.filter((a) => a.status === s).length;

  const cards = [
    { cls: "s0", label: "Total", val: apps.length, sub: "all time" },
    { cls: "s1", label: "Applied", val: count("Applied"), sub: "awaiting" },
    { cls: "s2", label: "Shortlisted", val: count("Shortlisted"), sub: "in progress" },
    { cls: "s3", label: "Selected", val: count("Selected"), sub: "🎉" },
    { cls: "s4", label: "Rejected", val: count("Rejected"), sub: "keep going" },
  ];

  return (
    <div className="stats">
      {cards.map((c) => (
        <div className={`sc ${c.cls}`} key={c.label} data-cursor-hover>
          <div className="sc-label">{c.label}</div>
          <div className="sc-val">{c.val}</div>
          <div className="sc-sub">{c.sub}</div>
        </div>
      ))}
    </div>
  );
}
