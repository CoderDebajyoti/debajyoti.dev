"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { availableTile, type TileItem } from "@/utils/collision";
import type { Position } from "@/types/desktop";

type Item = TileItem;
type Entry = Item & { owner: string };
type Layouts = Record<number, Record<string, Entry>>;

type GridContextValue = {
  layouts: Layouts;
  sync: (owner: string, space: number, items: Item[]) => void;
  clear: (owner: string, space: number) => void;
  move: (space: number, id: string, target: Position) => Position | null;
};
const GridContext = createContext<GridContextValue | null>(null);

export function DesktopGridProvider({ children }: { children: ReactNode }) {
  const [layouts, setLayouts] = useState<Layouts>({});
  const current = useRef<Layouts>({});
  const publish = useCallback((next: Layouts) => { current.current = next; setLayouts(next); }, []);
  const allocate = useCallback((item: Item, entries: Record<string, Entry>) =>
    availableTile(item.position, item.span, Object.values(entries), window.innerWidth, window.innerHeight), []);

  const sync = useCallback((owner: string, space: number, items: Item[]) => {
    const entries = { ...current.current[space] };
    const ids = new Set(items.map((item) => item.id));
    let changed = false;
    for (const entry of Object.values(entries)) {
      if (entry.owner === owner && !ids.has(entry.id)) { delete entries[entry.id]; changed = true; }
    }
    for (const item of items) {
      if (entries[item.id]) continue;
      const position = allocate(item, entries);
      entries[item.id] = { ...item, position, owner };
      changed = true;
    }
    if (changed) publish({ ...current.current, [space]: entries });
  }, [allocate, publish]);

  const clear = useCallback((owner: string, space: number) => {
    const entries = { ...current.current[space] };
    let changed = false;
    for (const entry of Object.values(entries)) {
      if (entry.owner === owner) { delete entries[entry.id]; changed = true; }
    }
    if (changed) publish({ ...current.current, [space]: entries });
  }, [publish]);

  const move = useCallback((space: number, id: string, target: Position) => {
    const entries = { ...current.current[space] };
    const item = entries[id];
    if (!item) return null;
    delete entries[id];
    const position = allocate({ ...item, position: target }, entries);
    if (position.x !== item.position.x || position.y !== item.position.y) {
      entries[id] = { ...item, position };
      publish({ ...current.current, [space]: entries });
    }
    return position;
  }, [allocate, publish]);

  useEffect(() => {
    function resize() {
      const next: Layouts = {};
      for (const [space, entries] of Object.entries(current.current)) {
        const placed: Record<string, Entry> = {};
        for (const item of Object.values(entries)) placed[item.id] = { ...item, position: allocate(item, placed) };
        next[Number(space)] = placed;
      }
      publish(next);
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [allocate, publish]);

  return <GridContext.Provider value={{ layouts, sync, clear, move }}>{children}</GridContext.Provider>;
}

export function useDesktopGrid() {
  const grid = useContext(GridContext);
  if (!grid) throw new Error("Desktop grid provider is missing.");
  return grid;
}
