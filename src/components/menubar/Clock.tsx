"use client";

import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/context/Preferences";

export default function Clock() {
  const { preferences } = usePreferences();
  const [now, setNow] = useState<Date | null>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const first = month ? new Date(month.getFullYear(), month.getMonth(), 1) : null;
  const days = first ? new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() : 0;
  const move = (delta: number) => {
    if (month) setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  };
  return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} aria-label="Open date and time calendar"
        onClick={() => { if (!open) setMonth(now); setOpen(!open); }}
        className="flex items-center gap-1.5 rounded-md px-1 py-1 text-[11px] font-medium tabular-nums hover:bg-black/5 dark:hover:bg-white/10 sm:text-xs">
        <span className="hidden md:inline opacity-80">{now?.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
        <span>{now?.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: !preferences.hour24 }) ?? "--:--"}</span>
      </button>
      {open && first && (
        <section aria-label="Calendar" className="fixed right-3 top-10 z-[70] w-[min(310px,calc(100vw-24px))] rounded-2xl border border-black/10 bg-white/95 p-4 text-neutral-900 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-[#202026]/95 dark:text-white">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">Local time</p>
          <p className="text-2xl font-light tabular-nums">{now?.toLocaleTimeString(undefined, { hour12: !preferences.hour24 })}</p>
          <p className="mb-4 text-xs text-neutral-500 dark:text-neutral-400">{Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
          <div className="mb-3 flex items-center justify-between">
            <button type="button" aria-label="Previous month" onClick={() => move(-1)} className="rounded-lg px-2 py-1 hover:bg-black/10 dark:hover:bg-white/10">‹</button>
            <span className="text-sm font-semibold">{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
            <button type="button" aria-label="Next month" onClick={() => move(1)} className="rounded-lg px-2 py-1 hover:bg-black/10 dark:hover:bg-white/10">›</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => <span key={i} className="py-1 text-neutral-500">{day}</span>)}
            {Array.from({ length: first.getDay() }, (_, i) => <span key={`blank-${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const today = now && now.getFullYear() === first.getFullYear() && now.getMonth() === first.getMonth() && now.getDate() === i + 1;
              return <span key={i} className={`rounded-full py-1.5 ${today ? "bg-blue-500 font-semibold text-white" : ""}`}>{i + 1}</span>;
            })}
          </div>
          <button type="button" onClick={() => setMonth(now)} className="mt-3 text-xs font-medium text-blue-600 dark:text-blue-400">Today</button>
        </section>
      )}
    </div>
  );
}
