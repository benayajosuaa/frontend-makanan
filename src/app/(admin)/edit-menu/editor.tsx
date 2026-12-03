"use client";
import {
  useContentEditor,
  ImageField,
  adminInput,
} from "@/components/api/content-editor";
import { ApiImage, ErrorMessage, Pager } from "@/components/api/common";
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
            <div className="flex flex-row gap-x-10">
              <div className="basis-3/10">
                <ImageField current={item} />
              </div>
              <div className="basis-7/10">
                <div className="flex flex-col gap-y-4">
                  <div className="text-xl font-semibold">
                    <h1>Tambah Menu !</h1>
                  </div>

                  <div className="flex flex-col gap-y-10">
                    <div className="basis-8/10 flex flex-col ">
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
                    <div className="basis-2/10">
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
              </div>
            </div>
          </div>
        </form>

        {/* Fetch Menu */}
        <div className={anton.className}>
          <h1 className="text-lg">Menu kamu saat ini !</h1>
        </div>

        <div>
          <div className="grid grid-cols-4 gap-x-10 gap-y-10">
            {editor.rows.map((items) => {
              return (
                <div key={items.id} className="flex flex-col border">
                  <div>
                    <ApiImage
                      image={items.image}
                      fallback={items.name}
                      placeholder="Gambar belum tersedia."
                      className="h-60 w-full object-cover"
                    />
                  </div>
                  <div className="text-lg flex flex-row justify-between items-center p-2 bg-[#FFF5E7] ">
                    <div>
                      <p>
                        {items.name} · {rupiah(items.price)}
                      </p>
                      <button
                        type="button"
                        disabled={editor.busy}
                        onClick={() => editor.edit(items)}
                        className="hover:underline"
                      >
                        Edit Menu
                      </button>
                    </div>
                    <div>
                      <button
                        type="button"
                        aria-label={`Hapus ${items.name}`}
                        disabled={editor.busy}
                        onClick={() => editor.remove(items)}

                        className="opacity-50 hover:opacity-100 hover:text-[#714521] active:scale-75 transition-all duration-150 cursor-pointer p-1"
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

        <Pager
          page={editor.page}
          meta={editor.meta}
          onChange={editor.setPage}
        />
      </div>
    </div>
  );
}
