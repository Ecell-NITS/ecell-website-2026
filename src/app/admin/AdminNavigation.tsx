"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  FileText,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  UsersRound,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import adminApi from "@/lib/adminApi";

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  roles: string[];
}

interface AdminNavigationProps {
  active?: string;
}

const ADMIN_ROLES = ["ADMIN", "SUPERADMIN"];

const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    roles: ADMIN_ROLES,
  },
  {
    id: "users",
    label: "Users",
    href: "/admin/users",
    icon: Users,
    roles: ADMIN_ROLES,
  },
  {
    id: "team",
    label: "Team",
    href: "/admin/team",
    icon: UsersRound,
    roles: [...ADMIN_ROLES, "TEAM_LEADER"],
  },
  {
    id: "blogs",
    label: "Blogs",
    href: "/admin/blogs",
    icon: FileText,
    roles: ADMIN_ROLES,
  },
  {
    id: "email",
    label: "Email",
    href: "/admin/email",
    icon: Mail,
    roles: ADMIN_ROLES,
  },
  {
    id: "recruitment",
    label: "Recruitment",
    href: "/admin/recruitment",
    icon: ClipboardList,
    roles: ADMIN_ROLES,
  },
  {
    id: "messages",
    label: "Messages",
    href: "/admin/messages",
    icon: MessageSquare,
    roles: ADMIN_ROLES,
  },
  {
    id: "webinars",
    label: "Webinars",
    href: "/admin/webinars",
    icon: Video,
    roles: ADMIN_ROLES,
  },
  {
    id: "modules",
    label: "Modules",
    href: "/admin/modules",
    icon: Layers,
    roles: ADMIN_ROLES,
  },
];

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function AdminNavigation({ active }: AdminNavigationProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();

  // Restore the saved desktop sidebar state.
  useEffect(() => {
    setCollapsed(window.localStorage.getItem("adminNavCollapsed") === "1");
  }, []);

  // Tell the page content to move when the sidebar collapses.
  useEffect(() => {
    document.body.classList.toggle("admin-nav-collapsed", collapsed);
    window.localStorage.setItem("adminNavCollapsed", collapsed ? "1" : "0");
    return () => {
      document.body.classList.remove("admin-nav-collapsed");
    };
  }, [collapsed]);

  const activeId =
    active ??
    (pathname === "/admin"
      ? "dashboard"
      : (pathname.split("/")[2] ?? "dashboard"));

  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter((item) => user && item.roles.includes(user.role)),
    [user],
  );

  // Unread messages badge: load only for ADMIN and SUPERADMIN.
  useEffect(() => {
    if (!isAdmin) {
      setUnreadCount(0);
      return;
    }

    let cancelled = false;

    const loadCount = async () => {
      try {
        const res = await adminApi.get<{ count: number }>(
          "/api/query/unread-count",
        );
        if (!cancelled) setUnreadCount(res.data.count ?? 0);
      } catch {
        // Keep the last count if the request fails.
      }
    };

    void loadCount();

    const onUpdated = () => void loadCount();
    window.addEventListener("queries:updated", onUpdated);
    const timer = window.setInterval(() => void loadCount(), 60000);

    return () => {
      cancelled = true;
      window.removeEventListener("queries:updated", onUpdated);
      window.clearInterval(timer);
    };
  }, [isAdmin, pathname]);

  return (
    <>
      <aside
        className={`fixed top-0 left-0 hidden h-screen flex-col border-r border-white/10 bg-gradient-to-b from-[#0f152a] to-[#0a0f1a] transition-[width,padding] duration-200 lg:flex ${
          collapsed ? "w-20 items-center p-4" : "w-64 p-6 2xl:w-72 2xl:p-8"
        }`}
      >
        {/* Logo + collapse toggle */}
        <div
          className={`mb-8 flex w-full items-center ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          {!collapsed && (
            <h1 className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-xl font-bold text-transparent 2xl:text-2xl">
              Admin
            </h1>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? "Expand menu" : "Collapse menu"}
            aria-label={collapsed ? "Expand admin menu" : "Collapse admin menu"}
            className="rounded-lg p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            {collapsed ? (
              <PanelLeftOpen size={20} />
            ) : (
              <PanelLeftClose size={20} />
            )}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="w-full flex-1 space-y-2 2xl:space-y-3">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;

            return (
              <Link
                key={item.id}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center rounded-lg text-sm transition-all duration-200 ${
                  collapsed
                    ? "justify-center px-2 py-3"
                    : "gap-3 px-4 py-3 2xl:px-5 2xl:py-4 2xl:text-base"
                } ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="relative flex flex-shrink-0 items-center justify-center">
                  <Icon size={18} className="2xl:h-5 2xl:w-5" />
                  {collapsed && item.id === "messages" && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-red-500" />
                  )}
                </span>
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && item.id === "messages" && (
                  <UnreadBadge count={unreadCount} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Logout Button */}
        <button
          onClick={logout}
          title={collapsed ? "Logout" : undefined}
          className={`flex w-full items-center rounded-lg text-sm text-white/60 transition-all duration-200 hover:bg-white/5 hover:text-white ${
            collapsed
              ? "justify-center px-2 py-3"
              : "gap-3 px-4 py-3 2xl:px-5 2xl:py-4 2xl:text-base"
          }`}
        >
          <LogOut size={18} className="flex-shrink-0 2xl:h-5 2xl:w-5" />
          {!collapsed && <span>Logout</span>}
        </button>
      </aside>

      {/* ========== MOBILE/TABLET HEADER WITH HAMBURGER MENU ========== */}
      <div className="fixed top-0 right-0 left-0 z-40 border-b border-white/10 bg-[#0f152a] lg:hidden">
        <div className="flex items-center justify-between px-4 py-4 sm:px-6 2xl:px-8 2xl:py-5">
          <h1 className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-lg font-bold text-transparent sm:text-xl 2xl:text-2xl">
            Admin
          </h1>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="relative rounded-lg p-2 transition-colors hover:bg-white/10"
            aria-label="Toggle menu"
          >
            {isOpen ? (
              <X size={24} className="text-white" />
            ) : (
              <Menu size={24} className="text-white" />
            )}
            {!isOpen && unreadCount > 0 && (
              <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-red-500" />
            )}
          </button>
        </div>
      </div>

      {/* ========== MOBILE/TABLET DROPDOWN MENU ========== */}
      {isOpen && (
        <div className="fixed top-[60px] right-0 left-0 z-30 max-h-[calc(100vh-60px)] overflow-y-auto border-b border-white/10 bg-[#0f152a] shadow-lg sm:top-[68px] sm:max-h-[calc(100vh-68px)] lg:hidden">
          <nav className="flex flex-col space-y-2 p-4 sm:p-6">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeId === item.id;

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
                  {item.id === "messages" && (
                    <UnreadBadge count={unreadCount} />
                  )}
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
