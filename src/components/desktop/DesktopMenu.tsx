"use client";

import { useEffect, useRef } from "react";
import type { Position } from "@/types/desktop";

export default function DesktopMenu({ position, onClose, onOpen, onReset, onNewFolder }: {
  position: Position; onClose: () => void; onOpen: (id: string) => void; onReset: () => void; onNewFolder: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onClose(); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    ref.current?.querySelector("button")?.focus();
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [onClose]);
  return <div ref={ref} role="menu" aria-label="Desktop menu"
    className="fixed z-[150] w-52 rounded-xl border border-black/10 bg-white/95 p-1.5 text-xs text-neutral-800 shadow-xl backdrop-blur-xl dark:border-white/15 dark:bg-[#25252b]/95 dark:text-neutral-100"
    style={{ left: Math.max(4, Math.min(position.x, window.innerWidth - 212)), top: Math.max(32, Math.min(position.y, window.innerHeight - 174)) }}
    onClick={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
    {([["Open Finder", "finder"], ["Open Calendar", "calendar"], ["Open Calculator", "calculator"], ["System Settings", "settings"]] as const).map(([label, id]) =>
      <button key={id} role="menuitem" className="block w-full rounded-md px-3 py-1.5 text-left hover:bg-blue-500 hover:text-white focus-visible:bg-blue-500 focus-visible:text-white" onClick={() => onOpen(id)}>{label}</button>)}
    <div className="my-1 border-t border-black/10 dark:border-white/15" />
    <button role="menuitem" onClick={onNewFolder} className="block w-full rounded-md px-3 py-1.5 text-left hover:bg-blue-500 hover:text-white">New Folder</button>
    <button role="menuitem" onClick={onReset} className="block w-full rounded-md px-3 py-1.5 text-left hover:bg-blue-500 hover:text-white">Reset folder position</button>
  </div>;
}
