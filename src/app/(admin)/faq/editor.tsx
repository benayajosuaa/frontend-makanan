"use client";
import { useContentEditor, adminInput } from "@/components/api/content-editor";
import { ErrorMessage } from "@/components/api/common";
import { anton, lilita, patrick } from "@/components/font/font";
import { HiPencilSquare } from "react-icons/hi2";
import { FaPlus } from "react-icons/fa6";
import { FaTrash } from "react-icons/fa";

export default function FaqPageAdmin() {
  const editor = useContentEditor("faqs");
  return (
    <div className={patrick.className}>
      <div className="space-y-6 text-[#714521]">
        {/* Header */}
        <div className={lilita.className}>
          <h1 className="text-3xl font-bold text-[#714521]">FAQ Toko</h1>
          <span className={anton.className}>
            <p className="mt-2 text-[#714521]">
              Kostumisasi pertanyaan-pertanyaan yang mungkin akan ditanyakan
            </p>
          </span>
        </div>

        {/* Edit Section */}
        <div>
          <form
            ref={editor.formRef}
            key={editor.version}
            onSubmit={editor.save}
            className="border p-4 rounded-lg"
          >
            <div className="flex flex-row gap-x-10">
              <div className="w-full flex flex-col gap-y-4">
                <div className="text-xl font-semibold">
                  <h1>Tambah FAQ toko mu !</h1>
                </div>

                <div className="flex flex-col gap-y-10 w-full">
                  <div className="w-full flex flex-col ">
                    {/* Pertanyaan */}
                    <div className="">
                      <h1 className="opacity-80">Masukan Pertanyaan</h1>
                    </div>
                    <textarea
                      onInput={(e) => {
                        const target = e.currentTarget;
                        target.style.height = "auto";
                        target.style.height = `${target.scrollHeight}px`;
                      }}
                      className="w-full min-w-0 resize-none overflow-hidden border-b bg-[#FFF5E7] p-2 focus:outline-none"
                      name="question"
                      required
                      defaultValue={editor.current?.question}
                      placeholder="Apakah semua menu di restoran ini 100% Halal?"
                    />
                    {/* jawaban */}
                    <div className="pt-4">
                      <h1 className="opacity-80">Masukan Jawaban</h1>
                    </div>
                    <textarea
                      onInput={(e) => {
                        const target = e.currentTarget;
                        target.style.height = "auto";
                        target.style.height = `${target.scrollHeight}px`;
                      }}
                      className="w-full min-w-0 resize-none overflow-hidden border-b bg-[#FFF5E7] p-2 focus:outline-none"
                      name="answer"
                      required
                      defaultValue={editor.current?.answer}
                      placeholder="Ya, seluruh bahan baku, proses pengolahan, hingga peralatan masak kami telah tersertifikasi Halal dan bebas dari kandungan babi maupun alkohol"
                    />
                  </div>

                  <label>
                    Urutan
                    <input
                      name="sort_order"
                      type="number"
                      min="0"
                      className={adminInput}
                      defaultValue={editor.current?.sort_order ?? 0}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="is_active"
                      defaultChecked={editor.current?.is_active ?? false}
                    />{" "}
                    Aktif
                  </label>
                  <ErrorMessage error={editor.error} />
                  <div className="flex flex-wrap justify-end gap-3">
                    {editor.current && (
                      <button type="button" onClick={editor.reset}>
                        Batal
                      </button>
                    )}
                    <button
                      disabled={editor.busy || editor.loading}
                      className="bg-[#714521] gap-x-4 flex flex-row justify-center items-center  text-[#FFF5E7] min-h-11 px-5 py-2 rounded-xl"
                    >
                      <span>{editor.current ? "Simpan" : "Tambahkan"}</span>
                      <span>
                        <FaPlus />
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>

        {editor.loading && <p role="status">Memuat FAQ…</p>}
        {/* Fetch Menu */}
        <div className={anton.className}>
          <h1 className="text-lg">Pertanyaan kamu saat ini !</h1>
        </div>

        <div>
          <div className="flex flex-col gap-x-10 gap-y-2">
            {editor.rows.map((items) => {
              return (
                <div key={items.id} className="border rounded-2xl">
                  <div className="flex flex-col sm:flex-row">
                    {/* FAQ */}
                    <div className="flex min-w-0 flex-1 flex-col p-3 wrap-anywhere">
                      <div className=" w-full">
                        <h1 className="text-xl">
                          pertanyaan: {items.question}
                        </h1>
                      </div>

                      <div className="my-3 h-[1px] w-full bg-[#714521]" />

                      <div className="">
                        <p>jawaban: {items.answer}</p>
                      </div>
                    </div>
                    {/* ACTION */}
                    <div className="flex shrink-0 flex-wrap items-start gap-2 p-3 sm:flex-col">
                      <button
                        type="button"
                        disabled={editor.busy}
                        onClick={() => editor.edit(items)}
                        className="flex items-center justify-center gap-x-2 border rounded-lg min-h-11 px-4 py-1 text-lg"
                      >
                        <span>Edit</span>
                        <span>
                          <HiPencilSquare />
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={editor.busy}
                        onClick={() => editor.remove(items)}
                        className="flex bg-[#714521] text-[#FFF5E7] items-center justify-center gap-x-2 border rounded-lg min-h-11 px-4 py-1 text-lg"
                      >
                        <span>Hapus</span>
                        <span>
                          <FaTrash />
                        </span>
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
