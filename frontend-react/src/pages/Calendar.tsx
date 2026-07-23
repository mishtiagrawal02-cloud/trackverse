import { useState } from "react";
import { useCalendarEvents } from "../hooks/useCalendarEvents";
import CalendarGrid from "../components/CalendarGrid";
import type { EventType } from "../types";

const EVT_COLOR: Record<EventType, string> = {
  application_deadline: "#FFB703",
  academic_exam: "#8ECAE6",
  academic_submission: "#219EBC",
  manual: "#9FC3D1",
};
const EVT_LABEL: Record<EventType, string> = {
  application_deadline: "Deadline",
  academic_exam: "Exam",
  academic_submission: "Submission",
  manual: "Reminder",
};

export default function Calendar() {
  const { events, addEvent, removeEvent, syncGmail } = useCalendarEvents();
  const [viewDate, setViewDate] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<EventType>("academic_exam");
  const [date, setDate] = useState("");

  function shiftMonth(n: number) {
    setViewDate((d) => {
      const nd = new Date(d);
      nd.setMonth(nd.getMonth() + n);
      return nd;
    });
  }

  function handleAdd() {
    if (!title.trim() || !date) return;
    addEvent({ title: title.trim(), event_type: type, event_date: date, source: "manual" });
    setTitle(""); setDate(""); setModalOpen(false);
  }

  const todayStr = new Date().toISOString().split("T")[0];
  const upcoming = events
    .filter((e) => e.event_date >= todayStr)
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .slice(0, 15);

  return (
    <>
      <div className="topbar">
        <div className="tb-left">
          <h1>Calendar</h1>
          <p>Application deadlines and academic dates — one unified view.</p>
        </div>
        <div className="tb-right">
          <button className="btn btn-ghost" onClick={() => setModalOpen(true)} data-cursor-hover>+ Add event</button>
          <button className="btn btn-primary" onClick={syncGmail} data-cursor-hover>✉ Sync academic dates</button>
        </div>
      </div>

      <div className="cal-wrap">
        <div className="cal-head">
          <div className="cal-title">{viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</div>
          <div className="cal-nav">
            <button className="btn btn-ghost" onClick={() => shiftMonth(-1)} data-cursor-hover>‹ Prev</button>
            <button className="btn btn-ghost" onClick={() => setViewDate(new Date())} data-cursor-hover>Today</button>
            <button className="btn btn-ghost" onClick={() => shiftMonth(1)} data-cursor-hover>Next ›</button>
          </div>
        </div>

        <CalendarGrid viewDate={viewDate} events={events} />

        <div className="cal-legend">
          <div className="leg-item"><span className="leg-dot" style={{ background: "#FFB703" }} />Application deadline</div>
          <div className="leg-item"><span className="leg-dot" style={{ background: "#8ECAE6" }} />Academic exam</div>
          <div className="leg-item"><span className="leg-dot" style={{ background: "#219EBC" }} />Assignment / paper submission</div>
          <div className="leg-item"><span className="leg-dot" style={{ background: "#9FC3D1" }} />Manual event</div>
        </div>
      </div>

      <div className="tbl-wrap">
        <div className="tbl-head" style={{ gridTemplateColumns: "2fr 1fr 1fr 60px" }}>
          <div className="th">Event</div><div className="th">Type</div><div className="th">Date</div><div className="th"></div>
        </div>
        {upcoming.length === 0 ? (
          <div className="empty">
            <div className="empty-ic">📅</div>
            <div className="empty-t">No upcoming events</div>
            <div className="empty-s">Deadlines and academic dates will appear here automatically.</div>
          </div>
        ) : (
          upcoming.map((e) => (
            <div className="row" style={{ gridTemplateColumns: "2fr 1fr 1fr 60px" }} key={e.id} data-cursor-hover>
              <div><div className="rname">{e.title}</div></div>
              <div><span className="ttag" style={{ background: `${EVT_COLOR[e.event_type]}22`, color: EVT_COLOR[e.event_type] }}>{EVT_LABEL[e.event_type]}</span></div>
              <div className="rdl dl-ok">{e.event_date}</div>
              <div className="racts"><button className="ract del" onClick={() => removeEvent(e.id)} data-cursor-hover>✕</button></div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="overlay open" onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}>
          <div className="modal">
            <button className="m-close" onClick={() => setModalOpen(false)} data-cursor-hover>✕</button>
            <div className="m-title">Add calendar event</div>
            <div className="m-sub">Manually add an academic date or reminder.</div>
            <div className="fg">
              <div className="ff full">
                <label className="fl">Title</label>
                <input className="fi" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Mid-sem exam — DBMS" data-cursor-hover />
              </div>
              <div className="ff">
                <label className="fl">Type</label>
                <select className="fsel" value={type} onChange={(e) => setType(e.target.value as EventType)} data-cursor-hover>
                  <option value="academic_exam">Academic exam</option>
                  <option value="academic_submission">Assignment / paper</option>
                  <option value="manual">Other reminder</option>
                </select>
              </div>
              <div className="ff">
                <label className="fl">Date</label>
                <input className="fi" type="date" value={date} onChange={(e) => setDate(e.target.value)} data-cursor-hover />
              </div>
            </div>
            <div className="m-acts">
              <button className="btn btn-ghost" onClick={() => setModalOpen(false)} data-cursor-hover>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd} data-cursor-hover>Add</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
