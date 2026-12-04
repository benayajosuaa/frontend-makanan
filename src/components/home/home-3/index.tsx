import { lilita, patrick } from "@/components/font/font";

export default function ThirdHomePage() {
  return (
    <section className="border-y border-[#714521]">
      <div className="site-frame grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="relative min-h-[clamp(13rem,40vw,35rem)]">
          <img
            className="absolute inset-0 h-full w-full object-cover"
            src="/asset/rumahmakanan.png"
            alt=""
          />
        </div>
        <div className="flex flex-col justify-center gap-6 px-(--page-gutter) py-9 lg:py-14">
          <h2 className={`${lilita.className} text-3xl text-[#714521]`}>
            LOKASI KAMI
          </h2>
          <address className={`${patrick.className} text-[clamp(1.75rem,4vw,3.75rem)] leading-tight wrap-anywhere text-[#aa7549] not-italic`}>
            Jl. Kenanga Asri No. 17, RT 005/RW 003 <br />
            Kel. Cipete Selatan, Kec. Cilandak <br />
            Jakarta Selatan, DKI Jakarta 12410
          </address>
        </div>
      </div>
    </section>
  );
}
