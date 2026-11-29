"use client";

import React, { useEffect, useRef } from "react";

export interface MenuItemConfig {
  id: string;
  label: string;
  shortcut?: string;
  isDivider?: boolean;
  disabled?: boolean;
  checked?: boolean;
  onClick?: () => void;
}

interface MenuDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  items: MenuItemConfig[];
  anchorRect?: DOMRect | null;
}

export default function MenuDropdown({
  isOpen,
  onClose,
  items,
  anchorRect,
}: MenuDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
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

  // Calculate left & top from anchor
  const left = anchorRect ? Math.max(8, Math.min(anchorRect.left, window.innerWidth - 210)) : 8;
  const top = anchorRect ? anchorRect.bottom + 4 : 32;

  return (
    <div
      ref={dropdownRef}
      role="menu"
      className="fixed z-50 min-w-[190px] rounded-xl border border-black/10 dark:border-white/15 bg-white/90 dark:bg-[#1a1a1e]/90 backdrop-blur-2xl shadow-2xl p-1 text-xs select-none text-neutral-800 dark:text-neutral-200 animate-in fade-in zoom-in-95 duration-100"
      style={{ left: `${left}px`, top: `${top}px` }}
      onClick={(e) => e.stopPropagation()}
    >
      {items.map((item, index) => {
        if (item.isDivider) {
          return (
            <div
              key={`div-${index}`}
              className="h-px my-1 bg-black/10 dark:bg-white/10"
              role="separator"
            />
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return;
              if (item.onClick) item.onClick();
              onClose();
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer group ${
              item.disabled
                ? "opacity-40 cursor-not-allowed"
                : "hover:bg-blue-500 hover:text-white dark:hover:bg-blue-600"
            }`}
          >
            <div className="flex items-center gap-1.5">
              {item.checked !== undefined && (
                <span className="w-3 text-[10px]">{item.checked ? "✓" : ""}</span>
              )}
              <span className="font-normal">{item.label}</span>
            </div>
            {item.shortcut && (
              <span className="text-[10px] opacity-45 group-hover:opacity-100 tracking-wider">
                {item.shortcut}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
