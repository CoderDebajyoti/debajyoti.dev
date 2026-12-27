"use client";

import Clock from "./Clock";
import { BatteryIcon, ControlCenterIcon, VolumeIcon } from "./MenuBarIcons";
import type { DeviceStatus } from "./useDeviceStatus";

interface Props {
  device: DeviceStatus;
  isMuted: boolean;
  isControlCenterOpen: boolean;
  onToggleControlCenter: () => void;
}

export function NetworkGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.5">
        <circle cx="10" cy="10" r="8" />
        <ellipse cx="10" cy="10" rx="3.5" ry="8" />
        <path d="M2 10h16" />
      </g>
    </svg>
  );
}

export default function SystemStatus({ device, isMuted, isControlCenterOpen, onToggleControlCenter }: Props) {
  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-3 text-neutral-700 dark:text-neutral-200">
      <span title={device.online === null ? "Network status loading" : device.online ? "Browser is online" : "Browser is offline"}
        aria-label={device.online === null ? "Network status loading" : device.online ? "Browser online" : "Browser offline"}
        className={device.online ? "" : "opacity-45"}>
        <NetworkGlyph />
      </span>
      <span className="hidden sm:inline-flex items-center" title={isMuted ? "Portfolio sounds muted" : "Portfolio sounds enabled"}>
        <VolumeIcon muted={isMuted} size={16} />
      </span>
      {device.battery && (
        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] tabular-nums"
          title={device.battery.charging ? "Battery charging" : "Battery level"}>
          {device.battery.level}%
          {device.battery.charging && <span aria-label="Charging">ϟ</span>}
          <BatteryIcon level={device.battery.level} size={20} />
        </span>
      )}
      <button type="button" data-control-center-toggle onClick={onToggleControlCenter}
        aria-label="Toggle Control Center" aria-expanded={isControlCenterOpen}
        className={`flex items-center justify-center rounded-lg border px-1.5 py-1 transition-colors ${isControlCenterOpen
          ? "border-blue-500/40 bg-blue-500/15 text-blue-600 dark:text-blue-300"
          : "border-black/10 bg-white/35 hover:bg-black/5 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"}`}>
        <ControlCenterIcon size={16} />
      </button>
      <Clock />
    </div>
  );
}
