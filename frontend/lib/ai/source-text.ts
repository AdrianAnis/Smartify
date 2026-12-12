export const MAX_SOURCE_TEXT_CHARS = 60_000;
const MIN_TEXT_CHARS = 200;

export class SourceTextError extends Error {}

export function toSourceText(raw: string, tooShortMessage: string): string {
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (normalized.length < MIN_TEXT_CHARS) throw new SourceTextError(tooShortMessage);
  return normalized.slice(0, MAX_SOURCE_TEXT_CHARS);
}
