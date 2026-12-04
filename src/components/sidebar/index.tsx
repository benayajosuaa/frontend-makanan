import { LogoutButton } from "@/components/api/session";
import { lilita, patrick } from "@/components/font/font";
import { RiLogoutBoxRLine } from "react-icons/ri";
import Link from "next/link";

const links = [
  { href: "/edit-menu", label: "Edit Menu" },
  { href: "/faq", label: "FAQ" },
  { href: "/banner", label: "banner" },
  { href: "/story", label: "story" },
  { href: "/rating", label: "rating" },
];

export default function SidebarAdmin() {
  return (
    <aside className={`admin-sidebar ${lilita.className}`}>
      <Link href="/dashboard" className="admin-home-link">
        DASHBOARD ADMIN
      </Link>
      <nav aria-label="Menu admin" className={patrick.className}>
        {links.map(({ href, label }) => (
          <Link key={href} href={href} className="hover:underline">
            {label}
          </Link>
        ))}
      </nav>
      <div className="admin-logout">
        <LogoutButton className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#fff5e7] px-3 py-2 text-sm text-[#714521]">
          Logout <RiLogoutBoxRLine aria-hidden="true" />
        </LogoutButton>
      </div>
    </aside>
  );
}
