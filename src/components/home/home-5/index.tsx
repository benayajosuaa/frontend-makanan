"use client";

import Link from "next/link";
import { lilita } from "@/components/font/font";
import { ApiImage, useApi } from "@/components/api/common";
import { imageUrl, type RecordData } from "@/lib/api";

export default function FifthHomePage() {
  const { data } = useApi<RecordData[]>("/menus?page=1");
  const featured = data?.find((menu) => imageUrl(menu.image?.url));

  return (
    <section className={lilita.className}>
      <div className="relative isolate grid overflow-hidden">
        {/* Layer 1: gambar */}
        <ApiImage
          image={featured?.image}
          fallback={featured?.name}
          className="absolute inset-0 h-full w-full object-cover !bg-[#714521]"
        />

        {/* Layer 2: overlay flat */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#714521]/50"
        />

        {/* Layer 3: konten */}
        <div className="site-frame relative z-10 flex min-h-64 flex-col justify-between gap-5 px-(--page-gutter) py-8 sm:min-h-96 sm:py-10">
          <h2 className="text-3xl tracking-wide text-white sm:text-4xl">
            LIHAT MAKANAN-MU
          </h2>

          <Link
            href="/menu"
            className="
              self-end inline-flex items-center justify-center
              cursor-pointer rounded-full
              border-2 border-[#714521]
              bg-[#FFF5E7] text-[#714521]
              min-h-11 max-w-full px-6 py-2 text-center sm:px-16 max-sm:text-xl
              text-2xl tracking-wide
              shadow-[3px_4px_0_0_#714521]
              transition-all duration-150
              hover:bg-[#F5E5D0]
              active:translate-x-0.75 active:translate-y-1 active:shadow-none
              focus-visible:outline-2 focus-visible:outline-offset-8
              focus-visible:outline-[#714521]
            "
          >
            PESAN DISINI
          </Link>
        </div>
      </div>
    </section>
  );
}
