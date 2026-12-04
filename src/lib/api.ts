export type RecordData = Record<string, any>;
export type ApiResult<T> = {
  data: T;
  meta?: RecordData;
  status: number;
  pending: boolean;
};
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public fields?: RecordData,
    public retryAfter?: string | null,
    public details?: RecordData,
  ) {
    super(message);
  }
}
// Keep browser requests same-origin, including when an old public API URL is configured.
export const API_BASE = "/api/backend";
const IMAGE_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN || "https://makanan.fronli.my.id";
export function imageUrl(value?: string | null) {
  if (!value) return "";
  try {
    const url = new URL(value, new URL(IMAGE_ORIGIN).origin);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}
export async function api<T = RecordData>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResult<T>> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new ApiError(
      "Tidak dapat terhubung ke server. Periksa koneksi dan coba lagi.",
      0,
    );
  }
  const body =
    response.status === 204
      ? null
      : await response.json().catch(() => {
          throw new ApiError(
            "Respons server tidak dapat dibaca. Coba lagi nanti.",
            response.status,
          );
        });
  const pending =
    response.status === 202 &&
    (body?.error?.code === "PAYMENT_INITIALIZING" ||
      body?.code === "PAYMENT_INITIALIZING");
  if (
    !response.ok ||
    (body?.success === false && !pending) ||
    (body?.error && !pending)
  ) {
    const error = body?.error || body || {};
    throw new ApiError(
      error.message || `Permintaan gagal (${response.status})`,
      response.status,
      error.code,
      error.fields || error.errors,
      response.headers.get("Retry-After"),
      error.details || error,
    );
  }
  return {
    data: (body?.data !== undefined ? body.data : body) as T,
    meta: body?.meta,
    status: response.status,
    pending,
  };
}
export async function apiAllPages<T>(
  path: string,
  options: RequestInit,
): Promise<ApiResult<T>> {
  const first = await api<unknown[]>(path, options);
  const rows = [...first.data];
  const [route, query] = path.split("?");
  const params = new URLSearchParams(query);
  const totalPages = Number(first.meta?.total_pages ?? 1);
  if (!Number.isSafeInteger(totalPages)) return { ...first, data: rows as T };
  for (let page = 2; page <= totalPages; page++) {
    options.signal?.throwIfAborted();
    params.set("page", String(page));
    const response = await api<unknown[]>(`${route}?${params}`, options);
    rows.push(...response.data);
  }
  return { ...first, data: rows as T };
}

export function send<T = RecordData>(
  path: string,
  body: unknown,
  method = "POST",
  headers?: HeadersInit,
) {
  return api<T>(path, { method, body: JSON.stringify(body), headers });
}
export const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export function retryAfterMs(value?: string | null, now = Date.now()): number {
  if (!value) return 0;
  const seconds = Number(value);
  return Number.isFinite(seconds)
    ? Math.max(0, seconds * 1000)
    : Math.max(0, Date.parse(value) - now) || 0;
}
