import type { CalendarEvent, EventType } from "../types";

const EVT_CLASS: Record<EventType, string> = {
  application_deadline: "evt-deadline",
  academic_exam: "evt-exam",
  academic_submission: "evt-submission",
  manual: "evt-manual",
};

// Fix per feedback: weekday labels must be unmistakably visible — full
// names abbreviated to 3 letters, bold, high-contrast, in their own
// pill-style row directly above the date grid, weekends colour-flagged.
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface Props {
  viewDate: Date;
  events: CalendarEvent[];
}

export default function CalendarGrid({ viewDate, events }: Props) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = new Date().toISOString().split("T")[0];

  const evByDate: Record<string, CalendarEvent[]> = {};
  events.forEach((e) => {
    (evByDate[e.event_date] ??= []).push(e);
  });

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <>
      {/* Weekday header — Mon/Tue/Wed etc, explicit and high-contrast */}
      <div className="cal-dow-row">
        {DOW.map((d, i) => (
          <div key={d} className={`cal-dow-cell${i === 0 || i === 6 ? " weekend" : ""}`}>
            {d}
          </div>
        ))}
      </div>

      <div className="cal-grid">
        {cells.map((d, idx) => {
          if (d === null) return <div className="cal-day empty" key={`empty-${idx}`} />;
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const isToday = dateStr === todayStr;
          const dayEvents = evByDate[dateStr] ?? [];
          return (
            <div className={`cal-day${isToday ? " today" : ""}`} key={dateStr} data-cursor-hover>
              <div className="cal-daynum">{d}</div>
              {dayEvents.slice(0, 3).map((e) => (
                <div className={`cal-evt ${EVT_CLASS[e.event_type]}`} title={e.title} key={e.id}>
                  {e.title}
                </div>
              ))}
              {dayEvents.length > 3 && (
                <div style={{ fontSize: 9, color: "var(--dim)" }}>+{dayEvents.length - 3} more</div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
