"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useWindowManager } from "@/context/WindowManagerContext";
import frame from "@/components/finder/Finder.module.css";

export default function AppWindow({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const { windows, activeAppId, closeApp, minimizeApp, toggleMaximizeApp, restoreApp } = useWindowManager();
  const win = windows[id];
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  if (!win?.isOpen || win.isMinimized) return null;

  return <section ref={panel} data-window-id={id} role="region" aria-label={title}
    className={`mac-desktop-window ${frame.window} ${win.isMaximized ? frame.maximized : ""}`}
    style={{ zIndex: win.zIndex, translate: win.isMaximized ? undefined : `${offset.x}px ${offset.y}px` }}
    onPointerDown={() => { if (activeAppId !== id) restoreApp(id); }}>
    <header className={frame.titlebar} onDoubleClick={() => toggleMaximizeApp(id)}
      onPointerDown={(e: PointerEvent<HTMLElement>) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest("button") || win.isMaximized) return;
        drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e: PointerEvent<HTMLElement>) => {
        if (!drag.current || !panel.current) return;
        const rect = panel.current.getBoundingClientRect();
        const x = drag.current.ox + e.clientX - drag.current.x;
        const y = drag.current.oy + e.clientY - drag.current.y;
        if (rect.left + x - offset.x < 0 || rect.right + x - offset.x > window.innerWidth ||
            rect.top + y - offset.y < 28 || rect.top + y - offset.y > window.innerHeight - 45) return;
        setOffset({ x, y });
      }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      <div className={frame.lights}>
        <button aria-label={`Close ${title}`} onClick={() => closeApp(id)} />
        <button aria-label={`Minimize ${title}`} onClick={() => minimizeApp(id)} />
        <button aria-label={`Zoom ${title}`} onClick={() => toggleMaximizeApp(id)} />
      </div>
      {title}
    </header>
    {children}
  </section>;
}
