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

const STATUS_MESSAGES: Record<number, string> = {
  400: "Data yang dikirim belum sesuai. Periksa lagi isiannya.",
  401: "Sesi kamu sudah berakhir. Silakan masuk lagi.",
  403: "Kamu tidak punya akses ke data ini.",
  404: "Data atau layanan yang diminta tidak ditemukan.",
  408: "Server terlalu lama merespons. Coba lagi.",
  413: "File atau data yang dikirim terlalu besar.",
  429: "Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi.",
};

function statusMessage(status: number) {
  if (STATUS_MESSAGES[status]) return STATUS_MESSAGES[status];
  if (status >= 500) return "Server sedang bermasalah. Coba lagi beberapa saat lagi.";
  if (status >= 200 && status < 300) return "Balasan server tidak dikenali. Muat ulang halaman, lalu coba lagi.";
  return "Permintaan belum berhasil. Coba lagi.";
}

export async function readJson(res: Response): ReturnType<Response["json"]> {
  try {
    return await res.json();
  } catch {
    throw new ApiError(statusMessage(res.status), res.status, null);
  }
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
