import type { Metadata } from "next";
import AdminNavigation from "./AdminNavigation";
import AdminGuard from "./AdminGuard";

export const metadata: Metadata = {
  title: "Admin Panel",
  description: "E-Cell NIT Silchar administration panel.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminGuard>
      <AdminNavigation />
      {children}
    </AdminGuard>
  );
}
