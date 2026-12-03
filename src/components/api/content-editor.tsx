"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { api, ApiError, imageUrl, RecordData, send } from "@/lib/api";
import { useApi } from "./common";

export const adminInput = "border-b w-full bg-[#FFF5E7] p-2 focus:outline-none";
export const adminButton =
  "bg-[#714521] flex items-center justify-center gap-x-4 text-[#FFF5E7] px-7 py-2 rounded-xl active:scale-95 transition-transform disabled:opacity-50";
const purposes = { banners: "banner", menus: "menu", story: "story" } as const;
type Resource = keyof typeof purposes | "faqs";

export async function uploadImage(
  file: File,
  purpose: "banner" | "menu" | "story",
) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw new Error("Gunakan JPEG, PNG, atau WebP maksimal 5 MB.");
  const body = new FormData();
  body.set("file", file);
  body.set("purpose", purpose);
  return (await api("/admin/uploads", { method: "POST", body })).data;
}

export function useContentEditor(resource: Resource) {
  const story = resource === "story";
  const base = `/admin/${resource}`;
  const [page, setPage] = useState(1);
  const result = useApi<RecordData | RecordData[]>(
    story ? base : `${base}?page=${page}`,
  );
  const [selected, setSelected] = useState<RecordData | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const uploaded = useRef<{file: File; id: string} | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const current = story ? (result.data as RecordData | null) : selected;
  const rows = Array.isArray(result.data) ? result.data : [];

  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function edit(item: RecordData) {
    await run(async () => {
      const detail =
        resource === "banners"
          ? (await api(`${base}/${encodeURIComponent(item.id)}`)).data
          : item;
      setSelected(detail);
      setVersion((v) => v + 1);
      formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }

  async function remove(item: RecordData) {
    if (!confirm("Hapus konten ini?")) return;
    await run(async () => {
      await api(`${base}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      if (selected?.id === item.id) {
        setSelected(null);
        setVersion((v) => v + 1);
      }
      if (page > 1 && rows.length === 1) setPage(page - 1);
      else await result.refresh();
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fileInput = event.currentTarget.elements.namedItem("file") as HTMLInputElement | null;
    await run(async () => {
      const body: RecordData = {};
      for (const [key, value] of form) {
        if (typeof value !== "string" || key === "remove_image") continue;
        body[key] = value.trim();
      }
      body.is_active = form.has("is_active");
      if (form.has("sort_order"))
        body.sort_order = Number(form.get("sort_order"));
      if (resource === "menus") {
        body.description ||= null;
        body.price = Number(form.get("price"));
        body.is_available = form.has("is_available");
      }
      if (resource === "banners") {
        for (const field of ["subtitle", "button_label", "button_url"])
          body[field] ||= null;
        if (Boolean(body.button_label) !== Boolean(body.button_url))
          throw new Error(
            "Label dan URL tombol harus diisi atau dikosongkan bersama.",
          );
      }
      if (story) {
        body.paragraphs = String(form.get("paragraphs") ?? "")
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean);
        if (body.paragraphs.length < 1 || body.paragraphs.length > 30)
          throw new Error("Cerita harus berisi 1–30 paragraf.");
      }
      if (resource !== "faqs") {
        const file = fileInput?.files?.[0];
        const existingId = current?.image?.id ?? current?.image_id ?? null;
        const replacement =
          !form.has("remove_image") && file instanceof File && file.size > 0
            ? file
            : null;
        body.image_id = form.has("remove_image") ? null : existingId;
        if (!body.image_id && !replacement && !story)
          throw new Error("Pilih gambar terlebih dahulu.");
        if ((body.image_id || replacement) && !body.image_alt)
          throw new Error("Isi teks alternatif gambar.");
        if (replacement) {
          if (uploaded.current?.file !== replacement) {
            const { id } = await uploadImage(replacement, purposes[resource]);
            uploaded.current = { file: replacement, id };
          }
          body.image_id = uploaded.current.id;
        }
        if (!body.image_id) body.image_alt = null;
      }
      if (selected && !story) {
        for (const key of Object.keys(body)) {
          const previous =
            key === "image_id"
              ? (selected.image?.id ?? selected.image_id)
              : key === "image_alt"
                ? (selected.image?.alt ?? selected.image_alt)
                : selected[key];
          if ((previous ?? null) === body[key]) delete body[key];
        }
        if (Object.keys(body).length)
          await send(
            `${base}/${encodeURIComponent(selected.id)}`,
            body,
            "PATCH",
          );
      } else await send(base, body, story ? "PUT" : "POST");
      uploaded.current = null;
      setSelected(null);
      await result.refresh();
      setVersion((v) => v + 1);
    });
  }

  return {
    ...result,
    error: error || result.error,
    readError: result.error,
    current,
    rows,
    page,
    setPage,
    version,
    busy,
    formRef,
    edit,
    remove,
    save,
    reset: () => {
      setSelected(null);
      setError(undefined);
      setVersion((v) => v + 1);
    },
  };
}

export function ImageField({
  current,
  allowRemove = false,
  showAlt = true,
}: {
  current?: RecordData | null;
  allowRemove?: boolean;
  showAlt?: boolean;
}) {
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  const [removed, setRemoved] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );
  const currentUrl = imageUrl(current?.image?.url);
  const url = removed ? "" : preview?.url || currentUrl;
  return (
    <>
      <label className="relative flex h-80 cursor-pointer items-center justify-center overflow-hidden border bg-amber-50">
        {url ? (
          <img
            src={url}
            alt={current?.image?.alt || "Pratinjau gambar"}
            className="h-full w-full object-cover"
          />
        ) : (
          "upload gambar disini"
        )}
        <input
          aria-label="Pilih gambar"
          className="absolute inset-0 cursor-pointer opacity-0"
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            setPreview(
              file ? { file, url: URL.createObjectURL(file) } : undefined,
            );
            setRemoved(false);
          }}
        />
      </label>
      {showAlt && (      <label>
        Teks alternatif gambar
        <input
          name="image_alt"
          className={adminInput}
          maxLength={200}
          defaultValue={current?.image?.alt ?? current?.image_alt ?? ""}
        />
      </label>)}
      {allowRemove && (
        <label>
          <input
            type="checkbox"
            name="remove_image"
            checked={removed}
            onChange={(event) => setRemoved(event.target.checked)}
          />{" "}
          Hapus gambar
        </label>
      )}
    </>
  );
}

export async function deleteUpload(id: string) {
  try {
    await api(`/admin/uploads/${encodeURIComponent(id)}`, { method: "DELETE" });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409)
      throw new Error("Gambar masih digunakan oleh konten.", { cause: e });
    throw e;
  }
}
