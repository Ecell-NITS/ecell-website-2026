"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

const ALLOWED_PATHS_FOR_TEAM_LEADER = ["/admin/team", "/admin/settings"];

interface AdminGuardProps {
  children: ReactNode;
}

export default function AdminGuard({ children }: AdminGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isTeamLeaderPath = ALLOWED_PATHS_FOR_TEAM_LEADER.some((path) =>
    pathname.startsWith(path),
  );

  const isAllowed =
    !loading &&
    !!user &&
    user.role !== "CLIENT" &&
    (user.role !== "TEAM_LEADER" || isTeamLeaderPath);

  useEffect(() => {
    if (loading) return;

    // If no user logged in, send to login
    if (!user) {
      router.push("/login");
      return;
    }

    // CLIENT role - block from all admin pages
    if (user.role === "CLIENT") {
      toast.error("Access denied. Admin privileges required.");
      router.push("/");
      return;
    }

    // TEAM_LEADER role - only allow specific paths
    if (user.role === "TEAM_LEADER" && !isTeamLeaderPath) {
      toast.error("No access. Team leads can only access their team page.");
      router.push("/admin/team");
    }

    // ADMIN and SUPERADMIN - allow access
  }, [user, loading, router, pathname, isTeamLeaderPath]);

  // Show nothing while loading or while redirecting
  if (!isAllowed) return null;

  return <>{children}</>;
}
