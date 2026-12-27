"use client";

import { useEffect } from "react";
import { usePreferences } from "@/context/Preferences";
import styles from "./DottedBackground.module.css";

export default function DottedBackground() {
  const { preferences } = usePreferences();
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", preferences.reduceMotion);
    return () => document.documentElement.classList.remove("reduce-motion");
  }, [preferences.reduceMotion]);
  return (
    <div
      className={styles.dottedBackground}
      data-wallpaper={preferences.wallpaper}
      aria-hidden="true"
    />
  );
}
