"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type PointerEvent } from "react";
import { useWindowManager } from "@/context/WindowManagerContext";
import { usePreferences } from "@/context/Preferences";
import { eventsOnDay, getEventsSnapshot, parseEvents, subscribeEvents } from "@/components/calendar/calendarData";
import { desktopObstacles, GRID_LEFT, GRID_TOP, setGridDragging, TILE_PITCH, tileExtent, resolveNonOverlappingPosition } from "@/utils/collision";
import type { Position, Rect } from "@/types/desktop";
import styles from "./DesktopWidgets.module.css";

const emptyEvents = () => "[]";
const storageKey = "debajyoti_desktop_widget_positions";
const widgetIds = ["github", "clock", "calendar"] as const;
type WidgetId = typeof widgetIds[number];
type Positions = Partial<Record<WidgetId, Position>>;

function ClockFace({ now }: { now: Date }) {
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  return (
    <svg className={styles.clockFace} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#f5f5f7" />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} x1="50" y1="7" x2="50" y2={i % 5 === 0 ? 14 : 10}
          stroke={i % 5 === 0 ? "#34343b" : "#a4a4ad"} strokeWidth={i % 5 === 0 ? 2 : 1}
          transform={`rotate(${i * 6} 50 50)`} />
      ))}
      <line x1="50" y1="53" x2="50" y2="27" stroke="#25252b" strokeWidth="5" strokeLinecap="round" transform={`rotate(${hours * 30} 50 50)`} />
      <line x1="50" y1="54" x2="50" y2="17" stroke="#25252b" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${minutes * 6} 50 50)`} />
      <line x1="50" y1="60" x2="50" y2="13" stroke="#f39b30" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${seconds * 6} 50 50)`} />
      <circle cx="50" cy="50" r="3" fill="#f39b30" />
    </svg>
  );
}

function GitHubMark() {
  return <svg viewBox="0 0 24 24" width="38" height="38" fill="currentColor" aria-hidden="true">
    <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54v-2.12c-3.1.67-3.76-1.31-3.76-1.31-.5-1.28-1.23-1.62-1.23-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.93.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.21 1.15-2.99-.11-.28-.5-1.42.11-2.95 0 0 .94-.3 3.06 1.14a10.7 10.7 0 0 1 5.58 0c2.12-1.44 3.06-1.14 3.06-1.14.61 1.53.22 2.67.11 2.95.71.78 1.15 1.77 1.15 2.99 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.03.75 2.08v3.11c0 .3.2.65.76.54A11.1 11.1 0 0 0 12 .9Z" />
  </svg>;
}

