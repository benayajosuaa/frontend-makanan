"use client";

import { useRef, useState, type FormEvent } from "react";
import { FaPlus, FaTrash } from "react-icons/fa6";
import { HiPencilSquare } from "react-icons/hi2";
import { ErrorMessage, useApi } from "@/components/api/common";
import { adminButton, adminInput } from "@/components/api/content-editor";
import { anton, lilita, patrick } from "@/components/font/font";
import { send } from "@/lib/api";

type RatingStatus = "pending" | "published" | "hidden";
type Rating = {
  id: string;
  order_id: string;
  order_number?: string;
  client?: { name?: string };
  score: number;
  comment?: string | null;
  status: RatingStatus;
  moderation_reason?: string | null;
};
type CompletedOrder = {
  id: string;
  order_number: string;
  customer_name?: string;
  customer?: { name?: string };
};
type Panel = { mode: "create" } | { mode: "edit" | "delete"; rating: Rating };

const base = "/admin/ratings";
const statusLabels: Record<RatingStatus, string> = {
  pending: "Menunggu moderasi",
  published: "Dipublikasikan",
  hidden: "Disembunyikan",
};
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#714521] px-4 py-2 hover:bg-[#eed9bd] active:scale-95 transition-transform disabled:opacity-50";

function OrderPicker({
  ratings,
  disabled,
}: {
  ratings: Rating[];
  disabled: boolean;
}) {
  const orders = useApi<CompletedOrder[]>(
    "/admin/orders?order_status=completed&per_page=100",
    true,
  );
  const ratedOrders = new Set(ratings.map((rating) => rating.order_id));
  const eligible = orders.data?.filter((order) => !ratedOrders.has(order.id));

  return (
    <div>
      <label>
        Pesanan selesai
        <select
          className={adminInput}
          name="order_id"
          defaultValue=""
          required
          disabled={
            disabled ||
            orders.loading ||
            Boolean(orders.error) ||
            !eligible?.length
          }
        >
          <option value="" disabled>
            {orders.loading ? "Memuat pesanan…" : "Pilih pesanan"}
          </option>
          {eligible?.map((order) => {
            const name = order.customer?.name ?? order.customer_name;
            return (
              <option key={order.id} value={order.id}>
                {order.order_number}
                {name ? ` · ${name}` : ""}
              </option>
            );
          })}
        </select>
      </label>
      <ErrorMessage error={orders.error} />
      {!orders.loading && !orders.error && !eligible?.length && (
        <p className="mt-2">
          Belum ada pesanan selesai yang bisa diberi ulasan.
        </p>
      )}
    </div>
  );
}

