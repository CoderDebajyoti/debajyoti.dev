"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useWindowManager, ALL_APPS } from "@/context/WindowManagerContext";
import { RenderDockIcon } from "@/components/dock/DockIcons";
import FolderIcon from "@/components/desktop/FolderIcon";
import { projectSnapshot, readProjects, subscribeProjects, writeProjects, type Project } from "./finderData";
import styles from "./Finder.module.css";

type BasePlace = "Recents" | "Applications" | "Desktop" | "Projects" | "Portfolio" | "Trash";
type Place = BasePlace | `directory:${string}`;
type Item = { id: string; name: string; kind: "folder" | "directory" | "app" | "project"; target: string; detail: string };
const places: BasePlace[] = ["Recents", "Applications", "Desktop", "Projects", "Portfolio", "Trash"];
const empty = () => "[]";
const appIds = ["calendar", "calculator", "settings"];

function SideGlyph({ place }: { place: BasePlace }) {
  const paths: Record<BasePlace, string> = {
    Recents: "M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    Applications: "M5 19 14 4M10 4l9 15M3 15h18",
    Desktop: "M3 5h18v12H3zM8 21h8M12 17v4",
    Projects: "M3 7h7l2 2h9v10H3z",
    Portfolio: "M4 5h16v14H4zM8 9h8M8 13h5",
    Trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7M14 10v7",
  };
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d={paths[place]} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function ItemIcon({ item, size = 48 }: { item: Item; size?: number }) {
  if (item.kind === "app") return <RenderDockIcon id={item.target} size={size} />;
  if (item.kind === "folder" || item.kind === "directory") return <FolderIcon color="blue" size={size} />;
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <path d="M10 4h19l10 10v29H10z" fill="#eaf2ff" stroke="#9eb8e3" />
    <path d="M29 4v10h10" fill="#b9cff2" />
    <path d="M16 23h16M16 28h16M16 33h11" stroke="#4d83c9" strokeWidth="2" strokeLinecap="round" />
  </svg>;
}

function ProjectEditor({ project, onSave, onClose }: { project: Project | null; onSave: (p: Project) => void; onClose: () => void }) {
  const [name, setName] = useState(project?.name ?? "");
  const [url, setUrl] = useState(project?.url ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [error, setError] = useState("");
  return <div className={styles.overlay} onClick={onClose}>
    <form className={styles.editor} onClick={(e) => e.stopPropagation()} onSubmit={(e) => {
      e.preventDefault();
      try {
        const parsed = new URL(url);
        if (!["http:", "https:"].includes(parsed.protocol) || !name.trim()) throw new Error();
        onSave({ ...project, id: project?.id ?? crypto.randomUUID(), name: name.trim(), url: parsed.href, description, trashed: project?.trashed ?? false });
      } catch { setError("Enter a name and a valid http or https URL."); }
    }}>
      <h2>{project ? "Edit project" : "New project shortcut"}</h2>
      <label>Name<input autoFocus required value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>URL<input required type="url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
      <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <div className={styles.actions}><button type="button" onClick={onClose}>Cancel</button><button type="submit">Save</button></div>
    </form>
  </div>;
}

export default function Finder({ id }: { id: "finder" | "projects" | "trash" }) {
  const { windows, activeAppId, spaceId, closeApp, minimizeApp, toggleMaximizeApp, restoreApp, openApp } = useWindowManager();
  const win = windows[id];
  const initial: Place = id === "projects" ? "Projects" : id === "trash" ? "Trash" : "Portfolio";
  const [history, setHistory] = useState<Place[]>([initial]);
  const [index, setIndex] = useState(0);
  const place = history[index];
  const [view, setView] = useState<"icons" | "list">("icons");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [editor, setEditor] = useState<{ project: Project | null } | null>(null);
  const [folderEditor, setFolderEditor] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [info, setInfo] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; rect: DOMRect } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (id !== "projects") return;
    function navigateDirectory(event: Event) {
      const folderId = (event as CustomEvent<string>).detail;
      setHistory(["Projects", `directory:${folderId}`]);
      setIndex(1); setSearch(""); setSelected(null); setInfo(false);
    }
    window.addEventListener("portfolio-open-directory", navigateDirectory);
    return () => window.removeEventListener("portfolio-open-directory", navigateDirectory);
  }, [id]);
  const raw = useSyncExternalStore(subscribeProjects, projectSnapshot, empty);
  const projects = useMemo(() => readProjects(raw), [raw]);
  const trashDirectory = place.startsWith("directory:") && Boolean(projects.find((p) => p.id === place.slice(10))?.trashed);
  const items = useMemo(() => {
    const folders: Item[] = (["Desktop", "Projects"] as Place[]).map((p) => ({ id: "folder-" + p, name: p, kind: "folder", target: p, detail: "Folder" }));
    const apps: Item[] = appIds.map((app) => ({ id: "app-" + app, name: ALL_APPS[app].name, kind: "app", target: app, detail: "Application" }));
    const files: Item[] = projects.map((p) => ({
      id: p.id, name: p.name, kind: p.kind === "folder" ? "directory" : "project",
      target: p.kind === "folder" ? `directory:${p.id}` : p.url,
      detail: p.kind === "folder" ? "Folder" : "Web shortcut",
    }));
    const all = [...folders, ...apps, ...files];
    if (search.trim()) return all.filter((item) => !projects.find((p) => p.id === item.id && p.trashed) &&
      item.name.toLowerCase().includes(search.trim().toLowerCase()));
    if (place === "Applications") return apps;
    if (place === "Desktop") return [
      ...folders.filter((f) => f.name === "Projects" && spaceId === 0),
      ...files.filter((f) => projects.some((p) => p.id === f.id && p.desktop && !p.trashed && (p.desktopSpace ?? 0) === spaceId)),
    ];
    if (place === "Portfolio") return folders;
    if (place === "Projects" || place.startsWith("directory:")) {
      const parentId = place.startsWith("directory:") ? place.slice(10) : undefined;
      return files.filter((f) => {
        const record = projects.find((p) => p.id === f.id);
        return Boolean(record?.trashed) === trashDirectory && !record?.desktop && record?.parentId === parentId;
      });
    }
    if (place === "Trash") return files.filter((f) => {
      const record = projects.find((p) => p.id === f.id);
      return record?.trashed && !projects.find((p) => p.id === record.parentId)?.trashed;
    });
    return recent.map((r) => all.find((item) => item.id === r)).filter((item): item is Item =>
      Boolean(item && !projects.find((p) => p.id === item.id)?.trashed));
  }, [place, projects, recent, search, trashDirectory, spaceId]);
  const current = items.find((item) => item.id === selected);
  const project = projects.find((p) => p.id === current?.id);

  function navigate(next: Place) {
    if (next !== place) { setHistory([...history.slice(0, index + 1), next]); setIndex(index + 1); }
    setSearch(""); setSelected(null); setInfo(false); setError("");
  }
  function moveHistory(delta: number) {
    const next = index + delta;
    if (next < 0 || next >= history.length) return;
    setIndex(next); setSearch(""); setSelected(null); setInfo(false);
  }
  function openItem(item: Item) {
    if (item.kind === "folder" || item.kind === "directory") navigate(item.target as Place);
    else if (item.kind === "app") openApp(item.target);
    else if (!projects.find((p) => p.id === item.id)?.trashed) window.open(item.target, "_blank", "noopener,noreferrer");
    else return;
    setRecent((prev) => [item.id, ...prev.filter((r) => r !== item.id)].slice(0, 20));
  }
  function save(next: Project[]) {
    if (!writeProjects(next)) { setError("Browser storage is unavailable."); return false; }
    setError(""); return true;
  }
  function setTrashed(trashed: boolean) {
    if (!project) return;
    const ids = descendants(project.id);
    const parentIsTrashed = projects.some((p) => p.id === project.parentId && p.trashed);
    if (save(projects.map((p) => ids.has(p.id)
      ? { ...p, trashed, ...(p.id === project.id && !trashed && parentIsTrashed ? { parentId: undefined } : {}) }
      : p))) {
      setSelected(null); setInfo(false);
    }
  }
  function descendants(id: string) {
    const ids = new Set([id]);
    let size = 0;
    while (size !== ids.size) {
      size = ids.size;
      projects.forEach((p) => { if (p.parentId && ids.has(p.parentId)) ids.add(p.id); });
    }
    return ids;
  }
  function editFolder(folder?: Project) {
    setEditingFolderId(folder?.id ?? null);
    setFolderName(folder?.name ?? "");
    setFolderEditor(true);
  }

  useEffect(() => {
    if (!win?.isOpen || win.isMinimized || activeAppId !== id) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setEditor(null); setFolderEditor(false); setInfo(false); setConfirmDelete(false); return; }
      if (editor || folderEditor || confirmDelete || (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName))) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") { e.preventDefault(); searchRef.current?.focus(); }
      if ((e.metaKey || e.ctrlKey) && e.key === "[") { e.preventDefault(); moveHistory(-1); }
      if ((e.metaKey || e.ctrlKey) && e.key === "]") { e.preventDefault(); moveHistory(1); }
      if (e.key === "Enter" && current) { e.preventDefault(); openItem(current); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  if (!win?.isOpen || win.isMinimized) return null;
  return <div ref={panel} data-window-id={id} role="region" aria-label="Finder" className={`mac-desktop-window ${styles.window} ${win.isMaximized ? styles.maximized : ""}`}
    style={{ zIndex: win.zIndex, translate: win.isMaximized ? undefined : `${offset.x}px ${offset.y}px` }}
    onPointerDown={() => { if (activeAppId !== id) restoreApp(id); }}>
    <div className={styles.titlebar} onPointerDown={(e) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest("button") || win.isMaximized || !panel.current) return;
      drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y, rect: panel.current.getBoundingClientRect() };
      e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerMove={(e) => {
      const d = drag.current;
      if (d) setOffset({ x: d.ox + Math.max(-d.rect.left + 4, Math.min(window.innerWidth - d.rect.right - 4, e.clientX - d.x)),
        y: d.oy + Math.max(32 - d.rect.top, Math.min(window.innerHeight - d.rect.top - 40, e.clientY - d.y)) });
    }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      onDoubleClick={() => toggleMaximizeApp(id)}>
      <div className={styles.lights}>
        <button aria-label="Close Finder" onClick={() => closeApp(id)} />
        <button aria-label="Minimize Finder" onClick={() => minimizeApp(id)} />
        <button aria-label="Zoom Finder" onClick={() => toggleMaximizeApp(id)} />
      </div>
      <span>Finder</span>
    </div>
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <h3>Favorites</h3>
        {places.slice(0, 4).map((p) => <button key={p} className={place === p && !search ? styles.active : ""} onClick={() => navigate(p)}>
          <span className={styles.sideIcon}><SideGlyph place={p} /></span>{p}</button>)}
        <h3>Locations</h3>
        {places.slice(4).map((p) => <button key={p} className={place === p && !search ? styles.active : ""} onClick={() => navigate(p)}>
          <span className={styles.sideIcon}><SideGlyph place={p} /></span>{p}</button>)}
      </aside>
      <div className={styles.main}>
        <div className={styles.toolbar}>
          <div className={styles.group}>
            <button disabled={index === 0} aria-label="Back" onClick={() => moveHistory(-1)}>‹</button>
            <button disabled={index === history.length - 1} aria-label="Forward" onClick={() => moveHistory(1)}>›</button>
          </div>
          <strong>{search ? "Search" : place.startsWith("directory:") ? projects.find((p) => p.id === place.slice(10))?.name ?? "Folder" : place}</strong>
          <div className={styles.group}>
            <button aria-label="Icon view" aria-pressed={view === "icons"} onClick={() => setView("icons")}>▦</button>
            <button aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")}>☰</button>
          </div>
          <input ref={searchRef} type="search" placeholder="Search" aria-label="Search portfolio" value={search}
            onChange={(e) => { setSearch(e.target.value); setSelected(null); }} />
        </div>
        <div className={styles.commandBar}>
          {(place === "Projects" || place.startsWith("directory:")) && !search && !trashDirectory && <>
            <button onClick={() => editFolder()}>＋ New folder</button>
            <button onClick={() => setEditor({ project: null })}>＋ Add project</button>
          </>}
          {current && <><button onClick={() => setInfo(!info)}>Get Info</button>
            {project && (project.trashed ? <>
              <button onClick={() => setTrashed(false)}>Restore</button>
              <button onClick={() => setConfirmDelete(true)}>Delete permanently</button>
            </> : <>
              <button onClick={() => project.kind === "folder" ? editFolder(project) : setEditor({ project })}>Edit</button>
              <button onClick={() => setTrashed(true)}>Move to Trash</button>
            </>)}</>}
          <select aria-label="Navigate to location" value={place} onChange={(e) => navigate(e.target.value as Place)}>
            {place.startsWith("directory:") && <option value={place}>{projects.find((p) => p.id === place.slice(10))?.name ?? "Folder"}</option>}
            {places.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className={styles.content} onClick={() => { setSelected(null); setInfo(false); }}>
          {items.length === 0 ? <div className={styles.empty}>{search ? "No matching items" : place === "Trash" ? "Trash is empty" :
            place === "Projects" || place.startsWith("directory:") ? "This folder is empty." : "No items"}</div> :
            <div className={view === "icons" ? styles.iconGrid : styles.list}>
              {view === "list" && <div className={styles.listHeader}><span>Name</span><span>Kind</span></div>}
              {items.map((item) => <button key={item.id} className={`${styles.item} ${selected === item.id ? styles.selected : ""}`}
                onClick={(e) => { e.stopPropagation(); setSelected(item.id); }}
                onDoubleClick={(e) => { e.stopPropagation(); openItem(item); }}>
                <ItemIcon item={item} size={view === "icons" ? 54 : 22} />
                <span>{item.name}</span>{view === "list" && <small>{item.detail}</small>}
              </button>)}
            </div>}
        </div>
        {info && current && <div className={styles.info}><strong>{current.name}</strong><span>{current.detail}</span>
          {project && <><span>{project.url}</span><span>{project.description}</span></>}</div>}
        <div className={styles.status}>{search ? "Search results" : place.startsWith("directory:") ? projects.find((p) => p.id === place.slice(10))?.name : place} · {items.length} {items.length === 1 ? "item" : "items"}</div>
      </div>
    </div>
    {editor && <ProjectEditor project={editor.project} onClose={() => setEditor(null)} onSave={(p) => {
      const record = editor.project ? p : { ...p, parentId: place.startsWith("directory:") ? place.slice(10) : undefined };
      if (save([...projects.filter((x) => x.id !== p.id), record])) { setEditor(null); setSelected(p.id); }
    }} />}
    {folderEditor && <div className={styles.overlay} onClick={() => setFolderEditor(false)}>
      <form className={styles.editor} onClick={(e) => e.stopPropagation()} onSubmit={(e) => {
        e.preventDefault();
        const name = folderName.trim();
        if (!name) return;
        const id = editingFolderId ?? crypto.randomUUID();
        const record: Project = editingFolderId
          ? { ...projects.find((p) => p.id === id)!, name }
          : { id, name, url: "", description: "", trashed: false, kind: "folder",
              parentId: place.startsWith("directory:") ? place.slice(10) : undefined };
        if (save([...projects.filter((p) => p.id !== id), record])) {
          setFolderEditor(false); setSelected(id);
        }
      }}>
        <h2>{editingFolderId ? "Rename folder" : "New folder"}</h2>
        <label>Folder name<input autoFocus required value={folderName} onChange={(e) => setFolderName(e.target.value)} /></label>
        <div className={styles.actions}><button type="button" onClick={() => setFolderEditor(false)}>Cancel</button><button type="submit">Save</button></div>
      </form>
    </div>}
    {confirmDelete && <div className={styles.overlay}><div className={styles.editor}>
      <h2>Delete this item permanently?</h2><p>This cannot be undone.</p>
      <div className={styles.actions}><button onClick={() => setConfirmDelete(false)}>Cancel</button>
        <button onClick={() => { if (project) { const ids = descendants(project.id); if (save(projects.filter((p) => !ids.has(p.id)))) { setConfirmDelete(false); setSelected(null); } } }}>Delete</button></div>
    </div></div>}
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </div>;
}
