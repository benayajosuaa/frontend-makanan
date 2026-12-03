"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, send, RecordData, rupiah, imageUrl, ApiError } from "@/lib/api";
import { ErrorMessage, Pager, useApi } from "./common";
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
      <ErrorMessage error={error} />
      {!ready ? (
        <p>Memuat…</p>
      ) : !items.length ? (
        <p>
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
export function OrderList({ admin = false }: { admin?: boolean }) {
  const [page, setPage] = useState(1),
    [status, setStatus] = useState(""),
    [payment, setPayment] = useState(""),
    [q, setQ] = useState(""),
    [review, setReview] = useState("");
  const r = useApi<RecordData[]>(
    `${admin ? "/admin" : ""}/orders?${new URLSearchParams({ page: String(page), per_page: "20", ...(status ? { order_status: status } : {}), ...(payment ? { payment_status: payment } : {}), ...(q ? { q } : {}), ...(admin && review ? { requires_review: review } : {}) })}`,
  );
  return (
    <Guard admin={admin}>
      <main className="api-shell">
        <h1>{admin ? "Kelola Pesanan" : "Pesanan Saya"}</h1>
        <div className="flex gap-4 flex-wrap">
          {admin && (
            <label>
              Cari
              <input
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
                <option key={v}>{v}</option>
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
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <ErrorMessage error={r.error} />
        {r.loading ? (
          <p>Memuat…</p>
        ) : !r.error && !r.data?.length ? (
          <p>Belum ada pesanan.</p>
        ) : (
          r.data?.map((order) => (
            <article className="api-card my-4" key={order.id}>
              <Link
                href={`${admin ? "/admin-orders" : "/pesanan"}/${encodeURIComponent(order.id)}`}
              >
                {order.order_number}
              </Link>
              <p>
                {order.order_status} / {order.payment_status}
              </p>
              <p>{rupiah(order.total)}</p>
            </article>
          ))
        )}
        <Pager page={page} meta={r.meta} onChange={setPage} />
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
    [message, setMessage] = useState(""),
    [ratingSent, setRatingSent] = useState(false);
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
      if (suffix === "/rating") {
        setRatingSent(true);
        setMessage("Ulasan telah dikirim untuk moderasi.");
      }
      r.refresh();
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
  return (
    <main className="api-shell">
      <Link href={admin ? "/admin-orders" : "/pesanan"}>← Daftar pesanan</Link>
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
            {admin && order.provider_status && (
              <p>Status provider: {order.provider_status}</p>
            )}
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
              {!admin && canPay && (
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
              {!admin && pickupAllowed && (
                <button disabled={busy} onClick={pickup}>
                  Tampilkan kode pengambilan
                </button>
              )}
              {admin && adminNext && (
                <button
                  disabled={busy}
                  onClick={() =>
                    action(
                      "/status",
                      {
                        order_status: adminNext,
                      },
                      "PATCH",
                    )
                  }
                >
                  {order.order_status === "paid"
                    ? "Mulai siapkan"
                    : "Siap diambil"}
                </button>
              )}
            </div>
            {code &&
              order.payment_status === "paid" &&
              !order.requires_review &&
              ["paid", "preparing", "ready"].includes(order.order_status) && (
                <p className="text-4xl">Kode pengambilan: {code}</p>
              )}
            {!admin && order.order_status === "awaiting_payment" && payment && (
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
            {admin &&
              order.order_status === "ready" &&
              order.payment_status === "paid" &&
              !order.requires_review && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const value = String(
                      new FormData(e.currentTarget).get("pickup_code"),
                    );
                    void action("/complete", { pickup_code: value });
                  }}
                >
                  <label>
                    Kode dari pelanggan
                    <input
                      name="pickup_code"
                      required
                      pattern="[0-9]{4}"
                      maxLength={4}
                      inputMode="numeric"
                      autoComplete="off"
                    />
                  </label>
                  <button disabled={busy}>Konfirmasi serah terima</button>
                </form>
              )}
            {!admin &&
              order.order_status === "completed" &&
              !order.rating &&
              !order.rating_id &&
              !ratingSent && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    void action("/rating", {
                      score: Number(form.get("score")),
                      comment: form.get("comment"),
                    });
                  }}
                  className="grid gap-4"
                >
                  <h2>Beri ulasan</h2>
                  <label>
                    Skor
                    <select name="score">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Komentar
                    <textarea name="comment" maxLength={2000} />
                  </label>
                  <button disabled={busy}>Kirim ulasan</button>
                </form>
              )}
          </>
        )
      )}
    </main>
  );
}
