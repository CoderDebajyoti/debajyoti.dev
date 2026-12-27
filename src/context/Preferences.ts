"use client";

import { useSyncExternalStore } from "react";

export type Preferences = {
  wallpaper: "dynamic" | "mac" | "dots" | "gradient" | "plain";
  magnification: boolean;
  hour24: boolean;
  reduceMotion: boolean;
};
const defaults: Preferences = { wallpaper: "dynamic", magnification: true, hour24: false, reduceMotion: false };
const key = "debajyoti_portfolio_preferences";
const changed = "portfolio-preferences-change";
let fallback = JSON.stringify(defaults);

function snapshot() {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changed, callback);
  };
}
function parse(raw: string): Preferences {
  try {
    const p = JSON.parse(raw);
    return {
      wallpaper: ["dynamic", "mac", "dots", "gradient", "plain"].includes(p.wallpaper) ? p.wallpaper : defaults.wallpaper,
      magnification: typeof p.magnification === "boolean" ? p.magnification : defaults.magnification,
      hour24: typeof p.hour24 === "boolean" ? p.hour24 : defaults.hour24,
      reduceMotion: typeof p.reduceMotion === "boolean" ? p.reduceMotion : defaults.reduceMotion,
    };
  } catch { return defaults; }
}
const serverSnapshot = () => JSON.stringify(defaults);
export function usePreferences() {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  function update(patch: Partial<Preferences>) {
    fallback = JSON.stringify({ ...parse(snapshot()), ...patch });
    try { localStorage.setItem(key, fallback); } catch { /* Keep the preference for this session. */ }
    window.dispatchEvent(new Event(changed));
  }
  return { preferences: parse(raw), update };
}
