"use client";

import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { FolderColor, Position } from "@/types/desktop";
import DesktopItem, { ITEM_WIDTH, ITEM_HEIGHT } from "./DesktopItem";
import ContextMenu from "./ContextMenu";
import InfoModal from "./InfoModal";
import Calculator from "@/components/calculator/Calculator";
import Calendar from "@/components/calendar/Calendar";
import Finder from "@/components/finder/Finder";
import Settings from "@/components/settings/Settings";
import Notes from "@/components/notes/Notes";
import Reminders from "@/components/reminders/Reminders";
import DesktopMenu from "./DesktopMenu";
import DesktopFolders from "./DesktopFolders";
import DesktopAppShortcuts, { addDesktopAppEvent } from "./DesktopAppShortcuts";
import DesktopWidgets from "@/components/widgets/DesktopWidgets";
import DesktopOverview, { type OverviewMode } from "@/components/overview/DesktopOverview";
import { shortcuts } from "./desktopShortcuts";
import Dock from "@/components/dock/Dock";
import TopMenuBar from "@/components/menubar/TopMenuBar";
import { useWindowManager } from "@/context/WindowManagerContext";
import { DESKTOP_RIGHT_INSET, snapDesktopPosition } from "@/utils/collision";
import { DesktopGridProvider, useDesktopGrid } from "@/context/DesktopGridContext";

const STORAGE_KEY_POS = "debajyoti_portfolio_projects_pos";
const STORAGE_KEY_COLOR = "debajyoti_portfolio_projects_color";

function getDefaultPosition(): Position {
  if (typeof window === "undefined") return { x: 48, y: 48 };
  return snapDesktopPosition({ x: window.innerWidth - ITEM_WIDTH - DESKTOP_RIGHT_INSET, y: 48 },
    ITEM_WIDTH, ITEM_HEIGHT, window.innerWidth, window.innerHeight);
}

function getStoredPosition(): Position {
  const defaultPos = getDefaultPosition();
  if (typeof window === "undefined") return defaultPos;
  try {
    const saved = localStorage.getItem(STORAGE_KEY_POS);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        typeof parsed.x === "number" &&
        typeof parsed.y === "number"
      ) {
        return snapDesktopPosition(
          parsed,
          ITEM_WIDTH,
          ITEM_HEIGHT,
          window.innerWidth,
          window.innerHeight
        );
      }
    }
  } catch {
    // fallback
  }
  return defaultPos;
}

function getStoredColor(): FolderColor {
  if (typeof window === "undefined") return "blue";
  try {
    const saved = localStorage.getItem(STORAGE_KEY_COLOR);
    if (
      saved &&
      ["blue", "green", "purple", "yellow", "orange", "red", "graphite"].includes(
        saved
      )
    ) {
      return saved as FolderColor;
    }
  } catch {
    // fallback
  }
  return "blue";
}

const emptySubscribe = () => () => {};

export default function DesktopContainer() {
  return <DesktopGridProvider><DesktopSurface /></DesktopGridProvider>;
}

