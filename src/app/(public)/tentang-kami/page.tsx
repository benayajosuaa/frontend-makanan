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
        <div className="z-20 fixed w-full">
          <NavigationBar />
        </div>

        {data?.image?.url ? (
          <ApiImage
            image={data.image}
            className="w-screen h-140 object-cover object-[center_10%] max-xl:w-full max-md:h-100 max-md:pt-28"
            placeholder="Gambar cerita belum tersedia."
          />
        ) : (
          <div className="h-28 md:h-20" aria-hidden="true" />
        )}

        {/* Paragraf */}
        <div className="p-20 max-xl:px-10 max-xl:py-14 max-sm:px-6">
          <ErrorMessage error={error} />
          {loading ? (
            <p role="status">Memuat cerita…</p>
          ) : !error && !data ? (
            <p>Cerita belum dipublikasikan.</p>
          ) : (
            data && (
              <>
                <h1 className={lilita.className}>{data.title}</h1>
                <div className="space-y-8">
                  {data.paragraphs?.map((paragraph: string, index: number) => (
                    <p
                      key={index}
                      className="text-3xl text-[#714521] max-xl:text-2xl max-sm:text-xl max-xl:wrap-anywhere"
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
