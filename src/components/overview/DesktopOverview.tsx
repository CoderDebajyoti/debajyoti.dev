"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ALL_APPS, useWindowManager } from "@/context/WindowManagerContext";
import { RenderDockIcon } from "@/components/dock/DockIcons";
import FolderIcon from "@/components/desktop/FolderIcon";
import { projectSnapshot, readProjects, subscribeProjects } from "@/components/finder/finderData";
import styles from "./DesktopOverview.module.css";

export type OverviewMode = "launchpad" | "spotlight" | "mission";
const empty = () => "[]";

function WindowPreview({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const host = ref.current;
    const source = Array.from(document.querySelectorAll<HTMLElement>("[data-window-id]"))
      .find((el) => el.dataset.windowId === id);
    if (!host || !source) return;
    const rect = source.getBoundingClientRect();
    const clone = source.cloneNode(true) as HTMLElement;
    clone.removeAttribute("data-window-id");
    clone.inert = true;
    clone.setAttribute("aria-hidden", "true");
    Object.assign(clone.style, {
      position: "absolute", left: "0", top: "0", width: rect.width + "px", height: rect.height + "px",
      translate: "none", scale: "none", animation: "none", transformOrigin: "top left", pointerEvents: "none",
      minHeight: "0", maxHeight: "none", maxWidth: "none",
    });
    const resize = () => {
      const scale = Math.min(host.clientWidth / rect.width, host.clientHeight / rect.height);
      clone.style.transform = `translate(${(host.clientWidth - rect.width * scale) / 2}px, ${(host.clientHeight - rect.height * scale) / 2}px) scale(${scale})`;
    };
    host.appendChild(clone);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    return () => { observer.disconnect(); clone.remove(); };
  }, [id]);
  return <span ref={ref} className={styles.cardPreview} aria-hidden="true" />;
}

export function openDirectory(id: string) {
  window.dispatchEvent(new CustomEvent("portfolio-open-directory", { detail: id }));
}

export default function DesktopOverview({ mode, onClose }: { mode: OverviewMode; onClose: () => void }) {
  const { openApp, allWindows, windows, restoreApp, spaceId, switchSpace } = useWindowManager();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const raw = useSyncExternalStore(subscribeProjects, projectSnapshot, empty);
  const projects = readProjects(raw).filter((p) => !p.trashed);
  const apps = mode === "launchpad" ? ["calendar", "calculator", "settings"] :
    ["finder", "calendar", "calculator", "settings", "projects", "trash"];
  const matchingApps = apps.filter((id) => ALL_APPS[id].name.toLowerCase().includes(query.toLowerCase().trim()));
  const matchingProjects = query.trim() ? projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase().trim())) : [];
  const currentWindows = Object.entries(windows).filter(([, w]) => w.isOpen && !w.isMinimized);

  useEffect(() => {
    if (mode !== "mission") input.current?.focus();
    function key(e: KeyboardEvent) { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [mode, onClose]);

  function launch(id: string) {
    onClose();
    openApp(id);
  }
  function openProject(id: string) {
    const project = projects.find((p) => p.id === id);
    if (!project) return;
    onClose();
    if (project.kind === "folder") { openApp("projects"); openDirectory(id); }
    else window.open(project.url, "_blank", "noopener,noreferrer");
  }
  function appResult(id: string) {
    return <button key={id} className={mode === "launchpad" ? styles.app : styles.result} onClick={() => launch(id)}>
      <RenderDockIcon id={id} size={mode === "launchpad" ? 64 : 32} /><span>{ALL_APPS[id].name}</span>
    </button>;
  }
  return <div className={`${styles.overlay} ${styles[mode]}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    {mode === "mission" ? <>
      <div className={styles.spaces}>
        {[0, 1, 2].map((space) => <button key={space} className={spaceId === space ? styles.selectedSpace : ""} onClick={() => switchSpace(space)}>
          <span className={styles.spacePreview}>{Object.values(allWindows).filter((w) => w.isOpen && !w.isMinimized && (w.spaceId ?? 0) === space).length} windows</span>
          Desktop {space + 1}
        </button>)}
      </div>
      <div className={styles.windowGrid}>
        {currentWindows.length ? currentWindows.map(([id]) => <button key={id} className={styles.windowCard}
          onClick={() => { restoreApp(id); onClose(); }}>
          <WindowPreview id={id} />
          <span>{ALL_APPS[id]?.name ?? id}</span>
        </button>) : <p>No open windows on this desktop</p>}
      </div>
      <button className={styles.close} onClick={onClose}>Done</button>
    </> : <>
      <input ref={input} className={styles.search} placeholder={mode === "launchpad" ? "Search apps" : "Spotlight Search"}
        value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search apps and projects"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            if (matchingApps[0]) launch(matchingApps[0]);
            else if (matchingProjects[0]) openProject(matchingProjects[0].id);
          }
        }} />
      {mode === "launchpad" ? <div className={styles.appGrid}>{matchingApps.map(appResult)}</div> :
        <div className={styles.results}>
          <h3>{query ? "Results" : "Applications"}</h3>
          {matchingApps.map(appResult)}
          {matchingProjects.map((p) => <button key={p.id} className={styles.result} onClick={() => openProject(p.id)}>
            <FolderIcon color="blue" size={32} /><span>{p.name}</span><small>{p.kind === "folder" ? "Folder" : "Project"}</small>
          </button>)}
          {!matchingApps.length && !matchingProjects.length && <p>No results found</p>}
        </div>}
      <button className={styles.close} onClick={onClose}>Close</button>
    </>}
  </div>;
}
