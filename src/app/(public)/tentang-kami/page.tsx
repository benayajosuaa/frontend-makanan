"use client";
import { useApi, ErrorMessage } from "@/components/api/common";
import { imageUrl } from "@/lib/api";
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

        {/* Imgae */}
        <div>
          <img
            src={imageUrl(data?.image?.url) || "/asset/rumahmakanan3.png"}
            onError={(e) => {
              if (!e.currentTarget.src.endsWith("/asset/rumahmakanan3.png"))
                e.currentTarget.src = "/asset/rumahmakanan3.png";
            }}
            className="w-screen h-140 object-cover object-[center_10%] max-xl:w-full max-md:h-100 max-md:pt-28"
            alt={data?.image?.alt || ""}
          />
        </div>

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
