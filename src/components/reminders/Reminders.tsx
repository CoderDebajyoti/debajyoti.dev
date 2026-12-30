"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import AppWindow from "@/components/desktop/AppWindow";
import styles from "./Reminders.module.css";

type Reminder = { id: string; text: string; done: boolean; due: string };
type Filter = "Today" | "Scheduled" | "Completed" | "All";
const key = "debajyoti_mac_reminders";
const changed = "portfolio-reminders-change";
const empty = () => "[]";
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function snapshot() { try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; } }
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(changed, callback); };
}
function read(raw: string): Reminder[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((item): item is Reminder => item &&
      typeof item.id === "string" && typeof item.text === "string" &&
      typeof item.done === "boolean" && typeof item.due === "string") : [];
  } catch { return []; }
}
function write(items: Reminder[]) {
  try { localStorage.setItem(key, JSON.stringify(items)); window.dispatchEvent(new Event(changed)); return true; }
  catch { return false; }
}

export default function Reminders() {
  const raw = useSyncExternalStore(subscribe, snapshot, empty);
  const items = useMemo(() => read(raw), [raw]);
  const [filter, setFilter] = useState<Filter>("Today");
  const [text, setText] = useState("");
  const [due, setDue] = useState(todayKey);
  const visible = items.filter((item) => filter === "All" || filter === "Completed" ? filter === "All" || item.done :
    filter === "Today" ? !item.done && item.due === todayKey() : !item.done && Boolean(item.due && item.due > todayKey()));
  const completed = items.filter((item) => item.done).length;

  function add(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    if (write([{ id: crypto.randomUUID(), text: text.trim(), due, done: false }, ...items])) setText("");
  }
  function toggle(id: string) {
    write(items.map((item) => item.id === id ? { ...item, done: !item.done } : item));
  }
  function remove(id: string) { write(items.filter((item) => item.id !== id)); }

  return <AppWindow id="reminders" title="Reminders">
    <div className={styles.app}>
      <aside className={styles.sidebar}>
        <h2>My Lists</h2>
        {(["Today", "Scheduled", "Completed", "All"] as const).map((name, index) =>
          <button key={name} className={filter === name ? styles.active : ""} onClick={() => setFilter(name)}>
            <span className={styles.listIcon} data-color={index}>{["◷", "▣", "✓", "☷"][index]}</span>
            {name}<small>{name === "Completed" ? completed : name === "Today" ? items.filter((item) => !item.done && item.due === todayKey()).length : name === "All" ? items.filter((item) => !item.done).length : items.filter((item) => !item.done && item.due > todayKey()).length}</small>
          </button>)}
      </aside>
      <main className={styles.main}>
        <header className={styles.heading}><span>{filter}</span><small>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</small></header>
        <form className={styles.add} onSubmit={add}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a reminder…" aria-label="Reminder text" />
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
          <button type="submit" aria-label="Add reminder">＋</button>
        </form>
        <section className={styles.items} aria-label={`${filter} reminders`}>
          {visible.map((item) => <article key={item.id} className={styles.item}>
            <input type="checkbox" checked={item.done} onChange={() => toggle(item.id)} aria-label={`Mark ${item.text} ${item.done ? "incomplete" : "complete"}`} />
            <div><span className={item.done ? styles.done : ""}>{item.text}</span>
              {item.due && <small>{item.due === todayKey() ? "Today" : new Date(`${item.due}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small>}</div>
            <button type="button" onClick={() => remove(item.id)} aria-label={`Delete ${item.text}`}>×</button>
          </article>)}
          {!visible.length && <p className={styles.empty}>{filter === "Today" ? "Nothing planned for today." : "No reminders here yet."}</p>}
        </section>
      </main>
    </div>
  </AppWindow>;
}
