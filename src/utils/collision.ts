import type { Position, Rect } from "@/types/desktop";

export const TILE_SIZE = 88;
export const TILE_GAP = 12;
export const TILE_PITCH = TILE_SIZE + TILE_GAP;
export const GRID_LEFT = 16;
export const GRID_TOP = 48;
export const DESKTOP_BOTTOM_INSET = 76;
export const DESKTOP_RIGHT_INSET = GRID_LEFT;
export const VIEWPORT_PADDING = GRID_LEFT;

export function tileExtent(span: number) {
  return span * TILE_SIZE + (span - 1) * TILE_GAP;
}

export function desktopObstacles(element: HTMLElement, excludeId: string | string[]): Rect[] {
  const desktop = element.closest<HTMLElement>("[data-desktop-surface]");
  if (!desktop) return [];
  const origin = desktop.getBoundingClientRect();
  const excluded = Array.isArray(excludeId) ? excludeId : [excludeId];
  return Array.from(desktop.querySelectorAll<HTMLElement>("[data-desktop-item]"))
    .filter((item) => !excluded.includes(item.dataset.desktopItem ?? ""))
    .map((item) => {
      const rect = item.getBoundingClientRect();
      return { x: rect.left - origin.left + desktop.scrollLeft, y: rect.top - origin.top + desktop.scrollTop, width: rect.width, height: rect.height };
    });
}

export function setGridDragging(element: HTMLElement, active: boolean) {
  const desktop = element.closest<HTMLElement>("[data-desktop-surface]");
  if (desktop) {
    if (active) desktop.dataset.gridDragging = "true";
    else delete desktop.dataset.gridDragging;
  }
}

export function clampToBounds(
  x: number, y: number, width: number, height: number,
  containerWidth: number, containerHeight: number
): Position {
  return {
    x: Math.max(GRID_LEFT, Math.min(x, containerWidth - GRID_LEFT - width)),
    y: Math.max(GRID_TOP, Math.min(y, containerHeight - height - DESKTOP_BOTTOM_INSET)),
  };
}

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.width + TILE_GAP && a.x + a.width + TILE_GAP > b.x &&
    a.y < b.y + b.height + TILE_GAP && a.y + a.height + TILE_GAP > b.y;
}

/** Find the nearest available tile origin for an item of any tile span. */
export function findGridPosition(target: Rect, obstacles: Rect[], width: number, height: number): Position | null {
  const columns = Math.floor((width - GRID_LEFT * 2 + TILE_GAP) / TILE_PITCH);
  const spanX = Math.round((target.width + TILE_GAP) / TILE_PITCH);
  const spanY = Math.round((target.height + TILE_GAP) / TILE_PITCH);
  // Extend the scrollable grid when the visible desktop is full.
  const occupiedBottom = Math.max(GRID_TOP, ...obstacles.map((item) => item.y + item.height));
  const gridBottom = Math.max(height - DESKTOP_BOTTOM_INSET, occupiedBottom + TILE_PITCH * spanY);
  const rows = Math.floor((gridBottom - GRID_TOP + TILE_GAP) / TILE_PITCH);
  let best: Position | null = null;
  let distance = Infinity;
  for (let row = 0; row <= rows - spanY; row++) {
    for (let col = 0; col <= columns - spanX; col++) {
      const position = { x: GRID_LEFT + col * TILE_PITCH, y: GRID_TOP + row * TILE_PITCH };
      if (obstacles.some((obstacle) => overlaps({ ...target, ...position }, obstacle))) continue;
      const d = (position.x - target.x) ** 2 + (position.y - target.y) ** 2;
      if (d < distance) { best = position; distance = d; }
    }
  }
  return best;
}

export function snapDesktopPosition(position: Position, width: number, height: number, containerWidth: number, containerHeight: number): Position {
  return findGridPosition({ ...position, width, height }, [], containerWidth, containerHeight) ?? { x: GRID_LEFT, y: GRID_TOP };
}

export function resolveNonOverlappingPosition(
  target: Rect, obstacles: Rect[], width: number, height: number, fallback?: Position
): Position {
  return findGridPosition(target, obstacles, width, height) ?? fallback ?? { x: GRID_LEFT, y: GRID_TOP };
}
