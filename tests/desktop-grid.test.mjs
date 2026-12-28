import test from "node:test";
import assert from "node:assert/strict";
import { availableTile, GRID_LEFT, GRID_TOP, TILE_PITCH } from "../src/utils/collision.ts";

function assertExclusive(items) {
  const occupied = new Set();
  for (const { position, span } of items) {
    const col = (position.x - GRID_LEFT) / TILE_PITCH;
    const row = (position.y - GRID_TOP) / TILE_PITCH;
    assert.ok(Number.isInteger(col) && Number.isInteger(row));
    for (let y = row; y < row + span; y++) {
      for (let x = col; x < col + span; x++) {
        const cell = `${x},${y}`;
        assert.ok(!occupied.has(cell), `Shared tile ${cell}`);
        occupied.add(cell);
      }
    }
  }
}

test("folders cannot occupy any of a widget's four tiles", () => {
  const widget = { id: "widget", span: 2, position: { x: GRID_LEFT, y: GRID_TOP } };
  const items = [widget];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const target = { x: GRID_LEFT + col * TILE_PITCH, y: GRID_TOP + row * TILE_PITCH };
      items.push({ id: `folder-${row}-${col}`, span: 1, position: availableTile(target, 1, items, 460, 730) });
      assertExclusive(items);
    }
  }
});

test("invalid saved coordinates still allocate a free tile", () => {
  const widget = { id: "widget", span: 2, position: { x: GRID_LEFT, y: GRID_TOP } };
  const position = availableTile({ x: NaN, y: Infinity }, 1, [widget], 460, 730);
  assertExclusive([widget, { id: "folder", span: 1, position }]);
});

test("widgets avoid folders and other widgets through moves and resizing", () => {
  let items = [];
  for (let i = 0; i < 30; i++) {
    const span = i % 3 === 0 ? 2 : 1;
    items.push({ id: String(i), span, position: availableTile({ x: 16, y: 48 }, span, items, 460, 730) });
    assertExclusive(items);
  }
  for (const width of [320, 900, 240]) {
    const placed = [];
    for (const item of items) placed.push({ ...item, position: availableTile(item.position, item.span, placed, width, 500) });
    items = placed;
    assertExclusive(items);
    for (const item of [...items]) {
      const others = items.filter((other) => other.id !== item.id);
      item.position = availableTile({ x: 16, y: 48 }, item.span, others, width, 500);
      assertExclusive(items);
    }
  }
});
