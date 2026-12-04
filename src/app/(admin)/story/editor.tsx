"use client";
import {
  useContentEditor,
  ImageField,
  adminInput,
} from "@/components/api/content-editor";
import { ErrorMessage } from "@/components/api/common";
import { anton, lilita, patrick } from "@/components/font/font";
import { BsPencilSquare } from "react-icons/bs";

export default function StoryPageAdmin() {
  const editor = useContentEditor("story");
  const item = editor.current;
  return (
    <div className={patrick.className}>
      <div className="space-y-6 text-[#714521]">
        {/* Header */}
        <div className={lilita.className}>
          <h1 className="text-3xl font-bold text-[#714521]">CERITA BISNIS</h1>
          <span className={anton.className}>
            <p className="mt-2 text-[#714521]">Kostumisasi cerita bisnis mu</p>
          </span>
        </div>

        {/* Edit Section */}
        <form
          inert={editor.loading || Boolean(editor.readError)}
          key={editor.version + ":" + (item?.updated_at ?? item?.id ?? "")}
          ref={editor.formRef}
          onSubmit={editor.save}
        >
          <div className="border w-full p-4 rounded-lg">
            <div className="flex flex-col gap-y-5 w-full">
              <div className="">
                <ImageField current={item} allowRemove />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-y-2 pt-10 pb-20">
            <label>
              Judul
              <input
                name="title"
                required
                defaultValue={item?.title}
                className={adminInput}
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
            <ErrorMessage error={editor.error} />
            <div className={anton.className}>
              <h1 className="text-lg">Tuliskan ceritanya</h1>
            </div>

            <div>
              <textarea
                className="border-b min-h-44 w-full resize-y sm:min-h-56 bg-[#FFF5E7] p-2 focus:outline-none"
                name="paragraphs"
                required
                defaultValue={item?.paragraphs?.join("\n\n")}
                placeholder="Kisah kami berawal dari ..."
              />
            </div>

            <div>
              <button
                disabled={
                  editor.busy || editor.loading || Boolean(editor.readError)
                }
                className="bg-[#714521] gap-x-4 flex flex-row justify-center items-center min-h-11 text-[#FFF5E7] px-5 py-2 rounded-xl"
              >
                <span>Edit / Tambah Kisah</span>
                <span>
                  <BsPencilSquare />
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