function DesktopSurface() {
  const containerRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);

  const { openApp, spaceId } = useWindowManager();

  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Projects folder state initialized lazily
  const [initialProjectsPosition] = useState<Position>(getStoredPosition);
  const { layouts, sync, clear, move } = useDesktopGrid();
  const projectsPosition = layouts[0]?.projects?.position;
  const [projectsColor, setProjectsColor] = useState<FolderColor>(getStoredColor);

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    isOpen: boolean;
    x: number;
    y: number;
  }>({
    isOpen: false,
    x: 0,
    y: 0,
  });

  // Get Info modal state
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [desktopMenu, setDesktopMenu] = useState<Position | null>(null);
  const [overview, setOverview] = useState<OverviewMode | null>(null);
  const [createFolder, setCreateFolder] = useState(false);
  const closeOverview = useCallback(() => setOverview(null), []);

  useEffect(() => {
    if (!isHydrated) return;
    sync("projects", 0, [{ id: "projects", position: initialProjectsPosition, span: 1 }]);
    return () => clear("projects", 0);
  }, [isHydrated, initialProjectsPosition, sync, clear]);

  useEffect(() => {
    if (!isHydrated) return;
    const surface = containerRef.current;
    const spacer = spacerRef.current;
    if (!surface || !spacer) return;
    const measure = () => {
      const origin = surface.getBoundingClientRect();
      const bottom = Math.max(surface.clientHeight, ...Array.from(surface.querySelectorAll<HTMLElement>("[data-desktop-item]"),
        (item) => item.getBoundingClientRect().bottom - origin.top + surface.scrollTop + 76));
      spacer.style.height = `${Math.ceil(bottom)}px`;
      surface.style.setProperty("--desktop-grid-height", `${Math.ceil(bottom - 48 - 76)}px`);
    };
    const observer = new MutationObserver((records) => {
      if (records.some((record) => record.target !== spacer && record.target !== surface)) measure();
    });
    observer.observe(surface, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "data-desktop-item"] });
    window.addEventListener("resize", measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [isHydrated]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (event.repeat) return;
      if (((event.metaKey || event.ctrlKey) && event.code === "Space") || event.key === "F3") {
        event.preventDefault();
        setDesktopMenu(null);
        setOverview((prev) => prev === (event.key === "F3" ? "mission" : "spotlight") ? null : event.key === "F3" ? "mission" : "spotlight");
        return;
      }
      if (!(event.metaKey || event.ctrlKey) || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      const app = event.altKey && !event.shiftKey ? shortcuts.find((s) => event.code === "Key" + s.key)?.app : undefined;
      if (app || (!event.altKey && !event.shiftKey && event.key === ",")) {
        event.preventDefault();
        setDesktopMenu(null);
        openApp(app ?? "settings");
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [openApp]);

  // Handle drag updates and position persistence
  const handlePositionChange = useCallback(
    (id: string, newPos: Position, persist: boolean) => {
      if (id !== "projects") return;

      const finalPos = move(0, id, newPos);
      if (persist && finalPos) {
        try {
          localStorage.setItem(STORAGE_KEY_POS, JSON.stringify(finalPos));
        } catch {
          // ignore
        }
      }
    },
    [move]
  );

  // Handle color change
  const handleChangeColor = useCallback((newColor: FolderColor) => {
    setProjectsColor(newColor);
    try {
      localStorage.setItem(STORAGE_KEY_COLOR, newColor);
    } catch {
      // ignore
    }
  }, []);

  // Handle reset position
  const handleResetPosition = useCallback(() => {
    const initial = getDefaultPosition();
    const defaultPos = move(0, "projects", initial);
    if (!defaultPos) return;
    try {
      localStorage.setItem(STORAGE_KEY_POS, JSON.stringify(defaultPos));
    } catch {
      // ignore
    }
  }, [move]);

  // Open context menu
  const handleContextMenuOpen = useCallback((x: number, y: number) => {
    setDesktopMenu(null);
    setContextMenu({
      isOpen: true,
      x,
      y,
    });
  }, []);

  const handleContextMenuClose = useCallback(() => {
    setContextMenu((prev) => ({ ...prev, isOpen: false }));
  }, []);

  // Background click deselects active desktop items
  const handleBackgroundClick = () => {
    setSelectedId(null);
    setDesktopMenu(null);
    if (contextMenu.isOpen) {
      handleContextMenuClose();
    }
  };

  if (!isHydrated) return null;

  return (
    <div
      ref={containerRef}
      data-desktop-surface
      className="desktop-surface absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden select-none z-10"
      onClick={handleBackgroundClick}
      onContextMenu={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        handleContextMenuClose();
        setDesktopMenu({ x: event.clientX, y: event.clientY });
      }}
    >
      <div ref={spacerRef} aria-hidden="true" style={{ width: 1, pointerEvents: "none" }} />
      {/* Step 4: Top OS-Style Menu Bar */}
      <TopMenuBar onSpotlight={() => setOverview("spotlight")} onMission={() => setOverview("mission")} />
      <Calculator />
      <Calendar />
      <Finder id="finder" />
      <Finder id="projects" />
      <Finder id="trash" />
      <Settings />
      <Notes />
      <Reminders />
      {desktopMenu && <DesktopMenu position={desktopMenu} onClose={() => setDesktopMenu(null)}
        onOpen={(app) => { openApp(app); setDesktopMenu(null); }}
        onAddApp={(app) => { window.dispatchEvent(new CustomEvent(addDesktopAppEvent, { detail: app })); setDesktopMenu(null); }}
        onNewFolder={() => { setCreateFolder(true); setDesktopMenu(null); }}
        onReset={() => { handleResetPosition(); setDesktopMenu(null); }} />}
      <DesktopFolders createOpen={createFolder} onCreateClose={() => setCreateFolder(false)} />
      <DesktopAppShortcuts />
      {spaceId === 0 && <DesktopWidgets />}

      {/* Desktop items (Projects folder) */}
      {spaceId === 0 && projectsPosition && <DesktopItem
        id="projects"
        name="Projects"
        color={projectsColor}
        position={projectsPosition}
        isSelected={selectedId === "projects"}
        onSelect={(id) => setSelectedId(id)}
        onPositionChange={handlePositionChange}
        onContextMenu={handleContextMenuOpen}
        onDoubleClick={() => openApp("projects")}
      />}

      {/* Context menu */}
      {contextMenu.isOpen && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          currentColor={projectsColor}
          onClose={handleContextMenuClose}
          onOpen={() => openApp("projects")}
          onChangeColor={handleChangeColor}
          onResetPosition={handleResetPosition}
          onGetInfo={() => setIsInfoOpen(true)}
        />
      )}

      {/* Get Info Inspector */}
      <InfoModal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
        color={projectsColor}
      />


      {/* Step 3: Mac-Inspired Translucent Dock */}
      <Dock projectsColor={projectsColor} onLaunchpad={() => setOverview("launchpad")} />
      {overview && <DesktopOverview key={overview} mode={overview} onClose={closeOverview} />}
    </div>
  );
}
