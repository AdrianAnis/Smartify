export function normalizeName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function dedupeNames(names: string[]) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const nama = raw.trim().replace(/\s+/g, " ");
    const key = normalizeName(nama);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(nama);
  }
  return result;
}
