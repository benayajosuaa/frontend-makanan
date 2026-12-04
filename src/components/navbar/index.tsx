import { lilita } from "@/components/font/font";
import { NavbarAccount } from "@/components/api/session";
import Link from "next/link";

const links = [
  { href: "/tentang-kami", label: "Tentang Kami" },
  { href: "/menu", label: "Menu" },
  { href: "/hubungin-kami", label: "Contact" },
];

export default function NavigationBar() {
  return (
    <header className={`site-header ${lilita.className}`}>
      <div className="site-nav site-frame">
        <nav className="site-nav-links" aria-label="Menu utama">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className="hover:underline">
              {label}
            </Link>
          ))}
        </nav>
        <Link href="/" className="site-brand">
          <img
            src="/logo/logo_gabungan_makanan_coklat.png"
            className="h-auto w-full"
            alt="Makanan"
          />
        </Link>
        <div className="site-nav-actions">
          <Link
            href="/keranjang"
            className="inline-flex min-h-11 items-center rounded-xl border-2 border-[#714521] px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-4 sm:text-sm"
          >
            Keranjang
          </Link>
          <div className="rounded-lg bg-[#714521] px-2 text-[#fff5e7] sm:px-3">
            <NavbarAccount className="inline-flex min-h-11 items-center whitespace-nowrap text-xs sm:text-sm" />
          </div>
        </div>
      </div>
    </header>
  );
}
