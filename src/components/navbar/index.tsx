import { lilita } from "@/components/font/font";
import { NavbarAccount } from "@/components/api/session";
import Link from "next/link";

const link_navbar = [
  { id: "1", routing: "/tentang-kami", nama: "Tentang Kami" },
  { id: "2", routing: "/menu", nama: "Menu" },
  { id: "3", routing: "/hubungin-kami", nama: "Contact" },
];

export default function NavigationBar() {
  return (
    <div className={lilita.className}>
      <div className="text-[#714521] bg-[#FFF5E7]">
        <div className="flex flex-row justify-between border-b items-center max-xl:gap-4 max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:gap-0 max-lg:border-b-0 max-lg:px-4">
          <nav aria-label="Menu utama" className="max-lg:col-span-2 max-lg:row-start-2 max-lg:border-t max-lg:border-[#714521]/50">
            <div className="p-4 ml-4 max-xl:ml-0 max-lg:px-0 max-lg:py-1">
              <div className="flex flex-row gap-x-8 max-lg:justify-center max-lg:gap-x-6 max-sm:text-sm">
                {link_navbar.map((x) => {
                  return (
                    <div key={x.id}>
                      <Link
                        href={x.routing}
                        className="hover:underline max-xl:inline-flex max-xl:min-h-11 max-xl:items-center"
                      >
                        {x.nama}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </nav>

          <div className="mr-40 max-xl:mr-0 max-xl:shrink-0 max-lg:col-start-1 max-lg:row-start-1 max-lg:py-2">
            <Link
              href="/"
              className="max-xl:inline-flex max-xl:min-h-11 max-xl:items-center"
            >
              <picture>
                <source
                  media="(width < 64rem)"
                  srcSet="/logo/icon_makanan_coklat.png"
                />
                <img
                  src="/logo/logo_gabungan_makanan_coklat.png"
                  className="h-6 max-w-full object-contain object-left max-lg:h-12 max-lg:w-12 max-sm:h-10 max-sm:w-10"
                  alt="Makanan"
                />
              </picture>
            </Link>
          </div>

          <div className="flex items-center gap-3 max-xl:shrink-0 max-lg:col-start-2 max-lg:row-start-1 max-lg:gap-2 max-lg:py-2">
            <Link
              href="/keranjang"
              className="rounded-xl border-2 border-[#714521] px-4 py-2 text-sm text-[#714521] focus-visible:outline-2 focus-visible:outline-offset-2 max-lg:inline-flex max-lg:min-h-10 max-lg:items-center max-lg:px-3 max-lg:py-0 max-sm:px-2 max-sm:text-xs"
            >
              Keranjang
            </Link>
            <div className="border-l bg-[#714521] p-4 font-semibold text-[#FFF5E7] max-lg:rounded-xl max-lg:border-l-0 max-lg:px-3 max-lg:py-0 max-lg:text-sm max-sm:px-2 max-sm:text-xs">
              <NavbarAccount className="inline-flex min-h-6 items-center whitespace-nowrap max-xl:min-h-11 max-lg:min-h-10 focus-visible:outline-2 focus-visible:outline-offset-2" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
