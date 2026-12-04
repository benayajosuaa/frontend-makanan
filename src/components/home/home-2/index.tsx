"use client";
import { useApi, ErrorMessage, Pager } from "@/components/api/common";
import type { RecordData } from "@/lib/api";
import { useRef, useState } from "react";
import { Lilita_One, Patrick_Hand } from "next/font/google";
import { Anton } from "next/font/google";
import { IoIosArrowForward } from "react-icons/io";
import { IoIosArrowBack } from "react-icons/io";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
});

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

const buttonClass = `
  cursor-pointer rounded-2xl border border-[#714521]
  bg-[#E8D3BB] px-6 py-3 text-lg text-[#714521]
  transition-colors duration-150
  hover:bg-[#DCC1A3] active:bg-[#CFAC88]
  focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#714521]
`;

export default function SecondHomePage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, meta } = useApi<RecordData[]>(`/ratings?page=${page}&per_page=100`);
  const reviews = data ?? [];
  const sliderRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: number) => {
    const slider = sliderRef.current;
    const firstCard = slider?.firstElementChild;
    if (!slider || !(firstCard instanceof HTMLElement)) return;
    const distance = firstCard.offsetWidth + 20;

    slider.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  return (
    <div className="site-frame p-15 pt-30 pb-30 max-xl:px-10 max-xl:py-20 max-sm:px-6 max-sm:py-14">
      <div>
        <div className="flex flex-col gap-y-5">
          {/* Judul */}
          <div className={lilita.className}>
            <h1 className="text-3xl text-[#714521] ">
              APA KATA MEREKA <br /> TENTANG MAKANAN KAMI
            </h1>
          </div>
          <div className={patrick.className}>
            <h3 className="text-xl text-[#714521]">
              Cerita dari meja makan mereka, tentang rasa yang bikin ingin
              kembali.
            </h3>
          </div>

          {/* Card */}
          <div
            ref={sliderRef}
            className="flex gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-none [&::-webkit-scrollbar]:hidden"
          >
            <ErrorMessage error={error} />
            {loading && <p role="status">Memuat…</p>}
            {reviews.map((review) => (
              <div
                key={review.id}
                className={`
                                ${patrick.className}
                                flex min-h-70 w-full sm:w-80 xl:w-96 shrink-0 snap-start flex-col
                                rounded-3xl border border-[#714521] p-6 text-[#714521]
                            `}
              >
                <p className={`${anton.className} text-lg`}>
                  {review.score} / 5
                </p>

                <div className="mt-6 flex-1 text-xl leading-relaxed wrap-anywhere">
                  “{review.comment}”
                </div>

                <div className="mt-8">
                  <p className="text-xl wrap-anywhere">{review.display_name}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Disini Button */}
          <div className="flex gap-3">
            <button
              type="button"
              aria-label="Sebelumnya"
              className={buttonClass}
              onClick={() => scroll(-1)}
            >
              <IoIosArrowBack aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Berikutnya"
              className={buttonClass}
              onClick={() => scroll(1)}
            >
              <IoIosArrowForward aria-hidden="true" />
            </button>
          </div>
        </div>
      {(page > 1 || (meta?.total_pages ?? 0) > 1) && <Pager page={page} meta={meta} onChange={setPage}/>}
</div>
    </div>
  );
}
