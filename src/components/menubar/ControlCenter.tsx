"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeContext";
import {
  WifiIcon,
  BluetoothIcon,
  VolumeIcon,
  BatteryIcon,
} from "./MenuBarIcons";
import SunMoonSwitch from "@/components/theme/SunMoonSwitch";

interface ControlCenterProps {
  isOpen: boolean;
  onClose: () => void;
  networkConnected: boolean;
  onToggleNetwork: () => void;
  bluetoothEnabled: boolean;
  onToggleBluetooth: () => void;
  volumeLevel: number;
  onVolumeChange: (level: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  batteryLevel?: number;
}

export default function ControlCenter({
  isOpen,
  onClose,
  networkConnected,
  onToggleNetwork,
  bluetoothEnabled,
  onToggleBluetooth,
  volumeLevel,
  onVolumeChange,
  isMuted,
  onToggleMute,
  batteryLevel = 87,
}: ControlCenterProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { themeMode, effectiveTheme } = useTheme();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="System Control Center"
      className="fixed top-9 right-3 z-50 w-[300px] select-none rounded-2xl border border-black/10 dark:border-white/15 bg-white/85 dark:bg-[#18181c]/85 backdrop-blur-2xl shadow-2xl p-3.5 text-neutral-800 dark:text-neutral-200 animate-in fade-in zoom-in-95 duration-150"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-black/5 dark:border-white/10">
        <span className="text-[11px] font-semibold tracking-wide uppercase text-neutral-500 dark:text-neutral-400">
          Control Center
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 text-xs px-1"
          aria-label="Close Control Center"
        >
          ✕
        </button>
      </div>

      {/* Row 1: Network & Bluetooth Tiles */}
      <div className="grid grid-cols-2 gap-2 mb-2.5">
        {/* Network Tile */}
        <button
          type="button"
          onClick={onToggleNetwork}
          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
            networkConnected
              ? "bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300 dark:bg-blue-500/20"
              : "bg-black/5 border-black/10 dark:bg-white/5 dark:border-white/10 opacity-70"
          }`}
        >
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
              networkConnected
                ? "bg-blue-500 text-white"
                : "bg-neutral-300 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300"
            }`}
          >
            <WifiIcon connected={networkConnected} size={15} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold leading-tight">Wi-Fi</span>
            <span className="text-[10px] opacity-75 truncate">
              {networkConnected ? "Connected" : "Disconnected"}
            </span>
          </div>
        </button>

        {/* Bluetooth Tile */}
        <button
          type="button"
          onClick={onToggleBluetooth}
          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
            bluetoothEnabled
              ? "bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300 dark:bg-blue-500/20"
              : "bg-black/5 border-black/10 dark:bg-white/5 dark:border-white/10 opacity-70"
          }`}
        >
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center ${
              bluetoothEnabled
                ? "bg-blue-500 text-white"
                : "bg-neutral-300 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300"
            }`}
          >
            <BluetoothIcon enabled={bluetoothEnabled} size={15} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold leading-tight">Bluetooth</span>
            <span className="text-[10px] opacity-75">
              {bluetoothEnabled ? "Active" : "Off"}
            </span>
          </div>
        </button>
      </div>

      {/* Row 2: Theme Control with animated SunMoonSwitch */}
      <div className="flex items-center justify-between p-2.5 rounded-xl border border-black/5 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] mb-2.5">
        <div className="flex flex-col">
          <span className="text-xs font-semibold leading-tight">Theme</span>
          <span className="text-[10px] text-neutral-500 dark:text-neutral-400 capitalize mt-0.5">
            {themeMode === "system"
              ? `System (${effectiveTheme === "dark" ? "Dark" : "Light"})`
              : effectiveTheme === "dark"
              ? "Dark Mode"
              : "Light Mode"}
          </span>
        </div>
        <SunMoonSwitch size="sm" showTooltip={false} />
      </div>

      {/* Row 3: Sound Control */}
      <div className="p-2.5 rounded-xl border border-black/5 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] mb-2.5">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="text-neutral-600 dark:text-neutral-300 hover:text-blue-500 transition-colors cursor-pointer"
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              <VolumeIcon muted={isMuted} size={15} />
            </button>
            <span className="text-xs font-semibold">Sound</span>
          </div>
          <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
            {isMuted ? "Muted" : `${volumeLevel}%`}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={isMuted ? 0 : volumeLevel}
          onChange={(e) => {
            if (isMuted) onToggleMute();
            onVolumeChange(Number(e.target.value));
          }}
          className="w-full accent-blue-500 cursor-pointer h-1.5 bg-black/10 dark:bg-white/20 rounded-lg appearance-none"
          aria-label="Simulated sound volume"
        />
      </div>

      {/* Row 4: Simulated Battery Status */}
      <div className="flex items-center justify-between p-2.5 rounded-xl border border-black/5 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <BatteryIcon level={batteryLevel} size={20} />
          <span className="text-xs font-semibold">Battery</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-16 h-2 rounded-full bg-black/10 dark:bg-white/20 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${batteryLevel}%` }}
            />
          </div>
          <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-300 min-w-[28px] text-right">
            {batteryLevel}%
          </span>
        </div>
      </div>
    </div>
  );
}
