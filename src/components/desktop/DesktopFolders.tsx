"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWindowManager } from "@/context/WindowManagerContext";
import { projectSnapshot, readProjects, subscribeProjects, writeProjects, type Project } from "@/components/finder/finderData";
import { openDirectory } from "@/components/overview/DesktopOverview";
import { clampToBounds, desktopObstacles, findGridPosition, GRID_LEFT, GRID_TOP, resolveNonOverlappingPosition, TILE_PITCH } from "@/utils/collision";
import type { Position } from "@/types/desktop";
import DesktopItem, { ITEM_WIDTH, ITEM_HEIGHT } from "./DesktopItem";

const empty = () => "[]";

export default function DesktopFolders({ createOpen, onCreateClose }: { createOpen: boolean; onCreateClose: () => void }) {
  const { spaceId, openApp } = useWindowManager();
  const raw = useSyncExternalStore(subscribeProjects, projectSnapshot, empty);
  const projects = readProjects(raw);
  const folders = projects.filter((p) => p.kind === "folder" && p.desktop && !p.trashed && (p.desktopSpace ?? 0) === spaceId);
  const [positions, setPositions] = useState<Record<string, Position>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [edit, setEdit] = useState<{ id: string; mode: "rename" | "move" } | null>(null);
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("projects");
  const [error, setError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const entries = readProjects(raw).filter((p) => p.kind === "folder" && p.desktop && !p.trashed && (p.desktopSpace ?? 0) === spaceId);
    function arrange() {
      const surface = document.querySelector<HTMLElement>("[data-desktop-surface]");
      if (!surface) return;
      const obstacles = desktopObstacles(surface, entries.map((p) => p.id));
      const next: Record<string, Position> = {};
      entries.forEach((p, i) => {
        const initial = p.position ?? { x: GRID_LEFT, y: GRID_TOP + i * TILE_PITCH };
        const position = findGridPosition({ ...initial, width: ITEM_WIDTH, height: ITEM_HEIGHT },
          obstacles, surface.clientWidth, surface.clientHeight);
        if (position) {
          next[p.id] = position;
          obstacles.push({ ...position, width: ITEM_WIDTH, height: ITEM_HEIGHT });
        }
      });
      setPositions(next);
    }
    arrange();
    window.addEventListener("resize", arrange);
    return () => window.removeEventListener("resize", arrange);
  }, [raw, spaceId]);
  useEffect(() => {
    if (!menu && !createOpen && !edit) return;
    function outside(event: PointerEvent) {
      if (menu && !menuRef.current?.contains(event.target as Node)) setMenu(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (menu) setMenu(null);
      if (edit || createOpen) { setEdit(null); setName(""); onCreateClose(); setError(""); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu, createOpen, edit, onCreateClose]);
  function save(next: Project[]) {
    if (writeProjects(next)) { setError(""); return true; }
    setError("Browser storage is unavailable."); return false;
  }
  function closeEditor() { onCreateClose(); setEdit(null); setError(""); setName(""); }
  function open(id: string) { openApp("projects"); openDirectory(id); }
  function positionFor(p: Project, i: number): Position {
    return positions[p.id] ?? p.position ?? { x: 20 + Math.floor(i / 5) * 94, y: 44 + (i % 5) * 108 };
  }
  function move(id: string, pos: Position, persist: boolean) {
    const surface = document.querySelector<HTMLElement>("[data-desktop-surface]");
    const bounded = surface ? resolveNonOverlappingPosition(
      { ...pos, width: ITEM_WIDTH, height: ITEM_HEIGHT }, desktopObstacles(surface, id),
      surface.clientWidth, surface.clientHeight, positions[id] ?? folders.find((p) => p.id === id)?.position
    ) : clampToBounds(pos.x, pos.y, ITEM_WIDTH, ITEM_HEIGHT, window.innerWidth, window.innerHeight);
    setPositions((prev) => ({ ...prev, [id]: bounded }));
    if (persist) save(projects.map((p) => p.id === id ? { ...p, position: bounded } : p));
  }
  function startEdit(id: string, mode: "rename" | "move") {
    setName(projects.find((p) => p.id === id)?.name ?? "");
    setDestination("projects"); setEdit({ id, mode }); setMenu(null);
  }
  const editing = projects.find((p) => p.id === edit?.id);
  return <>
    {folders.map((p, i) => <div key={p.id} style={{ display: "contents" }} onClick={(e) => e.stopPropagation()}>
      <DesktopItem id={p.id} name={p.name} color={p.color ?? "blue"} position={positionFor(p, i)}
        isSelected={selected === p.id} onSelect={setSelected} onPositionChange={move}
        onDoubleClick={() => open(p.id)} onContextMenu={(x, y) => { setSelected(p.id); setMenu({ id: p.id, x, y }); }} />
    </div>)}
    {menu && <div ref={menuRef} role="menu" className="fixed z-[200] min-w-40 rounded-xl border border-black/15 bg-white/95 p-1 text-xs text-neutral-800 shadow-xl dark:bg-neutral-800 dark:text-white"
      style={{ left: Math.max(4, Math.min(menu.x, window.innerWidth - 170)), top: Math.max(32, Math.min(menu.y, window.innerHeight - 125)) }}
      onClick={(e) => e.stopPropagation()}>
      {([["Open", () => { open(menu.id); setMenu(null); }], ["Rename", () => startEdit(menu.id, "rename")],
        ["Move to…", () => startEdit(menu.id, "move")], ["Close menu", () => setMenu(null)]] as const).map(([label, action]) =>
        <button key={label} role="menuitem" className="block w-full rounded-md px-3 py-1.5 text-left hover:bg-blue-500 hover:text-white" onClick={action}>{label}</button>)}
    </div>}
    {(createOpen || edit) && <div className="fixed inset-0 z-[250] grid place-items-center bg-black/30" onClick={closeEditor}>
      <form className="w-[min(340px,90vw)] rounded-2xl border border-black/10 bg-white p-5 text-neutral-900 shadow-2xl dark:bg-neutral-800 dark:text-white"
        onClick={(e) => e.stopPropagation()} onSubmit={(e) => {
          e.preventDefault();
          if (createOpen && name.trim()) {
            const id = crypto.randomUUID();
            const surface = document.querySelector<HTMLElement>("[data-desktop-surface]");
            const initial = { x: GRID_LEFT, y: GRID_TOP + folders.length * TILE_PITCH };
            const position = surface ? findGridPosition(
              { ...initial, width: ITEM_WIDTH, height: ITEM_HEIGHT }, desktopObstacles(surface, id),
              surface.clientWidth, surface.clientHeight
            ) : initial;
            if (!position) { setError("No free desktop tile. Move a folder to Projects to free space."); return; }
            if (save([...projects, { id, name: name.trim(), url: "", description: "", kind: "folder",
              trashed: false, desktop: true, desktopSpace: spaceId, position }])) { setName(""); closeEditor(); }
          } else if (edit && editing) {
            if (edit.mode === "rename" && !name.trim()) return;
            const next = edit.mode === "rename" ? { ...editing, name: name.trim() } :
              { ...editing, desktop: false, parentId: destination === "projects" ? undefined : destination };
            if (save(projects.map((p) => p.id === edit.id ? next : p))) closeEditor();
          }
        }}>
        <h2 className="mb-3 font-semibold">{createOpen ? "New Folder" : edit?.mode === "rename" ? "Rename Folder" : "Move Folder"}</h2>
        {edit?.mode === "move" ? <select className="w-full rounded-lg border p-2 dark:bg-neutral-700" value={destination} onChange={(e) => setDestination(e.target.value)}>
          <option value="projects">Projects</option>
          {projects.filter((p) => p.kind === "folder" && p.desktop && !p.trashed && p.id !== edit.id)
            .map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select> : <input autoFocus required placeholder="Folder name" className="w-full rounded-lg border border-neutral-400 p-2 dark:bg-neutral-700"
          value={name} onChange={(e) => setName(e.target.value)} />}
        {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
        <div className="mt-4 flex justify-end gap-3"><button type="button" onClick={closeEditor}>Cancel</button>
          <button type="submit" className="rounded-lg bg-blue-500 px-3 py-1.5 text-white">{edit?.mode === "move" ? "Move" : "Save"}</button></div>
      </form>
    </div>}
  </>;
}
