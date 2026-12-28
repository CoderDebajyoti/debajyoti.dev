"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ALL_APPS, useWindowManager } from "@/context/WindowManagerContext";
import { RenderDockIcon } from "@/components/dock/DockIcons";
import { desktopObstacles, findGridPosition, GRID_LEFT, GRID_TOP, TILE_SIZE } from "@/utils/collision";
import type { Position } from "@/types/desktop";
import DesktopItem from "./DesktopItem";

type Shortcut = { id: string; app: string; space: number; position: Position };
const key = "debajyoti_desktop_app_shortcuts";
const changed = "portfolio-desktop-shortcuts-change";
export const addDesktopAppEvent = "portfolio-add-desktop-app";
const empty = () => "[]";
function snapshot() {
  try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(changed, callback); };
}
function parse(raw: string): Shortcut[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((s): s is Shortcut => s && typeof s.id === "string" &&
      typeof s.app === "string" && !!ALL_APPS[s.app] && Number.isInteger(s.space) &&
      Number.isFinite(s.position?.x) && Number.isFinite(s.position?.y)) : [];
  } catch { return []; }
}
function save(items: Shortcut[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event(changed));
  } catch { /* Browser storage may be unavailable. */ }
}

export default function DesktopAppShortcuts() {
  const { spaceId, openApp } = useWindowManager();
  const raw = useSyncExternalStore(subscribe, snapshot, empty);
  const [positions, setPositions] = useState<Record<string, Position>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);

  useEffect(() => {
    function arrange() {
      const surface = document.querySelector<HTMLElement>("[data-desktop-surface]");
      if (!surface) return;
      const entries = parse(raw).filter((s) => s.space === spaceId);
      const obstacles = desktopObstacles(surface, entries.map((s) => s.id));
      const next: Record<string, Position> = {};
      for (const entry of entries) {
        const pos = findGridPosition({ ...entry.position, width: TILE_SIZE, height: TILE_SIZE }, obstacles,
          surface.clientWidth, surface.clientHeight);
        if (pos) { next[entry.id] = pos; obstacles.push({ ...pos, width: TILE_SIZE, height: TILE_SIZE }); }
      }
      setPositions(next);
    }
    arrange();
    window.addEventListener("resize", arrange);
    return () => window.removeEventListener("resize", arrange);
  }, [raw, spaceId]);

  useEffect(() => {
    function add(event: Event) {
      const app = (event as CustomEvent<string>).detail;
      const items = parse(snapshot());
      const surface = document.querySelector<HTMLElement>("[data-desktop-surface]");
      if (!surface || !ALL_APPS[app] || items.some((s) => s.space === spaceId && s.app === app)) return;
      const id = `shortcut-${spaceId}-${app}`;
      const position = findGridPosition({ x: GRID_LEFT, y: GRID_TOP, width: TILE_SIZE, height: TILE_SIZE },
        desktopObstacles(surface, id), surface.clientWidth, surface.clientHeight);
      if (position) save([...items, { id, app, space: spaceId, position }]);
    }
    window.addEventListener(addDesktopAppEvent, add);
    return () => window.removeEventListener(addDesktopAppEvent, add);
  }, [spaceId]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, [menu]);

  function move(id: string, position: Position, persist: boolean) {
    const surface = document.querySelector<HTMLElement>("[data-desktop-surface]");
    if (!surface) return;
    const next = findGridPosition({ ...position, width: TILE_SIZE, height: TILE_SIZE }, desktopObstacles(surface, id),
      surface.clientWidth, surface.clientHeight) ?? positions[id];
    if (!next) return;
    setPositions((prev) => ({ ...prev, [id]: next }));
    if (persist) save(parse(snapshot()).map((s) => s.id === id ? { ...s, position: next } : s));
  }

  return <>
    {parse(raw).filter((s) => s.space === spaceId && positions[s.id]).map((s) =>
      <div key={s.id} style={{ display: "contents" }} onClick={(e) => e.stopPropagation()}>
        <DesktopItem id={s.id} name={ALL_APPS[s.app].name} kind="app" color="blue"
          icon={<RenderDockIcon id={s.app} size={54} />} position={positions[s.id]}
          isSelected={selected === s.id} onSelect={setSelected} onPositionChange={move}
          onDoubleClick={() => openApp(s.app)} onContextMenu={(x, y) => setMenu({ id: s.id, x, y })} />
      </div>)}
    {menu && <div role="menu" className="fixed z-[200] rounded-xl border border-black/15 bg-white p-1 text-xs text-neutral-800 shadow-xl dark:bg-neutral-800 dark:text-white"
      style={{ left: Math.max(4, Math.min(menu.x, window.innerWidth - 170)), top: Math.max(36, Math.min(menu.y, window.innerHeight - 90)) }}
      onClick={(e) => e.stopPropagation()}>
      <button role="menuitem" className="block w-full rounded px-3 py-2 text-left hover:bg-blue-500 hover:text-white"
        onClick={() => { const item = parse(snapshot()).find((s) => s.id === menu.id); if (item) openApp(item.app); setMenu(null); }}>Open</button>
      <button role="menuitem" className="block w-full rounded px-3 py-2 text-left hover:bg-blue-500 hover:text-white"
        onClick={() => { save(parse(snapshot()).filter((s) => s.id !== menu.id)); setMenu(null); }}>Remove shortcut</button>
    </div>}
  </>;
}
