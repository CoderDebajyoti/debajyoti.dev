"use client";

import React, { useState, useEffect } from "react";

export default function Clock() {
  const [timeString, setTimeString] = useState<string>("");
  const [dateString, setDateString] = useState<string>("");

  useEffect(() => {
    function updateClock() {
      const now = new Date();
      // Format time: e.g., 12:42 PM
      const time = now.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
      // Format date: e.g., Sat, Oct 3
      const date = now.toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
      setTimeString(time);
      setDateString(date);
    }

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!timeString) {
    return (
      <span className="text-[11px] sm:text-xs font-medium tracking-tight opacity-75">
        --:-- --
      </span>
    );
  }

  return (
    <div
      className="flex items-center gap-1.5 text-[11px] sm:text-xs font-medium tracking-tight select-none cursor-default"
      aria-label={`${dateString}, ${timeString}`}
    >
      <span className="hidden md:inline opacity-80">{dateString}</span>
      <span>{timeString}</span>
    </div>
  );
}