export default function DesktopWidgets() {
  const [now, setNow] = useState<Date | null>(null);
  const [positions, setPositions] = useState<Positions>({});
  const positionsRef = useRef<Positions>({});
  const host = useRef<HTMLElement>(null);
  const drag = useRef<{ id: WidgetId; pointerX: number; pointerY: number; start: Position; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const { preferences } = usePreferences();
  const { openApp } = useWindowManager();
  const raw = useSyncExternalStore(subscribeEvents, getEventsSnapshot, emptyEvents);
  const events = useMemo(() => parseEvents(raw), [raw]);

  function updatePositions(next: Positions, persist = false) {
    positionsRef.current = next;
    setPositions(next);
    if (persist) {
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Storage may be unavailable. */ }
    }
  }

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    function arrange(saved: Positions) {
      const root = host.current;
      const surface = root?.closest<HTMLElement>("[data-desktop-surface]");
      if (!root || !surface) return;
      const obstacles: Rect[] = desktopObstacles(root, widgetIds.map((id) => `widget-${id}`));
      const next: Positions = {};
      const size = tileExtent(2);
      const columns = Math.floor((surface.clientWidth - GRID_LEFT * 2 + 12) / TILE_PITCH);
      const widgetsPerRow = Math.max(1, Math.floor(columns / 2));
      widgetIds.forEach((id, index) => {
        const defaultPos = { x: GRID_LEFT + (index % widgetsPerRow) * TILE_PITCH * 2,
          y: GRID_TOP + Math.floor(index / widgetsPerRow) * TILE_PITCH * 2 };
        const candidate = saved[id];
        const pos = candidate && Number.isFinite(candidate.x) && Number.isFinite(candidate.y) ? candidate : defaultPos;
        const resolved = resolveNonOverlappingPosition({ ...pos, width: size, height: size }, obstacles,
          surface.clientWidth, surface.clientHeight);
        next[id] = resolved;
        obstacles.push({ ...resolved, width: size, height: size });
      });
      updatePositions(next);
    }
    let saved: Positions = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}") ?? {}; } catch { /* Use defaults. */ }
    let frame = window.requestAnimationFrame(() => arrange(saved));
    const resize = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => arrange(positionsRef.current));
    };
    window.addEventListener("resize", resize);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("resize", resize); };
  }, []);

  function move(id: WidgetId, pos: Position, persist: boolean) {
    const root = host.current;
    const surface = root?.closest<HTMLElement>("[data-desktop-surface]");
    const item = root?.querySelector<HTMLElement>(`[data-widget-id="${id}"]`);
    if (!surface || !item) return;
    const resolved = resolveNonOverlappingPosition(
      { ...pos, width: item.offsetWidth, height: item.offsetHeight },
      desktopObstacles(root!, `widget-${id}`), surface.clientWidth, surface.clientHeight, positionsRef.current[id]
    );
    updatePositions({ ...positionsRef.current, [id]: resolved }, persist);
  }

  function pointerDown(e: PointerEvent<HTMLDivElement>, id: WidgetId) {
    const start = positionsRef.current[id];
    if (e.button !== 0 || !start) return;
    suppressClick.current = false;
    drag.current = { id, pointerX: e.clientX, pointerY: e.clientY, start, moved: false };
    e.stopPropagation();
  }

  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    const dx = e.clientX - current.pointerX;
    const dy = e.clientY - current.pointerY;
    if (!current.moved && Math.hypot(dx, dy) < 5) return;
    if (!current.moved) {
      current.moved = true;
      suppressClick.current = true;
      setGridDragging(e.currentTarget, true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    move(current.id, { x: current.start.x + dx, y: current.start.y + dy }, false);
  }

  function pointerEnd(e: PointerEvent<HTMLDivElement>) {
    setGridDragging(e.currentTarget, false);
    if (drag.current?.moved) updatePositions(positionsRef.current, true);
    drag.current = null;
  }

  function card(id: WidgetId, title: string, content: ReactNode) {
    const pos = positions[id];
    return <div key={id} data-widget-id={id} data-desktop-item={pos ? `widget-${id}` : undefined}
      className={`${styles.widget} ${styles[id]}`} role="group" aria-label={`${title} widget. Use arrow keys to move.`}
      tabIndex={0} style={pos ? { left: pos.x, top: pos.y } : { visibility: "hidden" }}
      onPointerDown={(e) => pointerDown(e, id)} onPointerMove={pointerMove}
      onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
      onClickCapture={(e) => { if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; } }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || !positionsRef.current[id]) return;
        const directions: Record<string, Position> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
        const direction = directions[e.key];
        if (!direction) return;
        e.preventDefault();
        const pos = positionsRef.current[id]!;
        const step = e.shiftKey ? TILE_PITCH * 2 : TILE_PITCH;
        move(id, { x: pos.x + direction.x * step, y: pos.y + direction.y * step }, true);
      }}>
      <span className={styles.grip} title="Drag to move" aria-hidden="true">⠿</span>
      {content}
    </div>;
  }

  const first = now ? new Date(now.getFullYear(), now.getMonth(), 1) : null;
  const days = now ? new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() : 0;
  const todayEvents = now ? eventsOnDay(events, now) : [];
  const time = now?.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: !preferences.hour24 });
  return <aside ref={host} className={styles.widgets} aria-label="Desktop widgets" onClick={(e) => e.stopPropagation()}>
    {card("github", "GitHub", <a className={styles.githubLink} href="https://github.com/CoderDebajyoti" target="_blank" rel="noopener noreferrer" draggable={false}>
      <span className={styles.githubHeader}><GitHubMark /><span>GitHub</span></span>
      <span className={styles.githubName}>CoderDebajyoti</span>
      <span className={styles.githubFooter}>View profile <span aria-hidden="true">↗</span></span>
    </a>)}
    {card("clock", "Local time", <>
      <div className={styles.clockLabel}><span className={styles.statusDot} /> Local time</div>
      {now && <ClockFace now={now} />}
      <span className={styles.time}>{time ?? "--:--"}</span>
    </>)}
    {card("calendar", "Calendar", <button type="button" className={styles.calendarButton} onClick={() => openApp("calendar")}
      aria-label={`Open Calendar, ${now?.toLocaleDateString(undefined, { dateStyle: "full" }) ?? "today"}`}>
      <span className={styles.month}>{now?.toLocaleDateString(undefined, { month: "long" })}</span>
      <span className={styles.grid} aria-hidden="true">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => <span className={styles.weekday} key={`weekday-${i}`}>{day}</span>)}
        {Array.from({ length: first?.getDay() ?? 0 }, (_, i) => <span key={`empty-${i}`} />)}
        {Array.from({ length: days }, (_, i) => <span key={i} className={i + 1 === now?.getDate() ? styles.today : undefined}>{i + 1}</span>)}
      </span>
      <span className={styles.agenda}>{todayEvents.length ? `${todayEvents.length} event${todayEvents.length === 1 ? "" : "s"} today` : "Today"}</span>
    </button>)}
  </aside>;
}
