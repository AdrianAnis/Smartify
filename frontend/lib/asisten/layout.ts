export const ASISTEN_WIDTH_STORAGE_KEY = "smartify-asisten-width";
export const ASISTEN_DEFAULT_WIDTH = 400;
export const ASISTEN_MIN_WIDTH = 320;
export const ASISTEN_MAX_WIDTH = 640;
export const ASISTEN_MAX_VIEWPORT_SHARE = 0.4;
export const ASISTEN_KEYBOARD_STEP = 16;

export function clampAsistenWidth(width: number, viewportWidth: number) {
  const max = Math.max(ASISTEN_MIN_WIDTH, Math.min(ASISTEN_MAX_WIDTH, viewportWidth * ASISTEN_MAX_VIEWPORT_SHARE));
  return Math.min(max, Math.max(ASISTEN_MIN_WIDTH, width));
}
