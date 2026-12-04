"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiImage, useApi } from "@/components/api/common";
import type { RecordData } from "@/lib/api";
import { Lilita_One, Patrick_Hand } from "next/font/google";

const lilita = Lilita_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-lilita",
  display: "swap",
});

const patrick = Patrick_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-patrick",
  display: "swap",
});

export default function FirstHomePage() {
  const { data, error, loading } = useApi<RecordData[]>("/banners");
  const [bannerIndex, setBannerIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const bannerCount = data?.length ?? 0;
  const banner = bannerCount ? data?.[bannerIndex % bannerCount] : undefined;

  useEffect(() => {
    if (bannerCount < 2 || paused) return;
    const timer = window.setInterval(() => {
      setBannerIndex((index) => (index + 1) % bannerCount);
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [bannerCount, paused]);
  const target = banner?.button_url as string | undefined;
  const validTarget =
    target && (/^\/(?![/\\])/.test(target) || /^https:\/\//i.test(target));
  return (
    <div className={patrick.className}>
      {/* Lebar & tinggi mengikuti ukuran layar */}
      <div
        className="home-hero relative isolate grid w-full items-end overflow-hidden bg-[#714521]"
      >
        {/* Gambar background */}
        {data?.map((slide, index) => (
          <div
            key={slide.id ?? index}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${index === bannerIndex % bannerCount ? "opacity-100" : "opacity-0"}`}
          >
            <ApiImage
              image={slide.image}
              className="absolute inset-0 h-full w-full object-cover object-center !bg-[#714521]"
            />
          </div>
        ))}

        {/* Gradient overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(113,69,33,0.4),rgba(113,69,33,0.05))]"
        />

        {bannerCount > 1 && (
          <button
            type="button"
            className="absolute right-4 bottom-4 z-20 min-h-11 rounded-full bg-[#FFF5E7] px-4 text-sm text-[#714521] focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? "Lanjutkan pergantian banner" : "Jeda pergantian banner"}
          >
            {paused ? "Lanjutkan" : "Jeda"}
          </button>
        )}

        {/* Konten */}
        <div key={bannerIndex} onFocusCapture={() => setPaused(true)} className="home-hero-content site-frame relative z-10 flex w-full flex-col gap-5 pl-[calc(var(--page-gutter)+31px)] pr-[calc(var(--page-gutter)+16px)] pt-[clamp(2rem,7vh,7rem)] pb-[calc(clamp(2rem,7vh,7rem)+51px)] text-white">
          {/* Judul */}
          <h1 className={`${lilita.className} max-w-4xl wrap-anywhere text-[clamp(2rem,5vw,5rem)] leading-tight`}>
            {banner?.title || "MAKANAN"}
          </h1>

          {banner?.subtitle && (
            <p className="max-w-2xl wrap-anywhere text-lg sm:text-2xl">{banner.subtitle}</p>
          )}
          {!banner && (
            <p role="status" className="max-w-2xl wrap-anywhere text-lg sm:text-2xl">
              {loading
                ? "Memuat banner…"
                : error
                  ? "Banner belum bisa dimuat."
                  : "Belum ada banner aktif."}
            </p>
          )}

          {/* Button */}
          {banner?.button_label && target && validTarget && (
            <div>
              <Link
                href={target}
                className="
                inline-flex items-center justify-center
                cursor-pointer rounded-full
                border-2 border-[#714521]
                bg-[#FFF5E7] text-[#714521]
                min-h-11 max-w-full px-6 py-2 text-center wrap-anywhere sm:px-12 lg:px-20
                text-2xl font-bold tracking-wide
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
                {banner.button_label}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
