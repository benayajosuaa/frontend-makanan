"use client";
import {
  useContentEditor,
  ImageField,
  adminInput,
} from "@/components/api/content-editor";
import { ApiImage, ErrorMessage } from "@/components/api/common";
import { rupiah } from "@/lib/api";
import { anton, lilita, patrick } from "@/components/font/font";
import { GoTrash } from "react-icons/go";
import { FaPlus } from "react-icons/fa6";

export default function MenuPageAdmin() {
  const editor = useContentEditor("menus");
  const item = editor.current;
  return (
    <div className={patrick.className}>
      <div className="space-y-6 text-[#714521]">
        {/* Header */}
        <div className={lilita.className}>
          <h1 className="text-3xl font-bold text-[#714521]">MENU</h1>
          <span className={anton.className}>
            <p className="mt-2 text-[#714521]">Kostumisasi menu bisnis</p>
          </span>
        </div>

        {/* Edit Section */}
        <form key={editor.version} ref={editor.formRef} onSubmit={editor.save}>
          <div className="border p-4 rounded-lg">
            <div className="admin-menu-form">
              <div className="min-w-0">
                <ImageField current={item} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-col gap-y-4">
                  <div className="text-xl font-semibold">
                    <h1>Tambah Menu !</h1>
                  </div>

                  <div className="flex flex-col gap-y-6">
                    <div className="flex min-w-0 flex-col">
                      {/* nama makanan */}
                      <div className="">
                        <h1 className="opacity-80">Masukan Nama Menu</h1>
                      </div>
                      <div>
                        <input
                          type="text"
                          className="border-b w-full bg-[#FFF5E7] p-2 focus:outline-none"
                          name="name"
                          required
                          defaultValue={item?.name}
                          placeholder="Nasigoreng Maklima Biadab"
                        />
                      </div>
                      {/* nama makanan */}
                      <div className="pt-6">
                        <h1 className="opacity-80">Masukan Nama Menu</h1>
                      </div>
                      <div>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          name="price"
                          required
                          defaultValue={item?.price}
                          className={adminInput}
                          placeholder="60000"
                        />
                      </div>
                    </div>
                    <label>
                      Deskripsi
                      <textarea
                        name="description"
                        className={adminInput}
                        defaultValue={item?.description ?? ""}
                      />
                    </label>
                    <label>
                      Kategori
                      <select
                        name="category"
                        className={adminInput}
                        defaultValue={item?.category ?? "makanan"}
                      >
                        <option value="makanan">Makanan</option>
                        <option value="minuman">Minuman</option>
                      </select>
                    </label>
                    <label>
                      <input
                        name="is_available"
                        type="checkbox"
                        defaultChecked={item?.is_available ?? true}
                      />{" "}
                      Tersedia untuk dipesan
                    </label>
                    <label>
                      <input
                        name="is_active"
                        type="checkbox"
                        defaultChecked={item?.is_active ?? false}
                      />{" "}
                      Tampil di website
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
                    <ErrorMessage error={editor.error} />
                    <div className="flex flex-wrap items-center gap-3">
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
              </div>
            </div>
          </div>
        </form>

        {/* Fetch Menu */}
        <div className={anton.className}>
          <h1 className="text-lg">Menu kamu saat ini !</h1>
        </div>

        <div>
          <div className="admin-card-grid">
            {editor.rows.map((items) => {
              return (
                <div key={items.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border">
                  <div>
                    <ApiImage
                      image={items.image}
                      fallback={items.name}
                      placeholder="Gambar belum tersedia."
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-3 bg-[#FFF5E7] p-3 text-lg wrap-anywhere">
                    <p className="min-w-0 flex-1">
                      {items.name} · {rupiah(items.price)}
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={editor.busy}
                        onClick={() => editor.edit(items)}
                        className="min-h-11 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        Edit Menu
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${items.name}`}
                        disabled={editor.busy}
                        onClick={() => editor.remove(items)}
                        className="shrink-0 opacity-50 hover:opacity-100 hover:text-[#714521] active:scale-75 transition-all duration-150 inline-grid min-h-11 min-w-11 cursor-pointer place-items-center p-1 focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        <GoTrash />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
