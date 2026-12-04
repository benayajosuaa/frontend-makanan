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
          <NavigationBar />

          {/* Page  */}
          <div className="site-frame px-(--page-gutter) py-10 sm:py-14 lg:py-16">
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
                    <p className="mb-6 w-fit max-w-full rounded-xl border border-[#714521] bg-[#eed9bd] px-4 py-2 text-xl text-[#714521] wrap-anywhere">
                      {message}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {data?.map((item) => {
                    return (
                      <div
                        key={item.id}
                        className="bg-[#bc9576] rounded-4xl min-w-0 overflow-hidden"
                      >
                        {/* gambar */}
                        <div>
                          <ApiImage
                            image={item.image}
                            fallback={item.name}
                            placeholder="Gambar belum tersedia."
                            className="rounded-t-4xl object-[center_20%] aspect-[4/3] w-full object-cover"
                          />
                        </div>

                        {/* Penjelasan */}
                        <div className="flex flex-col gap-4 p-5 text-[#FFF5E7] wrap-anywhere sm:p-6">
                          {/* Nama */}
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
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
                                                                    min-h-11 max-w-full px-4 py-2 text-center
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
                  <h1 className="text-2xl lg:text-4xl wrap-anywhere">
                    MAU <span className="underline">REQUEST MAKANAN</span>{" "}
                    DILUAR MENU YANG ADA ? LANGSUNG SAJA UNTUK
                  </h1>
                </div>
              </div>

              {/* hubungi kami skrng */}
              <div className="flex justify-center pb-16 xl:pb-30">
                <Link
                  href="/hubungin-kami"
                  className={`${anton.className} inline-flex min-h-11 max-w-full items-center rounded-full border-2 border-[#714521] bg-[#fff5e7] px-6 py-2 text-center text-xl text-[#714521] shadow-[3px_4px_0_0_#714521] transition hover:bg-[#f5e5d0] active:translate-x-0.75 active:translate-y-1 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-2xl xl:text-4xl`}
                >
                  HUBUNGI KAMI SEKARANG !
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
