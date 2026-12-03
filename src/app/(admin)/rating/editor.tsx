"use client";
import { useState, useRef } from "react";
import { useApi, ErrorMessage, Pager } from "@/components/api/common";
import { adminInput, adminButton } from "@/components/api/content-editor";
import { RecordData, send } from "@/lib/api";
import { anton, lilita, patrick } from "@/components/font/font";

export default function RatingPageAdmin() {
  const [page, setPage] = useState(1);
  const result = useApi<RecordData[]>(`/admin/ratings?page=${page}`);
  const [selected, setSelected] = useState<RecordData>();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function save(form: FormData) {
    if (!selected || lock.current) return;
    const status = String(form.get("status"));
    const reason = String(form.get("moderation_reason") || "").trim();
    if (status === "hidden" && !reason) {
      setError(new Error("Isi alasan menyembunyikan ulasan."));
      return;
    }
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const body: RecordData = {};
      if (status !== selected.status) body.status = status;
      if ((reason || null) !== (selected.moderation_reason ?? null))
        body.moderation_reason = reason || null;
      if (Object.keys(body).length)
        await send(
          `/admin/ratings/${encodeURIComponent(selected.id)}`,
          body,
          "PATCH",
        );
      setSelected(undefined);
      await result.refresh();
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className={patrick.className}>
      <div className="space-y-6 text-[#714521]">
        {/* Header */}
        <div className={lilita.className}>
          <h1 className="text-3xl font-bold text-[#714521]">RATING TOKO</h1>
          <span className={anton.className}>
            <p className="mt-2 text-[#714521]">Atur rating toko</p>
          </span>
        </div>

        <ErrorMessage error={error || result.error} />
        {selected && (
          <form
            key={selected.id}
            onSubmit={(e) => {
              e.preventDefault();
              void save(new FormData(e.currentTarget));
            }}
            className="border w-full p-4 rounded-lg"
          >
            <p>
              {selected.client?.name} · {selected.order_number}
            </p>
            <label>
              Status
              <select
                name="status"
                className={adminInput}
                defaultValue={selected.status}
              >
                <option value="pending">Menunggu moderasi</option>
                <option value="published">Publikasikan</option>
                <option value="hidden">Sembunyikan</option>
              </select>
            </label>
            <label>
              Alasan moderasi
              <textarea
                name="moderation_reason"
                className={adminInput}
                defaultValue={selected.moderation_reason ?? ""}
              />
            </label>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setSelected(undefined)}
              >
                Batal
              </button>
              <button className={adminButton} disabled={busy}>
                Simpan
              </button>
            </div>
          </form>
        )}
        {result.loading && <p role="status">Memuat ulasan…</p>}
        {!result.loading && !result.error && !result.data?.length && (
          <p>Belum ada ulasan.</p>
        )}
        <div className="pt-10">
          <div className={lilita.className}>
            <h1 className="text-xl">Rating Yang ada</h1>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-y-5 gap-x-5">
          {result.data?.map((items) => {
            return (
              <div key={items.id} className="border">
                <div className="flex flex-col">
                  <div className="flex flex-col h-50 p-2 overflow-scroll">
                    <div>
                      <h1 className="">
                        <span className="font-semibold">nama: </span>{" "}
                        {items.client?.name}
                      </h1>
                    </div>
                    <div>
                      <h1 className="">
                        {" "}
                        <span className="font-semibold">rating: </span>
                        {items.score}
                      </h1>
                    </div>
                    <div>
                      <h1>
                        <span className="font-semibold">status: </span>
                        {items.status}
                      </h1>
                    </div>
                    <div>
                      <h1>
                        <span className="font-semibold">review: </span>
                        {items.comment}
                      </h1>
                    </div>
                  </div>
                  <div className="border-t p-2">
                    <div className="flex flex-row justify-between">
                      <button
                        type="button"
                        className="hover:underline"
                        disabled={busy}
                        onClick={() => {
                          setSelected(items);
                          setError(undefined);
                        }}
                      >
                        Moderasi
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <Pager page={page} meta={result.meta} onChange={setPage} />
      </div>
    </div>
  );
}
