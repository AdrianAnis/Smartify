const QUIZ_PATHS = [
  /^\/quiz\/([0-9a-f-]{36})(?:\/|$)/i,
  /^\/dashboard\/(?:kisi-kisi|remedial|pemeriksaan-kertas)\/([0-9a-f-]{36})(?:\/|$)/i,
];

export function quizIdFromPath(pathname: string): string | null {
  for (const pattern of QUIZ_PATHS) {
    const match = pattern.exec(pathname);
    if (match) return match[1].toLowerCase();
  }
  return null;
}
