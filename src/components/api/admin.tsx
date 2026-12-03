"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { api, send, RecordData, rupiah } from "@/lib/api";
import { ApiImage, ErrorMessage, Pager, useApi } from "./common";
type Field = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: string[];
};
const fields: Record<string, Field[]> = {
  banners: [
    { name: "title", label: "Judul", required: true },
    { name: "subtitle", label: "Subjudul" },
    { name: "image_alt", label: "Deskripsi gambar", required: true },
    { name: "button_label", label: "Label tombol" },
    { name: "button_url", label: "Tujuan tombol" },
    { name: "sort_order", label: "Urutan", type: "number" },
    { name: "is_active", label: "Aktif", type: "checkbox" },
  ],
  faqs: [
    { name: "question", label: "Pertanyaan", required: true },
    { name: "answer", label: "Jawaban", type: "textarea", required: true },
    { name: "sort_order", label: "Urutan", type: "number" },
    { name: "is_active", label: "Aktif", type: "checkbox" },
  ],
  menus: [
    { name: "name", label: "Nama", required: true },
    { name: "description", label: "Deskripsi", type: "textarea" },
    { name: "category", label: "Kategori", options: ["makanan", "minuman"] },
    { name: "price", label: "Harga (rupiah)", type: "number", required: true },
    { name: "image_alt", label: "Deskripsi gambar", required: true },
    { name: "is_available", label: "Tersedia", type: "checkbox" },
    { name: "is_active", label: "Aktif", type: "checkbox" },
    { name: "sort_order", label: "Urutan", type: "number" },
  ],
  story: [
    { name: "title", label: "Judul", required: true },
    {
      name: "paragraphs",
      label: "Cerita (pisahkan paragraf dengan baris kosong)",
      type: "textarea",
      required: true,
    },
    { name: "image_alt", label: "Deskripsi gambar" },
    { name: "is_active", label: "Aktif", type: "checkbox" },
  ],
};
export function AdminContent({ resource }: { resource: string }) {
  const [page, setPage] = useState(1),
    [q, setQ] = useState(""),
    [active, setActive] = useState(""),
    [category, setCategory] = useState(""),
    [available, setAvailable] = useState(""),
    [editing, setEditing] = useState<RecordData | null>(null),
    [show, setShow] = useState(false),
    [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false);
  const r = useApi<RecordData[] | RecordData>(
    resource === "story"
      ? "/admin/story"
      : `/admin/${resource}?${new URLSearchParams({ page: String(page), per_page: "20", ...(q ? { q } : {}), ...(active ? { is_active: active } : {}), ...(category ? { category } : {}), ...(available ? { is_available: available } : {}) })}`,
  );
  const rows = Array.isArray(r.data) ? r.data : r.data ? [r.data] : [];
  async function remove(id: string) {
    if (busy || !confirm("Hapus konten ini?")) return;
    setBusy(true);
    setError(undefined);
    try {
      await api(`/admin/${resource}/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      r.refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="api-shell">
      <h1>Kelola {resource}</h1>
      <Link href="/admin-orders">Kelola pesanan →</Link>
      <ErrorMessage error={r.error || error} />
      {resource !== "story" && (
        <div className="flex gap-4 flex-wrap my-4">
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
          <label>
            Status
            <select
              value={active}
              onChange={(e) => {
                setActive(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua</option>
              <option value="true">Aktif</option>
              <option value="false">Nonaktif</option>
            </select>
          </label>
          {resource === "menus" && (
            <>
              <label>
                Kategori
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Semua</option>
                  <option value="makanan">Makanan</option>
                  <option value="minuman">Minuman</option>
                </select>
              </label>
              <label>
                Ketersediaan
                <select
                  value={available}
                  onChange={(e) => {
                    setAvailable(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Semua</option>
                  <option value="true">Tersedia</option>
                  <option value="false">Habis</option>
                </select>
              </label>
            </>
          )}
        </div>
      )}
      <button
        className="api-button-primary"
        disabled={r.loading || Boolean(r.error)}
        onClick={() => {
          setEditing(resource === "story" ? rows[0] || null : null);
          setShow(true);
        }}
      >
        <span aria-hidden="true">{resource === "story" ? "✎" : "+"}</span>
        {resource === "story" ? "Edit cerita" : "Tambah"}
      </button>
      {show && (
        <ContentEditor
          key={editing?.id || "new"}
          resource={resource}
          initial={editing}
          onCancel={() => setShow(false)}
          onSave={() => {
            setShow(false);
            r.refresh();
          }}
        />
      )}
      {r.loading ? (
        <p>Memuat…</p>
      ) : !r.error && !rows.length ? (
        <p>Belum ada konten.</p>
      ) : (
        <div className={resource === "menus" ? "api-menu-list" : undefined}>
          <div className={resource === "menus" ? "api-menu-grid" : undefined}>
            {rows.map((item, i) => (
              <article
                key={item.id || i}
                className={
                  resource === "menus"
                    ? "api-card api-menu-card"
                    : "api-card my-4"
                }
              >
                {resource === "menus" ? (
                  <div className="api-menu-image">
                    <ApiImage image={item.image} fallback={item.name} />
                  </div>
                ) : (
                  item.image && <ApiImage image={item.image} />
                )}
                <h2>{item.title || item.name || item.question}</h2>
                {resource === "menus" && (
                  <div className="flex flex-wrap justify-between gap-2">
                    <span>
                      {item.category === "minuman" ? "Minuman" : "Makanan"}
                    </span>
                    <strong>{rupiah(item.price)}</strong>
                  </div>
                )}
                <p className="whitespace-pre-wrap break-words">
                  {item.answer || item.description}
                </p>
                {item.paragraphs?.map((p: string, n: number) => (
                  <p key={n}>{p}</p>
                ))}
                <div className="flex flex-wrap gap-2">
                  <span>{item.is_active ? "Aktif" : "Nonaktif"}</span>
                  {resource === "menus" && (
                    <span>· {item.is_available ? "Tersedia" : "Habis"}</span>
                  )}
                </div>
                <div
                  className={
                    resource === "menus"
                      ? "api-menu-actions"
                      : "flex flex-wrap gap-3 mt-3"
                  }
                >
                  <button
                    onClick={() => {
                      setEditing(item);
                      setShow(true);
                    }}
                  >
                    Edit
                  </button>
                  {resource !== "story" && (
                    <button disabled={busy} onClick={() => remove(item.id)}>
                      Hapus
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
      {resource !== "story" && (
        <Pager page={page} meta={r.meta} onChange={setPage} />
      )}
    </main>
  );
}
function ContentEditor({
  resource,
  initial,
  onCancel,
  onSave,
}: {
  resource: string;
  initial: RecordData | null;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false),
    [imageId, setImageId] = useState<string | null>(
      initial?.image?.id || initial?.image_id || null,
    ),
    [upload, setUpload] = useState<RecordData | null>(null);
  async function uploadFile(file: File) {
    setBusy(true);
    setError(undefined);
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
      )
        throw new Error("Gunakan JPEG, PNG, atau WebP maksimal 5 MB.");
      const form = new FormData();
      form.set("file", file);
      form.set(
        "purpose",
        resource === "banners"
          ? "banner"
          : resource === "menus"
            ? "menu"
            : "story",
      );
      const result = await api("/admin/uploads", {
        method: "POST",
        body: form,
      });
      setImageId(result.data.id);
      setUpload(result.data);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const form = new FormData(e.currentTarget),
        body: RecordData = {};
      for (const f of fields[resource]) {
        body[f.name] =
          f.type === "checkbox"
            ? form.has(f.name)
            : f.type === "number"
              ? Number(form.get(f.name))
              : String(form.get(f.name) || "");
      }
      if (resource === "story")
        body.paragraphs = String(body.paragraphs)
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);
      if (resource !== "faqs") {
        if (!imageId && resource !== "story")
          throw new Error("Unggah gambar sebelum menyimpan.");
        body.image_id = imageId;
        if (!imageId) body.image_alt = null;
      }
      if (initial && resource !== "story") {
        for (const key of Object.keys(body)) {
          const old =
            key === "image_id"
              ? initial.image?.id || initial.image_id
              : initial[key];
          if (JSON.stringify(old) === JSON.stringify(body[key]))
            delete body[key];
        }
        if (!Object.keys(body).length) {
          onCancel();
          return;
        }
      }
      await send(
        `/admin/${resource}${initial && resource !== "story" ? `/${encodeURIComponent(initial.id)}` : ""}`,
        body,
        resource === "story" ? "PUT" : initial ? "PATCH" : "POST",
      );
      onSave();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="api-card grid gap-4 my-5">
      <h2>
        {initial ? "Edit" : "Tambah"} {resource}
      </h2>
      <ErrorMessage error={error} />
      {fields[resource].map((f) => (
        <label key={f.name}>
          {f.label}
          {f.type === "textarea" ? (
            <textarea
              name={f.name}
              required={
                f.required || (f.name === "image_alt" && Boolean(imageId))
              }
              defaultValue={
                f.name === "paragraphs"
                  ? initial?.paragraphs?.join("\n\n")
                  : initial?.[f.name] || ""
              }
              disabled={busy}
            />
          ) : f.options ? (
            <select
              name={f.name}
              defaultValue={initial?.[f.name] || f.options[0]}
              disabled={busy}
            >
              {f.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : f.type === "checkbox" ? (
            <input
              type="checkbox"
              name={f.name}
              defaultChecked={initial?.[f.name] ?? f.name === "is_available"}
              disabled={busy}
            />
          ) : (
            <input
              type={f.type || "text"}
              min={f.name === "price" ? 1 : 0}
              step={f.type === "number" ? 1 : undefined}
              name={f.name}
              required={
                f.required || (f.name === "image_alt" && Boolean(imageId))
              }
              defaultValue={
                (f.name === "image_alt"
                  ? (initial?.image_alt ?? initial?.image?.alt)
                  : initial?.[f.name]) ?? (f.type === "number" ? 0 : "")
              }
              disabled={busy}
            />
          )}
        </label>
      ))}
      {resource !== "faqs" && (
        <>
          <label>
            Gambar
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => {
                if (e.target.files?.[0]) void uploadFile(e.target.files[0]);
              }}
            />
          </label>
          {(upload || initial?.image) && imageId && (
            <ApiImage image={upload || initial?.image} />
          )}
          <p>{imageId ? "Gambar siap digunakan" : "Tanpa gambar"}</p>
          {resource === "story" && imageId && (
            <button
              type="button"
              onClick={() => setImageId(null)}
              disabled={busy}
            >
              Hapus gambar dari cerita
            </button>
          )}
        </>
      )}
      <div className="flex gap-4">
        <button disabled={busy}>{busy ? "Memproses…" : "Simpan"}</button>
        <button type="button" disabled={busy} onClick={onCancel}>
          Batal
        </button>
      </div>
    </form>
  );
}
export function AdminRatings() {
  const [page, setPage] = useState(1),
    [status, setStatus] = useState(""),
    [score, setScore] = useState(""),
    [order, setOrder] = useState(""),
    [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false);
  const r = useApi<RecordData[]>(
    `/admin/ratings?${new URLSearchParams({ page: String(page), per_page: "20", ...(status ? { status } : {}), ...(score ? { score } : {}), ...(order ? { order_id: order } : {}) })}`,
  );
  async function moderate(id: string, next: string) {
    if (busy) return;
    const reason =
      next === "hidden" ? prompt("Alasan menyembunyikan ulasan") : null;
    if (next === "hidden" && !reason?.trim()) return;
    setBusy(true);
    setError(undefined);
    try {
      await send(
        `/admin/ratings/${encodeURIComponent(id)}`,
        { status: next, moderation_reason: reason },
        "PATCH",
      );
      r.refresh();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="api-shell">
      <h1>Moderasi rating</h1>
      <ErrorMessage error={r.error || error} />
      <div className="flex flex-wrap gap-4">
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua</option>
            {["pending", "published", "hidden"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Skor
          <select
            value={score}
            onChange={(e) => {
              setScore(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua</option>
            {[1, 2, 3, 4, 5].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          ID pesanan
          <input
            value={order}
            onChange={(e) => {
              setOrder(e.target.value);
              setPage(1);
            }}
          />
        </label>
      </div>
      {r.loading ? (
        <p>Memuat…</p>
      ) : !r.error && !r.data?.length ? (
        <p>Belum ada ulasan.</p>
      ) : (
        r.data?.map((item) => (
          <article className="api-card my-4" key={item.id}>
            <h2>
              {item.customer_name || item.display_name} — {item.score}/5
            </h2>
            <p>{item.comment}</p>
            <p>Status: {item.status}</p>
            {item.moderation_reason && <p>{item.moderation_reason}</p>}
            <div className="flex flex-wrap gap-4">
              {["published", "hidden", "pending"]
                .filter((v) => v !== item.status)
                .map((v) => (
                  <button
                    disabled={busy}
                    key={v}
                    onClick={() => moderate(item.id, v)}
                  >
                    {v}
                  </button>
                ))}
            </div>
          </article>
        ))
      )}
      <Pager page={page} meta={r.meta} onChange={setPage} />
    </main>
  );
}
