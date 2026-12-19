export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CropCorner = "nw" | "ne" | "sw" | "se";

export type Rotation = 0 | 90 | 180 | 270;

export function nextRotation(rotation: Rotation): Rotation {
  return ((rotation + 90) % 360) as Rotation;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };
export const MIN_CROP_SIZE = 0.12;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function moveCrop(rect: CropRect, dx: number, dy: number): CropRect {
  return {
    ...rect,
    x: clamp(rect.x + dx, 0, 1 - rect.width),
    y: clamp(rect.y + dy, 0, 1 - rect.height),
  };
}

export function resizeCrop(rect: CropRect, corner: CropCorner, dx: number, dy: number): CropRect {
  const movesLeft = corner === "nw" || corner === "sw";
  const movesTop = corner === "nw" || corner === "ne";

  const left = movesLeft ? clamp(rect.x + dx, 0, rect.x + rect.width - MIN_CROP_SIZE) : rect.x;
  const right = movesLeft ? rect.x + rect.width : clamp(rect.x + rect.width + dx, rect.x + MIN_CROP_SIZE, 1);
  const top = movesTop ? clamp(rect.y + dy, 0, rect.y + rect.height - MIN_CROP_SIZE) : rect.y;
  const bottom = movesTop ? rect.y + rect.height : clamp(rect.y + rect.height + dy, rect.y + MIN_CROP_SIZE, 1);

  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function isFullCrop(rect: CropRect) {
  return rect.x <= 0.001 && rect.y <= 0.001 && rect.width >= 0.998 && rect.height >= 0.998;
}
