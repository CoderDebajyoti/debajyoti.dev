"use client";

import React from "react";
import Clock from "./Clock";
import {
  WifiIcon,
  BluetoothIcon,
  VolumeIcon,
  BatteryIcon,
  ControlCenterIcon,
} from "./MenuBarIcons";
import SunMoonSwitch from "@/components/theme/SunMoonSwitch";

interface SystemStatusProps {
  networkConnected: boolean;
  bluetoothEnabled: boolean;
  isMuted: boolean;
  batteryLevel: number;
  isControlCenterOpen: boolean;
  onToggleControlCenter: () => void;
}

export default function SystemStatus({
  networkConnected,
  bluetoothEnabled,
  isMuted,
  batteryLevel,
  isControlCenterOpen,
  onToggleControlCenter,
}: SystemStatusProps) {
  return (
    <div className="flex items-center gap-2 sm:gap-3 text-neutral-700 dark:text-neutral-200">
      {/* Network / Wi-Fi indicator */}
      <div
        className="flex items-center"
        title={networkConnected ? "Wi-Fi: Connected" : "Wi-Fi: Disconnected"}
        aria-label="Wi-Fi status"
      >
        <WifiIcon connected={networkConnected} size={14} />
      </div>

      {/* Bluetooth indicator */}
      <div
        className="hidden sm:flex items-center"
        title={bluetoothEnabled ? "Bluetooth: Active" : "Bluetooth: Off"}
        aria-label="Bluetooth status"
      >
        <BluetoothIcon enabled={bluetoothEnabled} size={14} />
      </div>

      {/* Volume indicator */}
      <div
        className="flex items-center"
        title={isMuted ? "Sound: Muted" : "Sound: Active"}
        aria-label="Sound status"
      >
        <VolumeIcon muted={isMuted} size={14} />
      </div>

      {/* Battery indicator */}
      <div
        className="hidden sm:flex items-center gap-1 text-[11px] font-medium"
        title={`Battery: ${batteryLevel}%`}
        aria-label={`Battery: ${batteryLevel}%`}
      >
        <span className="opacity-80 text-[10px]">{batteryLevel}%</span>
        <BatteryIcon level={batteryLevel} size={17} />
      </div>

      {/* Custom Animated Sun / Moon Theme Switch */}
      <div className="flex items-center">
        <SunMoonSwitch size="sm" />
      </div>

      {/* Control Center toggle button */}
      <button
        type="button"
        onClick={onToggleControlCenter}
        aria-label="Toggle Control Center"
        aria-expanded={isControlCenterOpen}
        className={`flex items-center justify-center p-1 rounded-md transition-colors cursor-pointer ${
          isControlCenterOpen
            ? "bg-black/10 dark:bg-white/15"
            : "hover:bg-black/5 dark:hover:bg-white/10"
        }`}
      >
        <ControlCenterIcon size={14} />
      </button>

      {/* Live Date & Time Clock */}
      <div className="pl-1 border-l border-black/10 dark:border-white/15">
        <Clock />
      </div>
    </div>
  );
}
