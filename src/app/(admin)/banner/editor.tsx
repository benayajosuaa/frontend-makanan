"use client";
import {
  useContentEditor,
  ImageField,
  adminInput,
} from "@/components/api/content-editor";
import { ErrorMessage, Pager } from "@/components/api/common";
import { imageUrl } from "@/lib/api";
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
              <div className="w-full flex justify-end">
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
                  className="bg-[#714521] gap-x-4 flex flex-row justify-center items-center gap-x- text-[#FFF5E7] px-7 py-2 rounded-xl"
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
        <div className="grid grid-cols-3 gap-x-4 pb-20">
          {editor.rows.map((row) => (
            <div key={row.id} className="border flex flex-col">
              <div className="h-50 flex items-center justify-center">
                {row.image && (
                  <img
                    src={imageUrl(row.image.url)}
                    alt={row.image.alt || ""}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="flex flex-row border-t p-2 justify-between">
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
                  className="opacity-50 hover:opacity-100 hover:text-[#714521] active:scale-75 transition-all duration-150 cursor-pointer p-1"
                >
                  <GoTrash />
                </button>
              </div>
            </div>
          ))}
        </div>

        <Pager
          page={editor.page}
          meta={editor.meta}
          onChange={editor.setPage}
        />
      </div>
    </div>
  );
}
