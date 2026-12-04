"use client";
import { useApi, ErrorMessage, ApiImage } from "@/components/api/common";
import NavigationBar from "@/components/navbar";
import Footer from "@/components/footer";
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

export default function HomePage() {
  const { data, loading, error } = useApi("/stories/current");
  return (
    <div className={patrick.className}>
      <div className="bg-[#f9ead4]">
        <NavigationBar />

        {data?.image?.url ? (
          <ApiImage
            image={data.image}
            className="w-full h-[clamp(13rem,40vw,35rem)] object-cover object-[center_10%]"
            placeholder="Gambar cerita belum tersedia."
          />
        ) : null}

        {/* Paragraf */}
        <div className="mx-auto max-w-5xl px-(--page-gutter) py-10 sm:py-14">
          <ErrorMessage error={error} />
          {loading ? (
            <p role="status">Memuat cerita…</p>
          ) : !error && !data ? (
            <p>Cerita belum dipublikasikan.</p>
          ) : (
            data && (
              <>
                <h1 className={`${lilita.className} mb-6 text-2xl text-[#714521] wrap-anywhere sm:text-4xl`}>{data.title}</h1>
                <div className="space-y-8">
                  {data.paragraphs?.map((paragraph: string, index: number) => (
                    <p
                      key={index}
                      className="text-xl text-[#714521] wrap-anywhere sm:text-2xl xl:text-3xl"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </>
            )
          )}
        </div>

        {/* Footer */}
        <div>
          <Footer />
        </div>
      </div>
    </div>
  );
}