export default function RatingPageAdmin() {
  const result = useApi<Rating[]>(`${base}?per_page=100`, true);
  const [panel, setPanel] = useState<Panel>();
  const [error, setError] = useState<unknown>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const selected = panel && "rating" in panel ? panel.rating : undefined;
  const deleting = panel?.mode === "delete";

  function open(next: Panel) {
    setError(undefined);
    setMessage("");
    setPanel(next);
    panelRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!panel || lock.current) return;
    const form = new FormData(event.currentTarget);
    setError(undefined);
    lock.current = true;
    setBusy(true);

    try {
      if (panel.mode === "delete") {
        const reason = String(form.get("reason") ?? "").trim();
        if (!reason || reason.length > 1000) {
          throw new Error("Isi alasan penghapusan, maksimal 1000 karakter.");
        }
        await send(
          `${base}/${encodeURIComponent(panel.rating.id)}`,
          { reason },
          "DELETE",
        );
        setMessage("Ulasan berhasil dihapus.");
      } else {
        const score = Number(form.get("score"));
        const comment = String(form.get("comment") ?? "").trim() || null;
        const status = String(form.get("status")) as RatingStatus;
        if (!Number.isInteger(score) || score < 1 || score > 5) {
          throw new Error("Skor harus berupa bilangan bulat dari 1 sampai 5.");
        }

        if (panel.mode === "create") {
          const orderId = String(form.get("order_id") ?? "");
          if (!orderId)
            throw new Error("Pilih pesanan selesai untuk diberi ulasan.");
          await send(base, {
            order_id: orderId,
            score,
            ...(comment ? { comment } : {}),
            status,
          });
          setMessage("Ulasan berhasil ditambahkan.");
        } else {
          const { rating } = panel;
          const reason = String(form.get("moderation_reason") ?? "").trim();
          if (status === "hidden" && !reason) {
            throw new Error("Isi alasan menyembunyikan ulasan.");
          }
          const changes = {
            ...(score !== rating.score ? { score } : {}),
            ...(comment !== (rating.comment ?? null) ? { comment } : {}),
            ...(status !== rating.status ? { status } : {}),
            ...(status === "hidden" &&
            reason !== (rating.moderation_reason ?? "")
              ? { moderation_reason: reason }
              : {}),
          };
          if (Object.keys(changes).length) {
            await send(
              `${base}/${encodeURIComponent(rating.id)}`,
              changes,
              "PATCH",
            );
            setMessage("Perubahan ulasan tersimpan.");
          } else {
            setMessage("Tidak ada perubahan pada ulasan.");
          }
        }
      }
      setPanel(undefined);
      await result.refresh();
    } catch (caught) {
      setError(caught);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className={`${patrick.className} space-y-6 text-[#714521]`}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={`${lilita.className} text-3xl`}>RATING TOKO</h1>
          <p className={`${anton.className} mt-2`}>Kelola ulasan pesanan</p>
        </div>
        <button
          type="button"
          className={adminButton}
          disabled={busy || result.loading || Boolean(result.error)}
          onClick={() => open({ mode: "create" })}
        >
          Tambah ulasan <FaPlus aria-hidden="true" />
        </button>
      </header>

      {message && (
        <p
          role="status"
          className="rounded-xl border border-[#bc9576] bg-[#f9ead4] px-4 py-3"
        >
          {message}
        </p>
      )}
      <div ref={panelRef}>
        {panel && (
          <form
            key={`${panel.mode}-${selected?.id ?? "new"}`}
            onSubmit={submit}
            className="grid gap-4 rounded-2xl border border-[#bc9576] bg-[#f9ead4] p-5"
          >
            <h2 className={`${lilita.className} text-xl`}>
              {deleting
                ? "Hapus ulasan"
                : selected
                  ? "Edit ulasan"
                  : "Tambah ulasan"}
            </h2>
            {selected && (
              <p>
                {selected.client?.name || "Pelanggan"} ·{" "}
                {selected.order_number || selected.order_id}
              </p>
            )}
            {deleting ? (
              <label>
                Alasan penghapusan
                <textarea
                  className={adminInput}
                  name="reason"
                  rows={3}
                  maxLength={1000}
                  required
                  disabled={busy}
                />
              </label>
            ) : (
              <>
                {panel.mode === "create" && (
                  <OrderPicker ratings={result.data ?? []} disabled={busy} />
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    Skor
                    <select
                      className={adminInput}
                      name="score"
                      defaultValue={selected?.score ?? 5}
                      disabled={busy}
                    >
                      {[5, 4, 3, 2, 1].map((score) => (
                        <option key={score} value={score}>
                          {score} / 5
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Status
                    <select
                      className={adminInput}
                      name="status"
                      defaultValue={selected?.status ?? "pending"}
                      disabled={busy}
                    >
                      <option value="pending">{statusLabels.pending}</option>
                      <option value="published">
                        {statusLabels.published}
                      </option>
                      {selected && (
                        <option value="hidden">{statusLabels.hidden}</option>
                      )}
                    </select>
                  </label>
                </div>
                <label>
                  Komentar
                  <textarea
                    className={adminInput}
                    name="comment"
                    rows={4}
                    maxLength={2000}
                    defaultValue={selected?.comment ?? ""}
                    disabled={busy}
                  />
                </label>
                {selected && (
                  <label>
                    Alasan moderasi (wajib jika disembunyikan)
                    <textarea
                      className={adminInput}
                      name="moderation_reason"
                      rows={2}
                      defaultValue={selected.moderation_reason ?? ""}
                      disabled={busy}
                    />
                  </label>
                )}
              </>
            )}
            <ErrorMessage error={error} />
            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                className={secondaryButton}
                disabled={busy}
                onClick={() => setPanel(undefined)}
              >
                Batal
              </button>
              <button type="submit" className={adminButton} disabled={busy}>
                {busy ? "Memproses…" : deleting ? "Hapus ulasan" : "Simpan"}
              </button>
            </div>
          </form>
        )}
      </div>

      <section className="space-y-4">
        <h2 className={`${lilita.className} text-xl`}>Daftar ulasan</h2>
        <ErrorMessage error={result.error} />
        {result.loading && <p role="status">Memuat ulasan…</p>}
        {!result.loading && !result.error && !result.data?.length && (
          <p>Belum ada ulasan.</p>
        )}
        <div className="admin-card-grid">
          {result.data?.map((rating) => (
            <article
              key={rating.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#bc9576] bg-[#f9ead4]"
            >
              <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#bc9576] bg-[#eed9bd] px-4 py-3">
                <h3 className={`${lilita.className} wrap-anywhere`}>
                  {rating.client?.name || "Pelanggan"}
                </h3>
                <strong>{rating.score} / 5</strong>
              </header>
              <div className="flex-1 space-y-2 wrap-anywhere p-4">
                <p>{rating.order_number || rating.order_id}</p>
                <p className="font-bold">{statusLabels[rating.status]}</p>
                {rating.comment && (
                  <p className="whitespace-pre-wrap">{rating.comment}</p>
                )}
                {rating.status === "hidden" && rating.moderation_reason && (
                  <p>Alasan: {rating.moderation_reason}</p>
                )}
              </div>
              <footer className="flex flex-wrap gap-2 border-t border-[#bc9576] p-3">
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={busy}
                  onClick={() => open({ mode: "edit", rating })}
                >
                  <HiPencilSquare aria-hidden="true" /> Edit
                </button>
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={busy}
                  onClick={() => open({ mode: "delete", rating })}
                >
                  <FaTrash aria-hidden="true" /> Hapus
                </button>
              </footer>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
