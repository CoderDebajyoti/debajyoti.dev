"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import SunMoonSwitch from "@/components/theme/SunMoonSwitch";
import { BatteryIcon, BluetoothIcon, VolumeIcon } from "./MenuBarIcons";
import { NetworkGlyph } from "./SystemStatus";
import type { DeviceStatus } from "./useDeviceStatus";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  device: DeviceStatus;
  volumeLevel: number;
  onVolumeChange: (level: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export default function ControlCenter({ isOpen, onClose, device, volumeLevel, onVolumeChange, isMuted, onToggleMute }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const { themeMode, effectiveTheme } = useTheme();
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(25 * 60);

  useEffect(() => {
    if (!isOpen) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!panel.current?.contains(target) && !target.closest("[data-control-center-toggle]")) onClose();
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) setDeadline(null);
    }, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);

  useEffect(() => () => { void audio.current?.close(); }, []);

  async function previewSound() {
    if (isMuted || volumeLevel === 0) return;
    try {
      const context = audio.current ?? new AudioContext();
      audio.current = context;
      await context.resume();
      const gain = context.createGain();
      const start = context.currentTime;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volumeLevel / 100 * 0.15), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
      gain.connect(context.destination);
      const oscillator = context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(660, start);
      oscillator.frequency.setValueAtTime(880, start + 0.12);
      oscillator.connect(gain);
      oscillator.start(start);
      oscillator.stop(start + 0.46);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    } catch {
      // Audio output may be unavailable in the browser.
    }
  }

  if (!isOpen) return null;
  const tile = "rounded-2xl border border-black/5 bg-black/[0.035] p-3 dark:border-white/10 dark:bg-white/[0.06]";
  const timerText = String(Math.floor(remaining / 60)).padStart(2, "0") + ":" + String(remaining % 60).padStart(2, "0");
  return (
    <div ref={panel} role="dialog" aria-label="Control Center"
      className="fixed right-3 top-10 z-[60] w-[min(340px,calc(100vw-24px))] max-h-[calc(100dvh-52px)] overflow-y-auto rounded-[24px] border border-black/10 bg-white/90 p-3.5 text-neutral-900 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-[#202026]/95 dark:text-neutral-100">
      <div className="mb-3 flex items-center justify-between px-1">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">DebajyotiOS</p>
          <h2 className="text-base font-semibold">Control Center</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close Control Center" className="rounded-full bg-black/5 px-2.5 py-1 dark:bg-white/10">✕</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className={tile}>
          <span className={device.online ? "text-blue-500" : "text-neutral-400"}><NetworkGlyph /></span>
          <p className="mt-1 text-sm font-semibold">Network</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{device.online === null ? "Loading" : device.online ? "Browser online" : "Browser offline"}</p>
          {device.online && device.connectionType && <p className="text-[11px] text-neutral-500">Estimated: {device.connectionType}</p>}
        </div>
        <div className={tile}>
          <BluetoothIcon size={17} className="text-neutral-500" />
          <p className="mt-1 text-sm font-semibold">Bluetooth</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">Status unavailable</p>
        </div>
        <div className={tile}>
          <BatteryIcon level={device.battery?.level ?? 0} size={22} />
          <p className="mt-1 text-sm font-semibold">Battery</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{device.battery ? `${device.battery.level}% · ${device.battery.charging ? "Charging" : "On battery"}` : "Unavailable"}</p>
        </div>
        <div className={tile}>
          <p className="text-sm font-semibold">Appearance</p>
          <p className="mb-1 text-xs capitalize text-neutral-500 dark:text-neutral-400">{themeMode === "system" ? `System · ${effectiveTheme}` : effectiveTheme}</p>
          <SunMoonSwitch size="sm" showTooltip={false} />
        </div>
      </div>
      <div className={`${tile} mt-2`}>
        <div className="mb-2 flex items-center justify-between">
          <button type="button" onClick={onToggleMute} aria-label={isMuted ? "Unmute portfolio sounds" : "Mute portfolio sounds"} className="flex items-center gap-2 text-sm font-semibold">
            <VolumeIcon muted={isMuted} size={17} /> Portfolio sound
          </button>
          <span className="text-xs tabular-nums">{isMuted ? "Muted" : `${volumeLevel}%`}</span>
        </div>
        <input type="range" min="0" max="100" value={isMuted ? 0 : volumeLevel} aria-label="Portfolio sound volume"
          onChange={(event) => onVolumeChange(Number(event.target.value))} className="w-full accent-blue-500" />
        <button type="button" disabled={isMuted || volumeLevel === 0} onClick={() => void previewSound()}
          className="mt-1 text-xs font-medium text-blue-600 disabled:opacity-40 dark:text-blue-400">Play test chime</button>
        <p className="mt-1 text-[10px] text-neutral-500">Controls this portfolio’s chime. Device volume is managed by your OS.</p>
      </div>
      <div className={`${tile} mt-2`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">Focus timer</p>
            <p className="text-xl font-light tabular-nums">{timerText}</p>
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={() => {
              if (deadline !== null) setDeadline(null);
              else {
                const seconds = remaining || 25 * 60;
                setRemaining(seconds);
                setDeadline(Date.now() + seconds * 1000);
              }
            }} className="rounded-lg bg-blue-500 px-2.5 py-1.5 text-xs font-semibold text-white">{deadline !== null ? "Pause" : "Start"}</button>
            <button type="button" onClick={() => { setDeadline(null); setRemaining(25 * 60); }}
              className="rounded-lg bg-black/5 px-2 py-1.5 text-xs dark:bg-white/10">Reset</button>
          </div>
        </div>
      </div>
    </div>
  );
}
