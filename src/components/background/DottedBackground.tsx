"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePreferences } from "@/context/Preferences";
import styles from "./DottedBackground.module.css";

function subscribeTime(callback: () => void) {
  const timer = window.setInterval(callback, 60_000);
  return () => window.clearInterval(timer);
}
const currentPeriod = () => {
  const hour = new Date().getHours();
  return hour < 6 || hour >= 21 ? "night" : hour < 9 || hour >= 17 ? "sunset" : "day";
};
const serverPeriod = () => "day";

export default function DottedBackground() {
  const { preferences } = usePreferences();
  const period = useSyncExternalStore(subscribeTime, currentPeriod, serverPeriod);
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", preferences.reduceMotion);
    return () => document.documentElement.classList.remove("reduce-motion");
  }, [preferences.reduceMotion]);
  return (
    <div
      className={styles.dottedBackground}
      data-wallpaper={preferences.wallpaper}
      data-period={preferences.wallpaper === "dynamic" ? period : undefined}
      aria-hidden="true"
    />
  );
}
