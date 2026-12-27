"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useWindowManager } from "@/context/WindowManagerContext";
import { useTheme, type ThemeMode } from "@/context/ThemeContext";
import { usePreferences, type Preferences } from "@/context/Preferences";
import frame from "@/components/finder/Finder.module.css";
import styles from "./Settings.module.css";
import { shortcuts, shortcutLabel, shortcutPlatform } from "@/components/desktop/desktopShortcuts";

const sections = ["Appearance", "Wallpaper", "Dock", "Date & Time", "Accessibility", "Keyboard"] as const;
type Section = typeof sections[number];
const symbols = ["◐", "▧", "▤", "◷", "◎", "⌨"];
const noSubscription = () => () => {};
const defaultPlatform = () => "other" as const;

export default function Settings() {
  const { windows, activeAppId, closeApp, minimizeApp, toggleMaximizeApp, restoreApp } = useWindowManager();
  const win = windows.settings;
  const { themeMode, setThemeMode } = useTheme();
  const { preferences, update } = usePreferences();
  const platform = useSyncExternalStore(noSubscription, shortcutPlatform, defaultPlatform);
  const [section, setSection] = useState<Section>("Appearance");
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; rect: DOMRect } | null>(null);
  if (!win?.isOpen || win.isMinimized) return null;

  const toggle = (label: string, description: string, checked: boolean, onChange: () => void) => (
    <label className={styles.row}>
      <span><strong>{label}</strong><small>{description}</small></span>
      <input className={styles.switch} type="checkbox" checked={checked} onChange={onChange} />
    </label>
  );
  const wallpaper = (value: Preferences["wallpaper"], name: string) => (
    <button key={value} className={styles.wallpaperChoice} aria-pressed={preferences.wallpaper === value}
      onClick={() => update({ wallpaper: value })}>
      <span className={`${styles.swatch} ${styles[value]}`} />{name}
    </button>
  );
  return (
    <div ref={panel} data-window-id={"settings"} role="region" aria-label="System Settings"
      className={`mac-desktop-window ${frame.window} ${win.isMaximized ? frame.maximized : ""}`}
      style={{ zIndex: win.zIndex, translate: win.isMaximized ? undefined : `${offset.x}px ${offset.y}px` }}
      onPointerDown={() => { if (activeAppId !== "settings") restoreApp("settings"); }}>
      <div className={frame.titlebar} onPointerDown={(e) => {
        if (e.button !== 0 || (e.target as HTMLElement).closest("button") || win.isMaximized || !panel.current) return;
        drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y, rect: panel.current.getBoundingClientRect() };
        e.currentTarget.setPointerCapture(e.pointerId);
      }} onPointerMove={(e) => {
        const d = drag.current;
        if (d) setOffset({ x: d.ox + Math.max(-d.rect.left + 4, Math.min(window.innerWidth - d.rect.right - 4, e.clientX - d.x)),
          y: d.oy + Math.max(32 - d.rect.top, Math.min(window.innerHeight - d.rect.top - 40, e.clientY - d.y)) });
      }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
        onDoubleClick={() => toggleMaximizeApp("settings")}>
        <div className={frame.lights}>
          <button aria-label="Close Settings" onClick={() => closeApp("settings")} />
          <button aria-label="Minimize Settings" onClick={() => minimizeApp("settings")} />
          <button aria-label="Zoom Settings" onClick={() => toggleMaximizeApp("settings")} />
        </div>
        System Settings
      </div>
      <div className={frame.layout}>
        <aside className={frame.sidebar}>
          <h3>Settings</h3>
          {sections.map((s, i) => <button key={s} className={section === s ? frame.active : ""} onClick={() => setSection(s)}>
            <span className={`${styles.symbol} ${styles["symbol" + i]}`}>{symbols[i]}</span>{s}
          </button>)}
        </aside>
        <main className={styles.main}>
          <select className={styles.mobileSelect} aria-label="Settings section" value={section} onChange={(e) => setSection(e.target.value as Section)}>
            {sections.map((s) => <option key={s}>{s}</option>)}
          </select>
          <h1>{section}</h1>
          {section === "Appearance" && <>
            <p>Choose how DebajyotiOS looks.</p>
            <div className={styles.appearances}>
              {(["light", "dark", "system"] as ThemeMode[]).map((mode) => <button key={mode} aria-pressed={themeMode === mode}
                className={styles.choice} onClick={() => setThemeMode(mode)}>
                <span className={`${styles.preview} ${styles[mode]}`}><i /><i /><i /></span>
                {mode === "system" ? "Automatic" : mode === "light" ? "Light" : "Dark"}
              </button>)}
            </div>
          </>}
          {section === "Wallpaper" && <>
            <p>Choose a desktop background.</p>
            <div className={styles.appearances}>{wallpaper("dynamic", "Dynamic")}{wallpaper("mac", "Color waves")}{wallpaper("dots", "Dots")}{wallpaper("gradient", "Gradient")}{wallpaper("plain", "Plain")}</div>
          </>}
          {section === "Dock" && <>
            <p>Customize the portfolio Dock.</p>
            {toggle("Magnification", "Enlarge icons as the pointer moves over the Dock.", preferences.magnification,
              () => update({ magnification: !preferences.magnification }))}
          </>}
          {section === "Date & Time" && <>
            <p>The menu bar uses your device’s local date and time.</p>
            {toggle("24-hour clock", "Show hours from 00 to 23 in the menu bar.", preferences.hour24, () => update({ hour24: !preferences.hour24 }))}
          </>}
          {section === "Accessibility" && <>
            <p>Adjust motion throughout the desktop.</p>
            {toggle("Reduce motion", "Minimize animations and disable Dock magnification.", preferences.reduceMotion,
              () => update({ reduceMotion: !preferences.reduceMotion }))}
          </>}
          {section === "Keyboard" && <>
            <p>Use these shortcuts while the portfolio has focus.</p>
            <div className={styles.shortcutList}>
              {shortcuts.map((s) => <div key={s.app}><span>Open {s.label}</span><kbd>{shortcutLabel(s.key, platform)}</kbd></div>)}
              <div><span>System Settings</span><kbd>{platform === "mac" ? "⌘," : "Ctrl + ,"}</kbd></div>
              <div><span>Folder context menu</span><kbd>Shift + F10</kbd></div>
            </div>
            <p className={styles.saved}>Right-click the desktop for its menu. The Windows and Command keys alone are reserved by the operating system.</p>
          </>}
          <p className={styles.saved}>Preferences are saved in this browser.</p>
        </main>
      </div>
    </div>
  );
}
