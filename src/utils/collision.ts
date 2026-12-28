import { Position, Rect } from "@/types/desktop";

export const VIEWPORT_PADDING = 6;
export const TOP_BAR_HEIGHT = 36;
export const COLLISION_GAP = 12;
export const DESKTOP_RIGHT_INSET = 20;
export const DESKTOP_BOTTOM_INSET = 76;

/** Read the other desktop items in the same coordinate space as their positions. */
export function desktopObstacles(element: HTMLElement, excludeId: string | string[]): Rect[] {
  const desktop = element.closest<HTMLElement>("[data-desktop-surface]");
  if (!desktop) return [];
  const origin = desktop.getBoundingClientRect();
  return Array.from(desktop.querySelectorAll<HTMLElement>("[data-desktop-item]"))
    .filter((item) => !(Array.isArray(excludeId) ? excludeId : [excludeId]).includes(item.dataset.desktopItem ?? ""))
    .map((item) => {
      const rect = item.getBoundingClientRect();
      return { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height };
    });
}

export function snapDesktopPosition(
  position: Position, width: number, height: number, containerWidth: number, containerHeight: number
): Position {
  const right = Math.max(VIEWPORT_PADDING, containerWidth - width - DESKTOP_RIGHT_INSET);
  const column = Math.max(0, Math.round((right - position.x) / (width + 16)));
  const row = Math.max(0, Math.round((position.y - 48) / (height + 8)));
  return clampToBounds(right - column * (width + 16), 48 + row * (height + 8),
    width, height, containerWidth, containerHeight);
}

/**
 * Clamps a rectangular desktop item inside the container boundaries.
 * Guarantees that the entire item (icon + label + padding) stays inside the viewport
 * and below the top menu bar.
 */
export function clampToBounds(
  x: number,
  y: number,
  width: number,
  height: number,
  containerWidth: number,
  containerHeight: number,
  padding = VIEWPORT_PADDING
): Position {
  const minX = padding;
  const minY = padding + TOP_BAR_HEIGHT;
  const maxX = Math.max(minX, containerWidth - width - padding);
  const maxY = Math.max(minY, containerHeight - height - DESKTOP_BOTTOM_INSET);

  return {
    x: Math.min(Math.max(x, minX), maxX),
    y: Math.min(Math.max(y, minY), maxY),
  };
}

/**
 * Checks if two bounding boxes overlap, including an optional buffer gap.
 */
export function checkOverlap(rectA: Rect, rectB: Rect, gap = COLLISION_GAP): boolean {
  return (
    rectA.x < rectB.x + rectB.width + gap &&
    rectA.x + rectA.width + gap > rectB.x &&
    rectA.y < rectB.y + rectB.height + gap &&
    rectA.y + rectA.height + gap > rectB.y
  );
}

/**
 * Checks if a target rectangle collides with any other rectangles in the list.
 */
export function hasAnyCollision(target: Rect, obstacles: Rect[], gap = COLLISION_GAP): boolean {
  return obstacles.some((obstacle) => checkOverlap(target, obstacle, gap));
}

/**
 * Finds the nearest non-overlapping position if a collision occurs.
 * If no non-overlapping position is found nearby, falls back to fallbackPos or clamped position.
 */
export function resolveNonOverlappingPosition(
  target: Rect,
  obstacles: Rect[],
  containerWidth: number,
  containerHeight: number,
  fallbackPos?: Position,
  padding = VIEWPORT_PADDING
): Position {
  const clamped = clampToBounds(
    target.x,
    target.y,
    target.width,
    target.height,
    containerWidth,
    containerHeight,
    padding
  );

  const testRect: Rect = { ...target, ...clamped };

  if (!hasAnyCollision(testRect, obstacles)) {
    return clamped;
  }

  // Try the edges of occupied rectangles and the viewport first. This also
  // finds free space beyond the local spiral on large desktops.
  const xs = [clamped.x, padding, containerWidth - target.width - padding,
    ...obstacles.flatMap((r) => [r.x - target.width - COLLISION_GAP, r.x + r.width + COLLISION_GAP])];
  const ys = [clamped.y, padding + TOP_BAR_HEIGHT, containerHeight - target.height - DESKTOP_BOTTOM_INSET,
    ...obstacles.flatMap((r) => [r.y - target.height - COLLISION_GAP, r.y + r.height + COLLISION_GAP])];
  const candidates = xs.flatMap((x) => ys.map((y) =>
    clampToBounds(x, y, target.width, target.height, containerWidth, containerHeight, padding)));
  candidates.sort((a, b) => Math.hypot(a.x - clamped.x, a.y - clamped.y) -
    Math.hypot(b.x - clamped.x, b.y - clamped.y));
  const free = candidates.find((p) => !hasAnyCollision({ ...target, ...p }, obstacles));
  if (free) return free;

  // If there is a collision, search in concentric spirals for the nearest free position
  const step = 16;
  const maxSearchRadius = 300;

  for (let r = step; r <= maxSearchRadius; r += step) {
    const angleSteps = Math.max(8, Math.floor((2 * Math.PI * r) / step));
    for (let i = 0; i < angleSteps; i++) {
      const angle = (i * 2 * Math.PI) / angleSteps;
      const candidateX = clamped.x + Math.round(r * Math.cos(angle));
      const candidateY = clamped.y + Math.round(r * Math.sin(angle));

      const candidateClamped = clampToBounds(
        candidateX,
        candidateY,
        target.width,
        target.height,
        containerWidth,
        containerHeight,
        padding
      );

      const candidateRect: Rect = {
        x: candidateClamped.x,
        y: candidateClamped.y,
        width: target.width,
        height: target.height,
      };

      if (!hasAnyCollision(candidateRect, obstacles)) {
        return candidateClamped;
      }
    }
  }

  // Fallback to previous position or clamped position
  return fallbackPos || clamped;
}
