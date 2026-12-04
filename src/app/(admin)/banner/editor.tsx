"use client";
import {
  useContentEditor,
  ImageField,
  adminInput,
} from "@/components/api/content-editor";
import { ApiImage, ErrorMessage } from "@/components/api/common";
import { anton, lilita, patrick } from "@/components/font/font";
import { GoTrash } from "react-icons/go";
import { FaPlus } from "react-icons/fa6";

export default function BannerPageAdmin() {
  const editor = useContentEditor("banners");
  const item = editor.current;
  return (
    <div className={patrick.className}>
      <div className="space-y-6 text-[#714521]">
        {/* Header */}
        <div className={lilita.className}>
          <h1 className="text-3xl font-bold text-[#714521]">BANNER HOMEPAGE</h1>
          <span className={anton.className}>
            <p className="mt-2 text-[#714521]">
              Kostumisasi banner halaman utama
            </p>
          </span>
        </div>

        {/* Edit Section */}
        <form key={editor.version} ref={editor.formRef} onSubmit={editor.save}>
          <div className="border w-full p-4 rounded-lg">
            <div className="flex flex-col gap-y-5 w-full">
              <div className="">
                <ImageField current={item} />
              </div>
              <label>
                Judul
                <input
                  name="title"
                  className={adminInput}
                  defaultValue={item?.title ?? ""}
                  required
                />
              </label>
              <label>
                Subjudul
                <input
                  name="subtitle"
                  className={adminInput}
                  defaultValue={item?.subtitle ?? ""}
                />
              </label>
              <label>
                Label tombol
                <input
                  name="button_label"
                  className={adminInput}
                  defaultValue={item?.button_label ?? ""}
                />
              </label>
              <label>
                URL tombol
                <input
                  name="button_url"
                  className={adminInput}
                  defaultValue={item?.button_url ?? ""}
                />
              </label>
              <label>
                Urutan
                <input
                  name="sort_order"
                  type="number"
                  min="0"
                  className={adminInput}
                  defaultValue={item?.sort_order ?? 0}
                />
              </label>
              <label>
                <input
                  name="is_active"
                  type="checkbox"
                  defaultChecked={item?.is_active ?? false}
                />{" "}
                Aktif
              </label>
              <ErrorMessage error={editor.error} /> {/* Gambar */}
              <div className="flex w-full flex-wrap justify-end gap-3">
                {item && (
                  <button
                    type="button"
                    disabled={editor.busy}
                    onClick={editor.reset}
                  >
                    Batal
                  </button>
                )}
                <button
                  disabled={editor.busy || editor.loading}
                  className="bg-[#714521] gap-x-4 flex flex-row justify-center items-center gap-x- text-[#FFF5E7] min-h-11 px-5 py-2 rounded-xl"
                >
                  <span>{item ? "Simpan" : "Tambahkan"}</span>
                  <span>
                    <FaPlus />
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>

        {/*  */}
        <div className={lilita.className}>
          <span className={anton.className}>
            <p className="mt-12 text-[#714521]">Banner Saat Ini</p>
          </span>
        </div>
        {/* Galeri */}
        <div className="admin-card-grid">
          {editor.rows.map((row) => (
            <div key={row.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border">
              <div className="flex aspect-video items-center justify-center">
                <ApiImage
                  image={row.image}
                  fallback={row.title}
                  placeholder="Gambar belum tersedia."
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-wrap items-center justify-between gap-x-2 border-t p-3 wrap-anywhere">
                <button
                  type="button"
                  disabled={editor.busy}
                  onClick={() => editor.edit(row)}
                >
                  Edit {row.title}
                </button>
                <button
                  type="button"
                  aria-label={`Hapus ${row.title}`}
                  disabled={editor.busy}
                  onClick={() => editor.remove(row)}
                  className="opacity-50 hover:opacity-100 hover:text-[#714521] active:scale-75 transition-all duration-150 inline-grid min-h-11 min-w-11 cursor-pointer place-items-center p-1"
                >
                  <GoTrash />
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
