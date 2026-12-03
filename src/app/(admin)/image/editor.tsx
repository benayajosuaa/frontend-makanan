"use client";

import { FormEvent, useRef, useState } from "react";
import { ErrorMessage } from "@/components/api/common";
import {
  adminButton,
  adminInput,
  deleteUpload,
  ImageField,
  uploadImage,
} from "@/components/api/content-editor";
import { lilita, patrick } from "@/components/font/font";
import { imageUrl, RecordData } from "@/lib/api";


export default function ImagePage() {
  const [upload, setUpload] = useState<RecordData>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<unknown>();
  const lock = useRef(false);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setError(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    const purpose = form.get("purpose");
    void run(async () => {
      if (!(file instanceof File) || !file.size)
        throw new Error("Pilih gambar terlebih dahulu.");
      if (purpose !== "banner" && purpose !== "menu" && purpose !== "story")
        throw new Error("Pilih penggunaan gambar.");
      setUpload(await uploadImage(file, purpose));
      setMessage("Gambar berhasil diunggah.");
    });
  }
  return (
    <div className={`${patrick.className} space-y-6 text-[#714521]`}>
      <h1 className={`${lilita.className} text-3xl font-bold`}>IMAGE</h1>
      <form
        onSubmit={submit}
        className="border w-full p-4 rounded-lg space-y-5"
      >
        <ImageField showAlt={false} />
        <label>
          Penggunaan gambar
          <select name="purpose" className={adminInput}>
            <option value="banner">Banner</option>
            <option value="story">Story</option>
            <option value="menu">Menu</option>
          </select>
        </label>
        <ErrorMessage error={error} />
        {message && <p role="status">{message}</p>}
        <button disabled={busy} className={adminButton}>
          Unggah gambar
        </button>
      </form>
      {upload && (
        <div className="space-y-2">
          <img
            src={imageUrl(upload.url)}
            alt="Gambar yang baru diunggah"
            className="max-h-60 object-contain"
          />
          <p>ID gambar: {upload.id}</p>
        </div>
      )}
      <form
        className="border w-full p-4 rounded-lg space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const id = String(new FormData(event.currentTarget).get("id")).trim();
          if (!id || !confirm("Hapus gambar ini?")) return;
          void run(async () => {
            await deleteUpload(id);
            if (upload?.id === id) setUpload(undefined);
            setMessage("Gambar berhasil dihapus.");
          });
        }}
      >
        <label>
          ID gambar
          <input
            name="id"
            required
            className={adminInput}
            key={upload?.id}
            defaultValue={upload?.id}
          />
        </label>
        <button disabled={busy} className={adminButton}>
          Hapus gambar
        </button>
      </form>
    </div>
  );
}
