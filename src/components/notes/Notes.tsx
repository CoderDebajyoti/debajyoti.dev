"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import AppWindow from "@/components/desktop/AppWindow";
import styles from "./Notes.module.css";

type Note = { id: string; title: string; body: string; updatedAt: number };
const key = "debajyoti_mac_notes";
const changed = "portfolio-notes-change";
const empty = () => "[]";
function snapshot() {
  try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(changed, callback); };
}
function read(raw: string): Note[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((note): note is Note => note && typeof note.id === "string" &&
      typeof note.title === "string" && typeof note.body === "string" && Number.isFinite(note.updatedAt)) : [];
  } catch { return []; }
}
function write(notes: Note[]) {
  try { localStorage.setItem(key, JSON.stringify(notes)); window.dispatchEvent(new Event(changed)); return true; }
  catch { return false; }
}

export default function Notes() {
  const raw = useSyncExternalStore(subscribe, snapshot, empty);
  const notes = useMemo(() => read(raw).sort((a, b) => b.updatedAt - a.updatedAt), [raw]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const selected = notes.find((note) => note.id === selectedId) ?? null;
  const filtered = notes.filter((note) => `${note.title} ${note.body}`.toLowerCase().includes(query.toLowerCase()));

  function createNote() {
    const note = { id: crypto.randomUUID(), title: "", body: "", updatedAt: Date.now() };
    if (write([note, ...notes])) setSelectedId(note.id);
  }
  function update(patch: Partial<Pick<Note, "title" | "body">>) {
    if (!selected) return;
    write(notes.map((note) => note.id === selected.id ? { ...note, ...patch, updatedAt: Date.now() } : note));
  }
  function remove() {
    if (!selected) return;
    const next = notes.filter((note) => note.id !== selected.id);
    if (write(next)) setSelectedId(next[0]?.id ?? null);
  }

  return <AppWindow id="notes" title="Notes">
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTop}><strong>Notes</strong><button type="button" onClick={createNote} aria-label="New note">＋</button></div>
        <input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes" aria-label="Search notes" />
        <div className={styles.list}>
          {filtered.map((note) => <button type="button" key={note.id} className={selected?.id === note.id ? styles.selected : ""}
            onClick={() => setSelectedId(note.id)}>
            <strong>{note.title.trim() || "New Note"}</strong>
            <span>{note.body.trim().split("\n")[0] || "No additional text"}</span>
            <time>{new Date(note.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time>
          </button>)}
          {!filtered.length && <p className={styles.empty}>{query ? "No matching notes" : "Your notes will appear here"}</p>}
        </div>
      </aside>
      <main className={styles.editor}>
        {selected ? <>
          <div className={styles.editorBar}><span>Saved on this device</span><button type="button" onClick={remove}>Delete note</button></div>
          <input className={styles.title} value={selected.title} onChange={(e) => update({ title: e.target.value })}
            placeholder="Title" aria-label="Note title" />
          <textarea className={styles.body} value={selected.body} onChange={(e) => update({ body: e.target.value })}
            placeholder="Start writing…" aria-label="Note body" />
        </> : <div className={styles.welcome}><span>✎</span><p>Select a note or create one to get started.</p><button type="button" onClick={createNote}>New Note</button></div>}
      </main>
    </div>
  </AppWindow>;
}
