"use client";

import React, { useState } from "react";
import { useWindowManager } from "@/context/WindowManagerContext";
import { useTheme } from "@/context/ThemeContext";
import { PortfolioIdentityIcon } from "./MenuBarIcons";
import SystemStatus from "./SystemStatus";
import ControlCenter from "./ControlCenter";
import MenuDropdown, { MenuItemConfig } from "./MenuDropdown";

export default function TopMenuBar() {
  const {
    activeAppId,
    windows,
    openApp,
    closeApp,
    minimizeApp,
    toggleMaximizeApp,
  } = useWindowManager();

  const { themeMode, setThemeMode } = useTheme();

  // Active dropdown state
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  // Control Center state
  const [isControlCenterOpen, setIsControlCenterOpen] = useState(false);

  // Simulated system settings state
  const [networkConnected, setNetworkConnected] = useState(true);
  const [bluetoothEnabled, setBluetoothEnabled] = useState(true);
  const [volumeLevel, setVolumeLevel] = useState(75);
  const [isMuted, setIsMuted] = useState(false);
  const batteryLevel = 87;

  // Track active window controls availability
  const hasActiveWindow = activeAppId !== null && Boolean(windows[activeAppId]?.isOpen);

  // Active application title in menu bar
  const activeAppName = activeAppId
    ? activeAppId.charAt(0).toUpperCase() + activeAppId.slice(1)
    : "Portfolio";

  const handleMenuClick = (
    menuName: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    if (activeMenu === menuName) {
      setActiveMenu(null);
      setAnchorRect(null);
    } else {
      setActiveMenu(menuName);
      setAnchorRect(e.currentTarget.getBoundingClientRect());
      setIsControlCenterOpen(false); // Close control center if open
    }
  };

  const closeDropdown = () => {
    setActiveMenu(null);
    setAnchorRect(null);
  };

  // Define menus
  const systemMenuItems: MenuItemConfig[] = [
    {
      id: "about-portfolio",
      label: "About This Portfolio",
      onClick: () => openApp("finder"),
    },
    { id: "div-1", label: "", isDivider: true },
    {
      id: "open-projects",
      label: "Projects",
      shortcut: "⌘O",
      onClick: () => openApp("projects"),
    },
    {
      id: "open-settings",
      label: "System Settings",
      onClick: () => openApp("settings"),
    },
    { id: "div-2", label: "", isDivider: true },
    {
      id: "calendar",
      label: "Calendar",
      onClick: () => openApp("calendar"),
    },
  ];

  const viewMenuItems: MenuItemConfig[] = [
    {
      id: "theme-system",
      label: "System Theme",
      checked: themeMode === "system",
      onClick: () => setThemeMode("system"),
    },
    {
      id: "theme-light",
      label: "Light Theme",
      checked: themeMode === "light",
      onClick: () => setThemeMode("light"),
    },
    {
      id: "theme-dark",
      label: "Dark Theme",
      checked: themeMode === "dark",
      onClick: () => setThemeMode("dark"),
    },
  ];

  const windowMenuItems: MenuItemConfig[] = [
    {
      id: "win-minimize",
      label: "Minimize",
      shortcut: "⌘M",
      disabled: !hasActiveWindow,
      onClick: () => {
        if (activeAppId) minimizeApp(activeAppId);
      },
    },
    {
      id: "win-maximize",
      label: "Zoom / Maximize",
      disabled: !hasActiveWindow,
      onClick: () => {
        if (activeAppId) toggleMaximizeApp(activeAppId);
      },
    },
    { id: "div-win-1", label: "", isDivider: true },
    {
      id: "win-close",
      label: "Close Window",
      shortcut: "⌘W",
      disabled: !hasActiveWindow,
      onClick: () => {
        if (activeAppId) closeApp(activeAppId);
      },
    },
  ];

  const helpMenuItems: MenuItemConfig[] = [
    {
      id: "help-shortcuts",
      label: "Keyboard Shortcuts",
      shortcut: "Esc / Enter",
      onClick: () => {},
    },
    {
      id: "help-about-interface",
      label: "About This Interface",
      onClick: () => {},
    },
  ];

  return (
    <>
      <header
        aria-label="Top Menu Bar"
        className="fixed top-0 left-0 right-0 h-7.5 sm:h-8 z-40 flex items-center justify-between px-2.5 sm:px-3 text-xs select-none border-b border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#121216]/75 backdrop-blur-xl shadow-xs transition-colors"
      >
        {/* Left Side: System Identity & Menu Items */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Portfolio Identity Button */}
          <button
            type="button"
            onClick={(e) => handleMenuClick("system", e)}
            aria-label="Portfolio Identity Menu"
            aria-expanded={activeMenu === "system"}
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md font-semibold text-neutral-900 dark:text-white transition-colors cursor-pointer ${
              activeMenu === "system"
                ? "bg-black/10 dark:bg-white/15"
                : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            <PortfolioIdentityIcon size={14} className="text-blue-500" />
            <span className="tracking-tight">Debajyoti</span>
          </button>

          {/* Active Application Title */}
          <span className="font-semibold text-neutral-800 dark:text-neutral-100 hidden sm:inline px-1.5 py-0.5">
            {activeAppName}
          </span>

          {/* Menu Item: View */}
          <button
            type="button"
            onClick={(e) => handleMenuClick("view", e)}
            aria-expanded={activeMenu === "view"}
            className={`px-2 py-0.5 rounded-md font-medium text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer hidden sm:block ${
              activeMenu === "view"
                ? "bg-black/10 dark:bg-white/15 font-semibold"
                : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            View
          </button>

          {/* Menu Item: Window */}
          <button
            type="button"
            onClick={(e) => handleMenuClick("window", e)}
            aria-expanded={activeMenu === "window"}
            className={`px-2 py-0.5 rounded-md font-medium text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer hidden md:block ${
              activeMenu === "window"
                ? "bg-black/10 dark:bg-white/15 font-semibold"
                : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            Window
          </button>

          {/* Menu Item: Help */}
          <button
            type="button"
            onClick={(e) => handleMenuClick("help", e)}
            aria-expanded={activeMenu === "help"}
            className={`px-2 py-0.5 rounded-md font-medium text-neutral-700 dark:text-neutral-200 transition-colors cursor-pointer hidden md:block ${
              activeMenu === "help"
                ? "bg-black/10 dark:bg-white/15 font-semibold"
                : "hover:bg-black/5 dark:hover:bg-white/10"
            }`}
          >
            Help
          </button>
        </div>

        {/* Right Side: System Status Area */}
        <SystemStatus
          networkConnected={networkConnected}
          bluetoothEnabled={bluetoothEnabled}
          isMuted={isMuted}
          batteryLevel={batteryLevel}
          isControlCenterOpen={isControlCenterOpen}
          onToggleControlCenter={() => {
            setIsControlCenterOpen((prev) => !prev);
            setActiveMenu(null); // Close active menu when opening control center
          }}
        />
      </header>

      {/* Dropdown Menus */}
      <MenuDropdown
        isOpen={activeMenu === "system"}
        onClose={closeDropdown}
        items={systemMenuItems}
        anchorRect={anchorRect}
      />
      <MenuDropdown
        isOpen={activeMenu === "view"}
        onClose={closeDropdown}
        items={viewMenuItems}
        anchorRect={anchorRect}
      />
      <MenuDropdown
        isOpen={activeMenu === "window"}
        onClose={closeDropdown}
        items={windowMenuItems}
        anchorRect={anchorRect}
      />
      <MenuDropdown
        isOpen={activeMenu === "help"}
        onClose={closeDropdown}
        items={helpMenuItems}
        anchorRect={anchorRect}
      />

      {/* Control Center Floating Panel */}
      <ControlCenter
        isOpen={isControlCenterOpen}
        onClose={() => setIsControlCenterOpen(false)}
        networkConnected={networkConnected}
        onToggleNetwork={() => setNetworkConnected((prev) => !prev)}
        bluetoothEnabled={bluetoothEnabled}
        onToggleBluetooth={() => setBluetoothEnabled((prev) => !prev)}
        volumeLevel={volumeLevel}
        onVolumeChange={(val) => {
          setVolumeLevel(val);
          if (val > 0) setIsMuted(false);
        }}
        isMuted={isMuted}
        onToggleMute={() => setIsMuted((prev) => !prev)}
        batteryLevel={batteryLevel}
      />
    </>
  );
}
