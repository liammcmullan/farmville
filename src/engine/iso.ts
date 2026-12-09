// Isometric projection helpers (2:1 diamond tiles, classic FarmVille look)

export const TILE_W = 112;
export const TILE_H = 56;
export const HALF_W = TILE_W / 2;
export const HALF_H = TILE_H / 2;

export interface Camera {
  /** World-space pixel offset at center of viewport */
  x: number;
  y: number;
  zoom: number;
}

/** Convert grid coordinates (gx, gy) to world pixel coordinates (center of tile) */
export function gridToWorld(gx: number, gy: number): { x: number; y: number } {
  return {
    x: (gx - gy) * HALF_W,
    y: (gx + gy) * HALF_H,
  };
}

/** Convert world pixel coordinates to screen pixel coordinates */
export function worldToScreen(
  wx: number,
  wy: number,
  camera: Camera,
  viewW: number,
  viewH: number,
): { x: number; y: number } {
  return {
    x: (wx - camera.x) * camera.zoom + viewW / 2,
    y: (wy - camera.y) * camera.zoom + viewH / 2,
  };
}

/** Convert screen pixel coordinates to floating-point grid coordinates */
export function screenToGrid(
  sx: number,
  sy: number,
  camera: Camera,
  viewW: number,
  viewH: number,
): { x: number; y: number } {
  const wx = (sx - viewW / 2) / camera.zoom + camera.x;
  const wy = (sy - viewH / 2) / camera.zoom + camera.y;
  const gx = (wx / HALF_W + wy / HALF_H) / 2;
  const gy = (wy / HALF_H - wx / HALF_W) / 2;
  return { x: gx, y: gy };
}

/** Trace a diamond tile path centered at (cx, cy) */
export function traceTileDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  inset = 0,
): void {
  const hw = HALF_W - inset;
  const hh = HALF_H - inset * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
}
