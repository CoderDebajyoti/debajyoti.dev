export type Project = {
  id: string;
  name: string;
  url: string;
  description: string;
  trashed: boolean;
  kind?: "folder";
  parentId?: string;
  desktop?: boolean;
  desktopSpace?: number;
  position?: Position;
  color?: FolderColor;
};
const key = "debajyoti_portfolio_finder_projects";
const changed = "portfolio-finder-change";
export function subscribeProjects(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changed, callback);
  };
}
export function projectSnapshot() {
  try { return localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}
export function readProjects(raw: string): Project[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is Project => p && typeof p.id === "string" &&
      typeof p.name === "string" && typeof p.url === "string" &&
      (p.kind === "folder" || /^https?:\/\//i.test(p.url)) &&
      typeof p.description === "string" && typeof p.trashed === "boolean");
  } catch { return []; }
}
export function writeProjects(projects: Project[]) {
  try {
    localStorage.setItem(key, JSON.stringify(projects));
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}
import type { FolderColor, Position } from "@/types/desktop";
