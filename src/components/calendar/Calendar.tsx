"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useWindowManager } from "@/context/WindowManagerContext";
import { addDays, addMonths, calendarIds, calendars, dateKey, eventsOnDay, getEventsSnapshot, newEvent, parseEvents, saveEvents, subscribeEvents, weekStart, type CalendarEvent, type CalendarId } from "./calendarData";
import styles from "./Calendar.module.css";

type View = "Month" | "Week" | "Day";
const emptySnapshot = () => "[]";

function EventEditor({ event, onSave, onDelete, onClose }: {
  event: CalendarEvent; onSave: (event: CalendarEvent) => void; onDelete: () => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState(event);
  const [error, setError] = useState("");
  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={styles.editor} onClick={(e) => e.stopPropagation()} onSubmit={(e) => {
        e.preventDefault();
        if (!draft.title.trim()) { setError("Enter an event title."); return; }
        const normalized = draft.allDay ? { ...draft, start: draft.start.slice(0, 10) + "T00:00", end: draft.end.slice(0, 10) + "T23:59" } : draft;
        if (!(new Date(normalized.end).getTime() > new Date(normalized.start).getTime())) {
          setError("The end must be after the start."); return;
        }
        onSave({ ...normalized, title: draft.title.trim() });
      }}>
        <h2>{event.id ? "Edit event" : "New event"}</h2>
        <label>Title<input autoFocus required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Event title" /></label>
        <label>Calendar<select value={draft.calendar} onChange={(e) => setDraft({ ...draft, calendar: e.target.value as CalendarId })}>
          {calendarIds.map((id) => <option key={id} value={id}>{calendars[id].name}</option>)}
        </select></label>
        <label className={styles.check}><input type="checkbox" checked={draft.allDay} onChange={(e) => {
          const allDay = e.target.checked;
          setDraft({ ...draft, allDay, start: draft.start.slice(0, 10) + (allDay ? "T00:00" : "T09:00"), end: draft.end.slice(0, 10) + (allDay ? "T23:59" : "T10:00") });
        }} /> All-day event</label>
        {(["start", "end"] as const).map((field) => <label key={field}>{field === "start" ? "Starts" : "Ends"}
          <input required type={draft.allDay ? "date" : "datetime-local"} value={draft.allDay ? draft[field].slice(0, 10) : draft[field]}
            onChange={(e) => setDraft({ ...draft, [field]: e.target.value + (draft.allDay ? field === "start" ? "T00:00" : "T23:59" : "") })} />
        </label>)}
        <label>Notes<textarea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={2} /></label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          {event.id && <button type="button" className={styles.delete} onClick={onDelete}>Delete</button>}
          <span />
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className={styles.primary}>Save</button>
        </div>
      </form>
    </div>
  );
}

