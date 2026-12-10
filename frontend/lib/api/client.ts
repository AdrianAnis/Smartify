export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
  ) {
    super(message);
  }
}

function readRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

export async function requestJson<T>(url: string, init?: RequestInit, fallback = "Permintaan belum berhasil"): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError("Koneksi terputus. Periksa internet, lalu coba lagi.", 0, null);
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const record = readRecord(data);
    throw new ApiError(
      typeof record.error === "string" ? record.error : fallback,
      res.status,
      typeof record.code === "string" ? record.code : null,
    );
  }
  return data as T;
}

export function postJson<T>(url: string, body: unknown, fallback?: string) {
  return requestJson<T>(
    url,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    fallback,
  );
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}
