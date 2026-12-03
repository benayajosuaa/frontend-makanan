"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, RecordData, ApiError } from "@/lib/api";
import { ErrorMessage } from "./common";
const Session = createContext<{
  user: RecordData | null;
  loading: boolean;
  error: unknown;
  refresh: () => Promise<RecordData | null>;
}>({ user: null, loading: true, error: null, refresh: async () => null });
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<RecordData | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<unknown>(null);
  const request = useRef<AbortController | null>(null);
  const refresh = useCallback(async (): Promise<RecordData | null> => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    try {
      const r = await api("/auth/me", { signal: controller.signal });
      if (controller.signal.aborted) return null;
      const current = r.data?.user || r.data;
      setUser(current);
      return current;
    } catch (e) {
      if (!controller.signal.aborted) {
        setUser(null);
        if (!(e instanceof ApiError && e.status === 401)) setError(e);
      }
      return null;
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void refresh();
    return () => request.current?.abort();
  }, [refresh]);
  return (
    <Session.Provider value={{ user, loading, error, refresh }}>
      {children}
    </Session.Provider>
  );
}
export const useSession = () => useContext(Session);
export function Guard({
  children,
  admin = false,
}: {
  children: React.ReactNode;
  admin?: boolean;
}) {
  const s = useSession();
  if (s.loading) return <p>Memeriksa sesi…</p>;
  if (s.error) return <ErrorMessage error={s.error} />;
  if (!s.user)
    return (
      <a
        href="/login"
        onClick={(e) => {
          e.preventDefault();
          window.location.assign(
            `/login?next=${encodeURIComponent(window.location.pathname)}`,
          );
        }}
      >
        Masuk untuk melanjutkan
      </a>
    );
  if (
    admin
      ? s.user.role !== "admin"
      : !["client", "customer"].includes(s.user.role)
  )
    return <p>Akun ini tidak memiliki akses.</p>;
  return <>{children}</>;
}
export function LogoutButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const session = useSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  async function logout() {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await api("/auth/logout", { method: "POST" });
      await session.refresh();
      router.replace("/");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={busy}
        onClick={logout}
      >
        {children}
      </button>
      <ErrorMessage error={error} />
    </>
  );
}

export function NavbarAccount({ className }: { className: string }) {
  const { user } = useSession();
  if (!user)
    return (
      <Link href="/login" className={className}>
        Masuk / Daftar
      </Link>
    );
  return (
    <div className="flex flex-wrap items-center gap-3 max-sm:gap-2">
      <Link
        href={user.role === "admin" ? "/dashboard" : "/pesanan"}
        className={className}
      >
        <span className="max-w-28 truncate max-sm:max-w-14">{user.name}</span>
      </Link>
      <LogoutButton className={className}>Keluar</LogoutButton>
    </div>
  );
}