export default function Calendar() {
  const { windows, activeAppId, closeApp, minimizeApp, toggleMaximizeApp, restoreApp } = useWindowManager();
  const win = windows.calendar;
  const raw = useSyncExternalStore(subscribeEvents, getEventsSnapshot, emptySnapshot);
  const events = useMemo(() => parseEvents(raw), [raw]);
  const [selected, setSelected] = useState(() => new Date());
  const [view, setView] = useState<View>("Month");
  const [visible, setVisible] = useState<CalendarId[]>([...calendarIds]);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [error, setError] = useState("");
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; rect: DOMRect } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (view !== "Month" && scroller.current) scroller.current.scrollTop = 8 * 44;
  }, [view, win?.isOpen, win?.isMinimized]);

  useEffect(() => {
    if (!editing || activeAppId !== "calendar") return;
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setEditing(null); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [editing, activeAppId]);

  if (!win?.isOpen || win.isMinimized) return null;
  const first = new Date(selected.getFullYear(), selected.getMonth(), 1);
  const gridStart = weekStart(first);
  const monthDays = new Date(selected.getFullYear(), selected.getMonth() + 1, 0).getDate();
  const rows = Math.ceil((((first.getDay() + 6) % 7) + monthDays) / 7);
  const days = view === "Month" ? Array.from({ length: rows * 7 }, (_, i) => addDays(gridStart, i))
    : view === "Week" ? Array.from({ length: 7 }, (_, i) => addDays(weekStart(selected), i)) : [selected];
  const filtered = events.filter((event) => visible.includes(event.calendar));
  const today = dateKey(new Date());
  const navigate = (direction: number) => setSelected((date) => view === "Month" ? addMonths(date, direction) : addDays(date, direction * (view === "Week" ? 7 : 1)));
  const create = (date: Date) => { setError(""); setEditing(newEvent(date)); };
  const persist = (next: CalendarEvent[]) => {
    if (!saveEvents(next)) { setError("Browser storage is unavailable. Your changes could not be saved."); return; }
    setError(""); setEditing(null);
  };
  const title = view === "Day" ? selected.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    : selected.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const eventButton = (event: CalendarEvent) => (
    <button key={event.id} type="button" className={styles.event} style={{ "--event-color": calendars[event.calendar].color } as React.CSSProperties}
      onClick={(e) => { e.stopPropagation(); setError(""); setEditing(event); }}>
      {!event.allDay && <span className={styles.eventTime}>{new Date(event.start).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>}
      <span>{event.title}</span>
    </button>
  );
  return (
    <div ref={panel} data-window-id={"calendar"} role="region" aria-label="Calendar" className={`mac-desktop-window ${styles.window} ${win.isMaximized ? styles.maximized : ""}`}
      style={{ zIndex: win.zIndex, translate: win.isMaximized ? undefined : `${offset.x}px ${offset.y}px` }}
      onPointerDown={() => { if (activeAppId !== "calendar") restoreApp("calendar"); }}>
      <div className={styles.titlebar} onPointerDown={(e) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest("button") || win.isMaximized || !panel.current) return;
        drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y, rect: panel.current.getBoundingClientRect() };
        e.currentTarget.setPointerCapture(e.pointerId);
      }} onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dx = Math.max(-d.rect.left + 4, Math.min(window.innerWidth - d.rect.right - 4, e.clientX - d.x));
        const dy = Math.max(32 - d.rect.top, Math.min(window.innerHeight - d.rect.top - 40, e.clientY - d.y));
        setOffset({ x: d.ox + dx, y: d.oy + dy });
      }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
        onDoubleClick={() => toggleMaximizeApp("calendar")}>
        <div className={styles.lights}>
          <button aria-label="Close Calendar" onClick={() => closeApp("calendar")} />
          <button aria-label="Minimize Calendar" onClick={() => minimizeApp("calendar")} />
          <button aria-label="Zoom Calendar" onClick={() => toggleMaximizeApp("calendar")} />
        </div>
        <strong>Calendar</strong>
      </div>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <h3>Calendars</h3>
          {calendarIds.map((id) => <label key={id} className={styles.calendarLabel}>
            <input type="checkbox" checked={visible.includes(id)} style={{ accentColor: calendars[id].color }}
              onChange={() => setVisible((v) => v.includes(id) ? v.filter((x) => x !== id) : [...v, id])} />
            {calendars[id].name}
          </label>)}
          <p>Stored on this device</p>
        </aside>
        <main className={styles.main}>
          <div className={styles.toolbar}>
            <div className={styles.nav}>
              <button onClick={() => setSelected(new Date())}>Today</button>
              <button aria-label="Previous period" onClick={() => navigate(-1)}>‹</button>
              <button aria-label="Next period" onClick={() => navigate(1)}>›</button>
            </div>
            <div className={styles.views}>{(["Day", "Week", "Month"] as View[]).map((v) =>
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}</div>
            <button className={styles.add} aria-label="New event" onClick={() => create(selected)}>＋</button>
          </div>
          <h1 className={styles.heading}>{title}</h1>
          {view === "Month" ? (
            <div className={styles.month}>
              <div className={styles.weekdays}>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}</div>
              <div className={styles.monthGrid} style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
                {days.map((day) => <div key={dateKey(day)} className={`${styles.dayCell} ${day.getMonth() !== selected.getMonth() ? styles.outside : ""}`}
                  onDoubleClick={() => create(day)}>
                  <button className={`${styles.dayNumber} ${dateKey(day) === today ? styles.today : ""}`}
                    aria-label={day.toDateString()} onClick={() => { setSelected(day); setView("Day"); }}>{day.getDate()}</button>
                  <div className={styles.cellEvents}>{eventsOnDay(filtered, day).map(eventButton)}</div>
                </div>)}
              </div>
            </div>
          ) : (
            <div className={styles.timeline}>
              <div className={styles.timeHeaders} style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
                {days.map((day) => <button key={dateKey(day)} onClick={() => { setSelected(day); setView("Day"); }}>
                  {day.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}
                </button>)}
              </div>
              <div ref={scroller} className={styles.timeScroll}>
                <div className={styles.timeGrid} style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
                  {days.map((day) => <div key={dateKey(day)} className={styles.timeColumn}>
                    {Array.from({ length: 24 }, (_, hour) => <button key={hour} className={styles.hour}
                      aria-label={`Add event ${day.toDateString()} at ${hour}:00`} onClick={() => {
                        const draft = newEvent(day);
                        const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
                        const end = new Date(start.getTime() + 3600000);
                        setEditing({ ...draft, start: dateKey(start) + "T" + String(hour).padStart(2, "0") + ":00",
                          end: dateKey(end) + "T" + String(end.getHours()).padStart(2, "0") + ":00" });
                      }}><span>{String(hour).padStart(2, "0")}:00</span></button>)}
                    {eventsOnDay(filtered, day).map((event, index) => {
                      const start = new Date(event.start);
                      const hour = event.allDay || dateKey(start) < dateKey(day) ? 0 : start.getHours() + start.getMinutes() / 60;
                      return <div key={event.id} className={styles.timeEvent} style={{ top: hour * 44 + 2 + index * 2 }}>{eventButton(event)}</div>;
                    })}
                  </div>)}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
      {editing && <EventEditor key={editing.id || "new"} event={editing} onClose={() => { setEditing(null); setError(""); }}
        onSave={(event) => {
          const id = event.id || crypto.randomUUID();
          persist([...events.filter((e) => e.id !== id), { ...event, id }]);
        }} onDelete={() => persist(events.filter((e) => e.id !== editing.id))} />}
      {error && <p role="alert" className={styles.storageError}>{error}</p>}
    </div>
  );
}
