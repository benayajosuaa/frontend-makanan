"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, RecordData, imageUrl } from "@/lib/api";
export function useApi<T = RecordData>(path: string) {
  const [result, setResult] = useState<{
    path: string;
    data: T;
    meta?: RecordData;
  } | null>(null);
  const [error, setError] = useState<unknown>(),
    [loading, setLoading] = useState(true);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(undefined);
    try {
      const response = await api<T>(path, { signal: controller.signal });
      if (!controller.signal.aborted)
        setResult({ path, data: response.data, meta: response.meta });
    } catch (e) {
      if (!controller.signal.aborted) setError(e);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    void refresh();
    return () => request.current?.abort();
  }, [refresh]);
  return {
    data: result?.path === path ? result.data : null,
    meta: result?.path === path ? result.meta : undefined,
    error,
    loading,
    refresh,
  };
}
export function ErrorMessage({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="rounded border border-red-700 p-3 text-red-800"
    >
      {error instanceof Error
        ? error.message
        : "Tidak dapat memuat data. Periksa koneksi Anda."}
      {error instanceof ApiError && (
        <>
          <p>{error.code}</p>
          {Object.entries(error.fields || {}).map(([field, messages]) => (
            <p key={field}>
              {field}: {String(messages)}
            </p>
          ))}
          {(error.details?.attempts_remaining !== undefined ||
            error.details?.remaining_attempts !== undefined) && (
            <p>
              Percobaan tersisa:{" "}
              {error.details?.attempts_remaining ??
                error.details?.remaining_attempts}
            </p>
          )}
          {error.retryAfter && <p>Coba kembali setelah {error.retryAfter}.</p>}
        </>
      )}
    </div>
  );
}
function ApiImageContent({
  image,
  fallback = "",
}: {
  image?: RecordData | null;
  fallback?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl(image?.url);
  return src && !failed ? (
    <img
      src={src}
      alt={image?.alt || fallback}
      onError={() => setFailed(true)}
      className="w-full max-h-96 object-cover rounded-2xl"
    />
  ) : (
    <div className="rounded-2xl bg-stone-200 p-8">Gambar belum tersedia</div>
  );
}
export function Pager({
  page,
  meta,
  onChange,
}: {
  page: number;
  meta?: RecordData;
  onChange: (p: number) => void;
}) {
  return (
    <nav className="api-pagination" aria-label="Navigasi halaman">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <span aria-hidden="true">←</span> Sebelumnya
      </button>
      <span className="api-pagination-current" aria-live="polite">
        Halaman {page}
      </span>
      <button
        disabled={
          !meta ||
          page >= (meta.total_pages || Math.ceil(meta.total / meta.per_page))
        }
        onClick={() => onChange(page + 1)}
      >
        Berikutnya <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}

export function ApiImage(props: {
  image?: RecordData | null;
  fallback?: string;
}) {
  return <ApiImageContent key={props.image?.url || "none"} {...props} />;
}
