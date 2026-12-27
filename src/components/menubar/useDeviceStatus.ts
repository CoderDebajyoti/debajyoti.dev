"use client";

import { useEffect, useState } from "react";

interface BatteryManager extends EventTarget {
  level: number;
  charging: boolean;
}

interface Connection extends EventTarget {
  effectiveType?: string;
}

type DeviceNavigator = Navigator & {
  getBattery?: () => Promise<BatteryManager>;
  connection?: Connection;
};

export function useDeviceStatus() {
  const [online, setOnline] = useState<boolean | null>(null);
  const [connectionType, setConnectionType] = useState<string | null>(null);
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);

  useEffect(() => {
    const device = navigator as DeviceNavigator;
    let disposed = false;
    let manager: BatteryManager | undefined;
    const updateNetwork = () => {
      setOnline(device.onLine);
      setConnectionType(device.connection?.effectiveType ?? null);
    };
    const updateBattery = () => {
      if (manager) setBattery({ level: Math.round(manager.level * 100), charging: manager.charging });
    };
    updateNetwork();
    window.addEventListener("online", updateNetwork);
    window.addEventListener("offline", updateNetwork);
    device.connection?.addEventListener("change", updateNetwork);
    if (device.getBattery) {
      device.getBattery().then((result) => {
        if (disposed) return;
        manager = result;
        updateBattery();
        manager.addEventListener("levelchange", updateBattery);
        manager.addEventListener("chargingchange", updateBattery);
      }).catch(() => { /* Battery access may be blocked by browser policy. */ });
    }
    return () => {
      disposed = true;
      window.removeEventListener("online", updateNetwork);
      window.removeEventListener("offline", updateNetwork);
      device.connection?.removeEventListener("change", updateNetwork);
      manager?.removeEventListener("levelchange", updateBattery);
      manager?.removeEventListener("chargingchange", updateBattery);
    };
  }, []);

  return { online, connectionType, battery };
}

export type DeviceStatus = ReturnType<typeof useDeviceStatus>;
