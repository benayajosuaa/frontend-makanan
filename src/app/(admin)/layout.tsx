import { Guard } from "@/components/api/session";
import Sidebar from "@/components/sidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-layout bg-[#fff5e7] text-[#714521]">
      <Guard admin>
        <Sidebar />
        <div className="admin-content">{children}</div>
      </Guard>
    </div>
  );
}
