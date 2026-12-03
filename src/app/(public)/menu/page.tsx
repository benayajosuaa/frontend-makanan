"use client";
import { useState } from "react";
import { ApiImage, useApi, ErrorMessage, Pager } from "@/components/api/common";
import { rupiah, RecordData } from "@/lib/api";
import { anton, lilita, patrick } from "@/components/font/font";
import Link from "next/link";
import NavigationBar from "@/components/navbar";
import Footer from "@/components/footer";

export default function MenuPage() {
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const { data, error, loading, meta } = useApi<RecordData[]>(
    `/menus?page=${page}`,
  );
  function add(item: RecordData) {
    try {
      const cart: RecordData[] = JSON.parse(
        localStorage.getItem("makanan-cart") || "[]",
      );
      const existing = cart.find((row) => row.menu_id === item.id);
      if (existing) existing.quantity = Math.min(99, existing.quantity + 1);
      else cart.push({ menu_id: item.id, name: item.name, quantity: 1 });
      localStorage.setItem("makanan-cart", JSON.stringify(cart));
      setMessage(`${item.name} ditambahkan ke keranjang.`);
    } catch {
      setMessage("Keranjang tidak dapat disimpan.");
    }
  }
  return (
    <div>
      <div className={patrick.className}>
        <div className="bg-[#FFF5E7] text-[#714521]">
          {/* Navbar */}
          <div className="z-20 fixed w-full">
            <NavigationBar />
          </div>

          {/* Page  */}
          <div className="pt-30 p-15 max-xl:px-10 max-xl:pb-10 max-md:pt-36 max-sm:px-6">
            <div className="flex flex-col gap-y-5">
              {/* title */}
              <div className={lilita.className}>
                <h1 className="text-5xl max-sm:text-4xl">MAKANAN KAMI</h1>
              </div>

              {/* Keterangan tambahan */}
              <div>
                <h1 className="text-2xl max-xl:text-xl max-xl:wrap-anywhere">
                  Pilih makanan yang paling cocok dengan seleramu !
                </h1>
              </div>

              {/* List menu */}
              <div className="pt-10">
                <ErrorMessage error={error} />
                {loading && <p role="status">Memuat menu…</p>}
                {!loading && !error && !data?.length && (
                  <p>Menu belum tersedia.</p>
                )}
                <div role="status" aria-atomic="true">
                  {message && (
                    <p className="mb-6 w-fit max-w-full rounded-xl border border-[#714521] bg-[#eed9bd] px-4 py-2 text-xl text-[#714521]">
                      {message}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-x-10 gap-y-10 max-xl:grid-cols-2 max-xl:gap-6 max-sm:grid-cols-1">
                  {data?.map((item) => {
                    return (
                      <div
                        key={item.id}
                        className="bg-[#bc9576] rounded-4xl max-xl:min-w-0"
                      >
                        {/* gambar */}
                        <div>
                          <ApiImage
                            image={item.image}
                            fallback={item.name}
                            placeholder="Gambar belum tersedia."
                            className="rounded-t-4xl object-[center_20%] h-100 w-full object-cover max-xl:h-80 max-sm:h-auto max-sm:aspect-[4/3]"
                          />
                        </div>

                        {/* Penjelasan */}
                        <div className="text-[#FFF5E7] p-8 pt-5 pb-8 gap-y-5 flex flex-col w-auto max-xl:p-6 max-sm:p-5">
                          {/* Nama */}
                          <div className="flex flex-row justify-between max-xl:flex-wrap max-xl:gap-3">
                            {/* nama */}
                            <div className={anton.className}>
                              <span className="text-2xl max-xl:text-xl max-xl:wrap-anywhere">
                                {item.name}
                              </span>
                            </div>
                            {/* harga */}
                            <div className={lilita.className}>
                              <span className="text-2xl max-xl:text-xl max-xl:wrap-anywhere">
                                {rupiah(item.price)}
                              </span>
                            </div>
                          </div>

                          {item.description && <p>{item.description}</p>}
                          <p>
                            {item.category === "minuman"
                              ? "Minuman"
                              : "Makanan"}
                          </p>
                          <div className="flex justify-center items-center mt-1">
                            <button
                              type="button"
                              disabled={!item.is_available}
                              onClick={() => add(item)}
                              className="
                                                                    inline-flex items-center justify-center
                                                                    cursor-pointer rounded-full
                                                                    border-2 border-[#714521]
                                                                    bg-[#FFF5E7] text-[#714521]
                                                                    px-6 py-2 xl:px-10 max-xl:max-w-full max-xl:min-h-11 max-xl:px-4
                                                                    text-sm font-bold tracking-wide
                                                                    shadow-[3px_4px_0_0_#714521]
                                                                    transition-all duration-150
                                                                    hover:bg-[#F5E5D0]
                                                                    active:translate-x-0.75
                                                                    active:translate-y-1
                                                                    active:shadow-none
                                                                    focus-visible:outline-2
                                                                    focus-visible:outline-offset-8
                                                                    focus-visible:outline-[#714521]
                                                                "
                            >
                              {item.is_available
                                ? "TAMBAH KE KERANJANG"
                                : "Habis"}
                            </button>
                          </div>
                        </div>

                        {/* button tambah ke keranjang */}
                      </div>
                    );
                  })}
                </div>
              </div>

              {(meta?.total_pages ?? 0) > 1 && (
                <Pager page={page} meta={meta} onChange={setPage} />
              )}
              {/* Lainnya */}
              <div className="flex items-center justify-center pt-30 max-xl:pt-16">
                <div className={lilita.className}>
                  <h1 className="text-4xl max-xl:text-3xl max-sm:text-2xl">
                    MAU <span className="underline">REQUEST MAKANAN</span>{" "}
                    DILUAR MENU YANG ADA ? LANGSUNG SAJA UNTUK
                  </h1>
                </div>
              </div>

              {/* hubungi kami skrng */}
              <div className="pb-30 max-xl:pb-16">
                <Link href="/hubungin-kami" className={anton.className}>
                  <div className="flex justify-center items-center mt-1">
                    <button
                      type="button"
                      className="
                                                inline-flex items-center justify-center
                                                cursor-pointer rounded-full
                                                border-2 border-[#714521]
                                                bg-[#FFF5E7] text-[#714521]
                                                px-6 py-2 xl:px-10 max-xl:max-w-full max-xl:min-h-11 max-xl:px-4
                                                text-4xl font-bold tracking-wide max-xl:text-2xl max-sm:text-xl
                                                shadow-[3px_4px_0_0_#714521]
                                                transition-all duration-150
                                                hover:bg-[#F5E5D0]
                                                active:translate-x-0.75
                                                active:translate-y-1
                                                active:shadow-none
                                                focus-visible:outline-2
                                                focus-visible:outline-offset-8
                                                focus-visible:outline-[#714521]
                                            "
                    >
                      HUBUNGI KAMI SEKARANG !
                    </button>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div>
            <Footer />
          </div>
        </div>
      </div>
    </div>
  );
}
