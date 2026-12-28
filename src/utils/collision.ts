import type { Position } from "@/types/desktop";

export const TILE_SIZE = 88;
export const TILE_GAP = 12;
export const TILE_PITCH = TILE_SIZE + TILE_GAP;
export const GRID_LEFT = 16;
export const GRID_TOP = 48;
export const DESKTOP_BOTTOM_INSET = 76;
export const DESKTOP_RIGHT_INSET = GRID_LEFT;
export const VIEWPORT_PADDING = GRID_LEFT;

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

export type TileSpan = 1 | 2;
export type TileItem = { id: string; position: Position; span: TileSpan };

/** Reserve every cell covered by each item before choosing a free origin. */
export function availableTile(target: Position, span: TileSpan, occupied: TileItem[], viewportWidth: number, viewportHeight: number): Position {
  const targetX = Number.isFinite(target.x) ? target.x : GRID_LEFT;
  const targetY = Number.isFinite(target.y) ? target.y : GRID_TOP;
  target = { x: targetX, y: targetY };
  const columns = Math.max(2, Math.floor((viewportWidth - GRID_LEFT * 2 + TILE_GAP) / TILE_PITCH));
  const cells = new Set<string>();
  let lastRow = 0;
  for (const item of occupied) {
    const col = Math.round((item.position.x - GRID_LEFT) / TILE_PITCH);
    const row = Math.round((item.position.y - GRID_TOP) / TILE_PITCH);
    lastRow = Math.max(lastRow, row + item.span);
    for (let y = row; y < row + item.span; y++)
      for (let x = col; x < col + item.span; x++) cells.add(`${x},${y}`);
  }
  const visibleRows = Math.floor((viewportHeight - GRID_TOP - DESKTOP_BOTTOM_INSET + TILE_GAP) / TILE_PITCH);
  const rows = Math.max(visibleRows, lastRow + span);
  let best: Position = { x: GRID_LEFT, y: GRID_TOP };
  let distance = Infinity;
  for (let row = 0; row <= rows - span; row++) {
    for (let col = 0; col <= columns - span; col++) {
      let free = true;
      for (let y = row; y < row + span; y++)
        for (let x = col; x < col + span; x++) if (cells.has(`${x},${y}`)) free = false;
      if (!free) continue;
      const position = { x: GRID_LEFT + col * TILE_PITCH, y: GRID_TOP + row * TILE_PITCH };
      const d = (position.x - target.x) ** 2 + (position.y - target.y) ** 2;
      if (distance === Infinity || d < distance) { best = position; distance = d; }
    }
  }
  return best;
}

export function snapDesktopPosition(position: Position, width: number, height: number, containerWidth: number, containerHeight: number): Position {
  const span = Math.max(width, height) > TILE_SIZE ? 2 : 1;
  void containerHeight;
  return availableTile(position, span, [], containerWidth, 0);
}
