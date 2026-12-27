export const shortcuts = [
  { label: "Finder", key: "F", app: "finder" },
  { label: "Calendar", key: "L", app: "calendar" },
  { label: "Calculator", key: "C", app: "calculator" },
] as const;

export function shortcutPlatform() {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "mac" : "other";
}

export function shortcutLabel(key: string, platform: "mac" | "other") {
  return platform === "mac" ? "⌘⌥" + key : "Ctrl + Alt + " + key;
}
