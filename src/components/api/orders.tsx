"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, send, RecordData, rupiah, imageUrl, ApiError } from "@/lib/api";
import { ErrorMessage, Pager, useApi } from "./common";
import { lilita, patrick } from "@/components/font/font";
import { Guard, useSession } from "./session";
import NavigationBar from "@/components/navbar";
import { QRCodeSVG } from "qrcode.react";
import {
  orderAttempt,
  canShowPickup,
  nextAdminStatus,
} from "@/lib/order-state";
export function Cart() {
  return (
    <div className="customer-cart-page">
      <NavigationBar />
      <div className="customer-checkout-stage">
        <Checkout />
      </div>
    </div>
  );
}
function Checkout() {
  const { user, loading: checkingSession } = useSession();
  const canCheckout =
    !checkingSession && Boolean(user && ["client", "customer"].includes(user.role));
  const router = useRouter(),
    [items, setItems] = useState<RecordData[]>([]),
    [quote, setQuote] = useState<RecordData | null>(null),
    [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false);
  const attempt = useRef<{ payload: string; key: string } | null>(null),
    locked = useRef(false);
  useEffect(() => {
    try {
      attempt.current = JSON.parse(
        sessionStorage.getItem("makanan-order-attempt") || "null",
      );
    } catch {
      /* A fresh key will be used if storage is unavailable. */
    }
  }, []);
  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem("makanan-cart") || "[]"));
    } catch {
      setError(new Error("Keranjang tidak dapat dibaca."));
    }
    setReady(true);
  }, []);
  function update(next: RecordData[]) {
    setItems(next);
    setQuote(null);
    localStorage.setItem("makanan-cart", JSON.stringify(next));
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canCheckout || locked.current || !items.length) return;
    locked.current = true;
    setBusy(true);
    setError(undefined);
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const orderItems = items.map(item => ({
      menu_id: item.menu_id,
      quantity: item.quantity,
      notes: item.notes || "",
    }));
    const payload = JSON.stringify({ ...form, items: orderItems });
    try {
      if (attempt.current?.payload !== payload) {
        const latest = (await send("/orders/quote", {items: orderItems})).data;
        if (!quote || quote.total !== latest.total || quote.subtotal !== latest.subtotal) {
          setQuote(latest);
          return;
        }
        attempt.current = orderAttempt(payload, attempt.current, () =>
          crypto.randomUUID(),
        );
        sessionStorage.setItem(
          "makanan-order-attempt",
          JSON.stringify(attempt.current),
        );
      }
      const r = await send("/orders", JSON.parse(payload), "POST", {
        "Idempotency-Key": attempt.current.key,
      });
      sessionStorage.removeItem("makanan-order-attempt");
      localStorage.removeItem("makanan-cart");
      router.push(`/pesanan/${encodeURIComponent(r.data.id)}`);
    } catch (e) {
      setError(e);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <main className="api-shell">
      <h1>Keranjang & Checkout</h1>
      <Link
        href="/pesanan"
        className="inline-flex min-h-11 items-center gap-2 justify-self-center rounded-xl border border-[#714521] px-4 py-2 text-center hover:bg-[#f9ead4] focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        Lihat riwayat makananmu <span aria-hidden="true">→</span>
      </Link>
      <ErrorMessage error={error} />
      {!ready ? (
        <p>Memuat…</p>
      ) : !items.length ? (
        <p className="text-center">
          Keranjang kosong. <Link href="/menu" className="underline underline-offset-4">Pilih menu</Link>
        </p>
      ) : (
        <form onSubmit={submit} className="grid gap-5">
          {items.map((item, i) => (
            <div className="api-card" key={item.menu_id}>
              <h2>{item.name}</h2>
              <label>
                Jumlah
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={item.quantity}
                  required
                  disabled={busy}
                  onChange={(e) =>
                    update(
                      items.map((v, j) =>
                        j === i
                          ? { ...v, quantity: Number(e.target.value) }
                          : v,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Catatan item
                <input
                  maxLength={300}
                  value={item.notes || ""}
                  disabled={busy}
                  onChange={(e) =>
                    update(
                      items.map((v, j) =>
                        j === i ? { ...v, notes: e.target.value } : v,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => update(items.filter((_, j) => j !== i))}
              >
                Hapus
              </button>
            </div>
          ))}
          <Guard>
            <label>
              Nama pengambil
              <input
                name="customer_name"
                required
                maxLength={150}
                disabled={busy}
                onChange={() => setQuote(null)}
              />
            </label>
            <label>
              Telepon
              <input
                name="customer_phone"
                type="tel"
                required
                pattern="\+?[0-9]{8,15}"
                disabled={busy}
                onChange={() => setQuote(null)}
              />
            </label>
            <label>
              Catatan pesanan
              <textarea
                name="notes"
                maxLength={1000}
                disabled={busy}
                onChange={() => setQuote(null)}
              />
            </label>
            {quote && <PriceSummary order={quote} />}
            <button type="submit" className="checkout-submit" disabled={busy}>
              {busy
                ? "Memproses…"
                : quote
                  ? "Konfirmasi & buat pesanan"
                  : "Periksa harga resmi"}
            </button>
          </Guard>
        </form>
      )}
    </main>
  );
}
function PriceSummary({ order }: { order: RecordData }) {
  return (
    <div className="api-card">
      {order.items?.map((i: RecordData, n: number) => (
        <p key={i.id || n}>
          {i.menu_name} × {i.quantity}: {rupiah(i.line_total)}
        </p>
      ))}
      <p>Subtotal: {rupiah(order.subtotal)}</p>
      <p>Pajak: {rupiah(order.tax_amount)}</p>
      <p>Biaya layanan: {rupiah(order.service_fee)}</p>
      <strong>Total: {rupiah(order.total)}</strong>
    </div>
  );
}
const orderStatusLabels: Record<string, string> = {
  awaiting_payment: "Menunggu pembayaran",
  paid: "Sudah dibayar",
  preparing: "Sedang disiapkan",
  ready: "Siap diambil",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
};

const paymentStatusLabels: Record<string, string> = {
  unpaid: "Belum lunas",
  pending: "Pembayaran tertunda",
  paid: "Lunas",
  failed: "Pembayaran gagal",
  expired: "Pembayaran kedaluwarsa",
  cancelled: "Pembayaran dibatalkan",
  partially_refunded: "Dikembalikan sebagian",
  refunded: "Dana dikembalikan",
  disputed: "Pembayaran disengketakan",
};

function canCompleteOrder(order: RecordData) {
  return (
    order.order_status === "ready" &&
    order.payment_status === "paid" &&
    !order.requires_review
  );
}

export function OrderList({ admin = false }: { admin?: boolean }) {
  const [page, setPage] = useState(1),
    [status, setStatus] = useState(""),
    [payment, setPayment] = useState(""),
    [q, setQ] = useState(""),
    [review, setReview] = useState("");
  const params = new URLSearchParams({
    page: String(admin ? 1 : page),
    per_page: admin ? "100" : "20",
    ...(status ? { order_status: status } : {}),
    ...(payment ? { payment_status: payment } : {}),
    ...(q ? { q } : {}),
    ...(admin && review ? { requires_review: review } : {}),
  });
  const r = useApi<RecordData[]>(`${admin ? "/admin" : ""}/orders?${params}`, admin);
  return (
    <Guard admin={admin}>
      <main className={admin ? `admin-orders-panel ${patrick.className}` : "api-shell"}>
        <h1 className={admin ? `${lilita.className} admin-orders-title` : undefined}>
          {admin ? "Kelola Pesanan" : "Pesanan Saya"}
        </h1>
        <div className={admin ? "admin-orders-filters" : "customer-orders-filters"}>
          {admin && (
            <label>
              Cari
              <input
                type="search"
                placeholder="Nomor atau nama pemesan"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </label>
          )}
          {admin && (
            <label>
              Perlu pemeriksaan
              <select
                value={review}
                onChange={(e) => {
                  setReview(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua</option>
                <option value="true">Ya</option>
                <option value="false">Tidak</option>
              </select>
            </label>
          )}
          <label>
            Status pesanan
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua</option>
              {[
                "awaiting_payment",
                "paid",
                "preparing",
                "ready",
                "completed",
                "cancelled",
                "expired",
              ].map((v) => (
                <option key={v} value={v}>{admin ? orderStatusLabels[v] : v}</option>
              ))}
            </select>
          </label>
          <label>
            Pembayaran
            <select
              value={payment}
              onChange={(e) => {
                setPayment(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua</option>
              {[
                "unpaid",
                "pending",
                "paid",
                "failed",
                "expired",
                "cancelled",
                "partially_refunded",
                "refunded",
                "disputed",
              ].map((v) => (
                <option key={v} value={v}>{admin ? paymentStatusLabels[v] : v}</option>
              ))}
            </select>
          </label>
        </div>
        {admin && (
          <h2 className={`${lilita.className} admin-orders-list-heading`}>
            Daftar Pesanan
          </h2>
        )}
        <ErrorMessage error={r.error} />
        {r.loading ? (
          <p>Memuat…</p>
        ) : !r.error && !r.data?.length ? (
          <p>Belum ada pesanan.</p>
        ) : (
          r.data?.map((order) => (
            <article
              className="my-4 min-w-0 overflow-hidden rounded-2xl border border-[#bc9576] bg-[#f9ead4] text-[#714521]"
              key={order.id}
            >
              <Link
                href={`${admin ? "/admin-orders" : "/pesanan"}/${encodeURIComponent(order.id)}`}
                className="flex w-full items-center justify-between gap-3 border-b border-[#bc9576] bg-[#eed9bd] px-4 py-3 font-semibold hover:bg-[#e6cbaa] hover:underline focus-visible:outline-2 focus-visible:-outline-offset-4 sm:px-6"
              >
                <span className="min-w-0 wrap-anywhere">{order.order_number}</span>
                <span aria-hidden="true">→</span>
              </Link>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                <div className="space-y-1">
                  <p>
                    {admin
                      ? `${orderStatusLabels[order.order_status] ?? order.order_status} · ${paymentStatusLabels[order.payment_status] ?? order.payment_status}`
                      : `${order.order_status} / ${order.payment_status}`}
                  </p>
                  <p>{rupiah(order.total)}</p>
                </div>
                {admin && canCompleteOrder(order) && (
                <Link
                  href={`/admin-orders/${encodeURIComponent(order.id)}`}
                  className="rounded-lg border border-[#714521] bg-[#fff5e7] px-3 py-1 hover:bg-[#eed9bd] focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  Masukkan kode
                </Link>
              )}
            </div>
          </article>
        ))
      )}
      {!admin && <Pager page={page} meta={r.meta} onChange={setPage} />}
    </main>
  </Guard>
);
}
export function OrderDetail({
id,
admin = false,
}: {
id: string;
admin?: boolean;
}) {
return (
  <Guard admin={admin}>
    <Detail key={`${admin}:${id}`} id={id} admin={admin} />
  </Guard>
);
}
function Detail({ id, admin }: { id: string; admin: boolean }) {
const base = `${admin ? "/admin" : ""}/orders/${encodeURIComponent(id)}`,
  r = useApi(base),
  [error, setError] = useState<unknown>(),
  [busy, setBusy] = useState(false),
  [payment, setPayment] = useState<RecordData | null>(null),
  [code, setCode] = useState(""),
  [message, setMessage] = useState("");

const active = useRef(false),
  paymentKey = useRef("");
useEffect(() => {
  const storageKey = `makanan-payment-key:${id}`;
  try {
    paymentKey.current =
      sessionStorage.getItem(storageKey) || crypto.randomUUID();
    sessionStorage.setItem(storageKey, paymentKey.current);
  } catch {
    paymentKey.current = crypto.randomUUID();
  }
}, [id]);
const order = r.data;
const pickupAllowed = Boolean(
  order && canShowPickup(order as import("@/lib/order-state").OrderState),
);
const canPay =
  order?.order_status === "awaiting_payment" &&
  ["unpaid", "pending"].includes(order?.payment_status) &&
  !order?.requires_review &&
  !order?.cancellation_pending;
const adminNext = order
  ? nextAdminStatus(order as import("@/lib/order-state").OrderState)
  : null;
useEffect(() => {
  setCode("");
  setPayment(null);
}, [id]);
useEffect(() => {
  if (order?.payment) setPayment(current => ({...current, ...order.payment}));
}, [order]);
const refresh = r.refresh;
const shouldPoll =
  !admin &&
  Boolean(order?.payment || payment) &&
  order?.order_status === "awaiting_payment" &&
  ["pending", "unpaid"].includes(order?.payment_status);
// Poll serially for at most four minutes; abort the in-flight sync on navigation.
useEffect(() => {
  if (!shouldPoll) return;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  let count = 0;
  async function poll() {
    if (controller.signal.aborted || count++ >= 24) return;
    try {
      if (!document.hidden && !active.current) {
        active.current = true;
        try {
          await api(base + "/payment/sync", {
            method: "POST",
            body: "{}",
            signal: controller.signal,
          });
          if (!controller.signal.aborted) await refresh();
        } finally {
          active.current = false;
        }
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(e);
      if (e instanceof ApiError && [401, 403, 429].includes(e.status)) return;
    }
    if (!controller.signal.aborted) timer = setTimeout(poll, 10000);
  }
  timer = setTimeout(poll, 10000);
  return () => {
    controller.abort();
    clearTimeout(timer);
  };
}, [base, shouldPoll, refresh]);
async function action(suffix: string, body: unknown = {}, method = "POST") {
  if (active.current) return;
  active.current = true;
  setBusy(true);
  setError(undefined);
  setMessage("");
  try {
    const result = await send(
      base + suffix,
      body,
      method,
      suffix === "/payment"
        ? { "Idempotency-Key": paymentKey.current }
        : undefined,
    );
    if (suffix === "/payment") {
      setPayment(result.data);
      if (result.pending || result.status === 202)
        setMessage(
          "Pembayaran sedang disiapkan. Tunggu lalu sinkronkan status.",
        );
    }
    if (suffix === "/complete" && result.data?.order_status === "completed") {
      setMessage("Kode cocok. Serah terima pesanan selesai.");
    }
    await r.refresh();
  } catch (e) {
    setError(e);
  } finally {
    active.current = false;
    setBusy(false);
  }
}
async function pickup() {
  setError(undefined);
  try {
    const result = await api(base + "/pickup-code");
    setCode(result.data.pickup_code);
  } catch (e) {
    setError(e);
  }
}
if (admin) {
  return (
    <section className={`grid w-full max-w-5xl gap-5 text-lg text-[#714521] ${patrick.className}`}>
      <Link
        href="/admin-orders"
        className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg border border-[#bc9576] px-3 hover:bg-[#f9ead4] focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span aria-hidden="true">←</span> Daftar pesanan
      </Link>
      <ErrorMessage error={r.error || error} />
      {message && (
        <p role="status" className="rounded-xl border border-[#bc9576] bg-[#f9ead4] px-4 py-3">
          {message}
        </p>
      )}
      {order ? (
        <>
          <header className="grid gap-4 rounded-2xl bg-[#714521] p-5 text-[#fff5e7] sm:p-6">
            <h1 className={`${lilita.className} wrap-anywhere text-2xl sm:text-3xl`}>
              {order.order_number}
            </h1>
            <dl className="flex flex-wrap gap-3">
              <div className="rounded-lg bg-[#f9ead4] px-3 py-2 text-[#714521]">
                <dt className="text-sm">Status pesanan</dt>
                <dd className="font-bold">
                  {orderStatusLabels[order.order_status] ?? order.order_status}
                </dd>
              </div>
              <div className="rounded-lg bg-[#eed9bd] px-3 py-2 text-[#714521]">
                <dt className="text-sm">Pembayaran</dt>
                <dd className="font-bold">
                  {paymentStatusLabels[order.payment_status] ?? order.payment_status}
                </dd>
              </div>
            </dl>
          </header>

          {(order.requires_review || order.cancellation_pending) && (
            <div className="grid gap-1 rounded-xl border border-[#bc9576] bg-[#eed9bd] px-4 py-3">
              {order.requires_review && <p>Pesanan memerlukan pemeriksaan admin.</p>}
              {order.cancellation_pending && (
                <p>Pembatalan sedang dikonfirmasi ke penyedia pembayaran.</p>
              )}
            </div>
          )}

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <section className="min-w-0 rounded-2xl border border-[#bc9576] bg-[#f9ead4] p-5">
              <h2 className={`${lilita.className} mb-4 text-xl`}>Data pengambil</h2>
              <dl className="grid gap-3 wrap-anywhere">
                <div>
                  <dt className="text-sm font-bold">Nama</dt>
                  <dd>{order.customer_name ?? order.customer?.name ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-sm font-bold">Telepon</dt>
                  <dd>{order.customer_phone || "—"}</dd>
                </div>
                {order.notes && (
                  <div>
                    <dt className="text-sm font-bold">Catatan</dt>
                    <dd className="whitespace-pre-wrap">{order.notes}</dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="min-w-0 rounded-2xl border border-[#bc9576] bg-[#f9ead4] p-5">
              <h2 className={`${lilita.className} mb-4 text-xl`}>Rincian pesanan</h2>
              <ul className="grid gap-2">
                {order.items?.map((item: RecordData, index: number) => (
                  <li key={item.id || index} className="flex flex-wrap justify-between gap-x-3 wrap-anywhere">
                    <span>{item.menu_name} × {item.quantity}</span>
                    <span className="shrink-0 tabular-nums">{rupiah(item.line_total)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 grid gap-2 border-t border-[#bc9576] pt-4">
                {[
                  ["Subtotal", order.subtotal],
                  ["Pajak", order.tax_amount],
                  ["Biaya layanan", order.service_fee],
                ].map(([label, amount]) => (
                  <div key={label} className="flex flex-wrap justify-between gap-x-3">
                    <dt>{label}</dt>
                    <dd className="tabular-nums">{rupiah(amount)}</dd>
                  </div>
                ))}
                <div className="flex flex-wrap justify-between gap-x-3 rounded-lg bg-[#eed9bd] px-3 py-2 text-xl font-bold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{rupiah(order.total)}</dd>
                </div>
              </dl>
            </section>
          </div>

          <section className="grid gap-3 rounded-2xl border border-[#bc9576] bg-[#fff5e7] p-5">
            <h2 className={`${lilita.className} text-xl`}>Kelola pesanan</h2>
            {order.provider_status && <p>Status provider: {order.provider_status}</p>}
            {order.payment_expires_at && (
              <p>
                Batas pembayaran:{" "}
                {new Date(order.payment_expires_at).toLocaleString("id-ID", {
                  timeZone: "Asia/Jakarta",
                })} WIB
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="min-h-11 rounded-lg border border-[#714521] px-4 py-2 font-bold hover:bg-[#f9ead4] disabled:opacity-55"
                disabled={busy}
                onClick={() => action("/payment/sync")}
              >
                Sinkronkan pembayaran
              </button>
              {adminNext && (
                <button
                  type="button"
                  className="min-h-11 rounded-lg bg-[#714521] px-4 py-2 font-bold text-[#fff5e7] hover:bg-[#5c371a] disabled:opacity-55"
                  disabled={busy}
                  onClick={() => action("/status", { order_status: adminNext }, "PATCH")}
                >
                  {adminNext === "preparing" ? "Mulai siapkan" : "Siap diambil"}
                </button>
              )}
            </div>

            {canCompleteOrder(order) && (
              <form
                className="grid gap-3 border-t border-[#bc9576] pt-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const value = String(new FormData(event.currentTarget).get("pickup_code"));
                  void action("/complete", { pickup_code: value });
                }}
              >
                <h3 className={`${lilita.className} text-lg`}>Konfirmasi pengambilan</h3>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="grid gap-1">
                    Kode 4 digit dari pelanggan
                    <input
                      className="min-h-11 w-full rounded-lg border border-[#bc9576] bg-[#f9ead4] px-3 py-2 tracking-widest focus-visible:outline-2 focus-visible:outline-[#714521]"
                      name="pickup_code"
                      required
                      pattern="[0-9]{4}"
                      maxLength={4}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="0000"
                      disabled={busy || r.loading}
                    />
                  </label>
                  <button
                    type="submit"
                    className="min-h-11 rounded-lg bg-[#714521] px-4 py-2 font-bold text-[#fff5e7] hover:bg-[#5c371a] disabled:opacity-55"
                    disabled={busy || r.loading}
                  >
                    {busy ? "Memeriksa kode…" : "Verifikasi kode"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </>
      ) : r.loading ? (
        <p role="status">Memuat detail pesanan…</p>
      ) : null}
    </section>
  );
}
return (
  <main className="api-shell">
    <Link href="/pesanan">← Daftar pesanan</Link>
    <ErrorMessage error={r.error || error} />
    {r.loading && !order ? (
      <p>Memuat…</p>
    ) : (
      order && (
        <>
          <h1>{order.order_number}</h1>
          <p>
            Status: {order.order_status} — pembayaran: {order.payment_status}
          </p>
          <p role="status">{message}</p>
          {order.cancellation_pending && (
            <p>Pembatalan sedang dikonfirmasi ke penyedia pembayaran.</p>
          )}
          {order.requires_review && (
            <p>Pesanan memerlukan pemeriksaan admin.</p>
          )}
          <p>
            Pengambil: {order.customer_name ?? order.customer?.name} {order.customer_phone}
          </p>
          {order.notes && (
            <p className="whitespace-pre-wrap">Catatan: {order.notes}</p>
          )}
          <PriceSummary order={order} />
          {order.payment_expires_at && (
            <p>
              Batas pembayaran:{" "}
              {new Date(order.payment_expires_at).toLocaleString("id-ID", {
                timeZone: "Asia/Jakarta",
              })}{" "}
              WIB
            </p>
          )}
          <div className="order-detail-actions flex flex-wrap gap-3">

            {canPay && (
                <>
                  <button disabled={busy} onClick={() => action("/payment")}>
                    Buat / lanjutkan pembayaran
                  </button>
                  <button disabled={busy} onClick={() => action("/cancel")}>
                    Batalkan pesanan
                  </button>
                </>
              )}
              <button disabled={busy} onClick={() => action("/payment/sync")}>
                Sinkronkan pembayaran
              </button>
              {pickupAllowed && (
                <button disabled={busy} onClick={pickup}>
                  Tampilkan kode pengambilan
                </button>
              )}
            </div>
            {code &&
              order.payment_status === "paid" &&
              !order.requires_review &&
              ["paid", "preparing", "ready"].includes(order.order_status) && (
                <p className="text-4xl">Kode pengambilan: {code}</p>
              )}
            {order.order_status === "awaiting_payment" && payment && (
              <div className="api-card flex flex-col items-center gap-3 text-center">
                {!payment.qr_string && (payment.qr_code_url ||
                  payment.qris_url ||
                  payment.qr_url) && (
                  <img
                    src={imageUrl(
                      payment.qr_code_url || payment.qris_url || payment.qr_url,
                    )}
                    className="h-auto w-64 max-w-full"
                    alt="QRIS pembayaran pesanan"
                  />
                )}
                {payment.qr_string && (
                  <QRCodeSVG
                    value={payment.qr_string}
                    size={256}
                    className="h-auto max-w-full"
                    title="QRIS pembayaran pesanan"
                  />
                )}
                {payment.redirect_url &&
                  /^https:\/\//.test(payment.redirect_url) && (
                    <a
                      href={payment.redirect_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Buka halaman pembayaran
                    </a>
                  )}
              </div>
            )}
          </>
        )
      )}
    </main>
  );
}
