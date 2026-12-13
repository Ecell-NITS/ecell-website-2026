import type { Metadata } from "next";
import AdminNavigation from "./AdminNavigation";
import { X, Menu, LogOut, BarChart3, Users, FileText } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "Admin Panel",
  description: "E-Cell NIT Silchar administration panel.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  active,
  children,
}: {
  active: string;
  children: React.ReactNode;
}) {
  const { logout } = useAuth();

  const [isOpen, setIsOpen] = React.useState(false);

  const navItems = [
    { label: "Dashboard", href: "/admin", icon: BarChart3, id: "dashboard" },
    {
      label: "Users",
      href: "/admin/users",
      icon: Users,
      id: "users",
    },
    {
      label: "Blogs",
      href: "/admin/blogs",
      icon: FileText,
      id: "blogs",
    },
    {
      label: "Webinars",
      href: "/admin/webinars",
      icon: BarChart3,
      id: "webinars",
    },
    {
      label: "Messages",
      href: "/admin/messages",
      icon: BarChart3,
      id: "messages",
    },
    {
      label: "Modules",
      href: "/admin/modules",
      icon: BarChart3,
      id: "modules",
    },
  ];

  return (
    <>

      {/* Sidebar */}
      <AdminNavigation active={active} mobileMenu={false} />

      {/* Content */}
      {children}

      {/* ========== MOBILE/TABLET HEADER WITH HAMBURGER MENU ========== */}
      <div className="fixed top-0 right-0 left-0 z-40 border-b border-white/10 bg-[#0f152a] lg:hidden">
        <div className="flex items-center justify-between px-4 py-4 sm:px-6 2xl:px-8 2xl:py-5">
          <h1 className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-lg font-bold text-transparent sm:text-xl 2xl:text-2xl">
            Admin
          </h1>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="rounded-lg p-2 transition-colors hover:bg-white/10"
            aria-label="Toggle menu"
          >
            {isOpen ? (
              <X size={24} className="text-white" />
            ) : (
              <Menu size={24} className="text-white" />
            )}
          </button>
        </div>
      </div>

      {/* ========== MOBILE/TABLET DROPDOWN MENU ========== */}
      {isOpen && (
        <div
          className="fixed top-[60px] right-0 left-0 z-30 max-h-[calc(100vh-60px)] overflow-y-auto border-b border-white/10 bg-[#0f152a] shadow-lg sm:top-[68px] sm:max-h-[calc(100vh-68px)] lg:hidden"
        >
          <nav className="flex flex-col space-y-2 p-4 sm:p-6">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition-all duration-200 sm:py-4 sm:text-base 2xl:text-lg ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                      : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={20} className="2xl:h-5 2xl:w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Divider */}

            <div className="my-2 border-t border-white/10" />

            {/* Logout Button */}

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-white/60 transition-all duration-200 hover:bg-white/5 hover:text-white sm:py-4 sm:text-base 2xl:text-lg"
            >
              <LogOut size={20} className="2xl:h-5 2xl:w-5" />
              <span>Logout</span>
            </button>
          </nav>
        </div>
      )}

      {/* ========== CONTENT OFFSET FOR MOBILE HEADER ========== */}
      <div className="h-[60px] sm:h-[68px] lg:hidden" />
    </>
  );
}