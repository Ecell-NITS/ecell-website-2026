/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

const ALLOWED_PATHS_FOR_TEAM_LEADER = ["/admin/team", "/admin/settings"];

export default function AdminGuard() {
  const { user, loading } = useAuth();
  const router = useRouter();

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
    if (user.role === "TEAM_LEADER") {
      const isAllowedPath = ALLOWED_PATHS_FOR_TEAM_LEADER.some((path) =>
        router.pathname.startsWith(path),
      );

      if (!isAllowedPath) {
        toast.error("No access. Team leads can only access their team page.");
        router.push("/admin/team");
        return;
      }
    }

    // ADMIN and SUPERADMIN - allow access
  }, [user, loading, router]);

  // Return null while loading or after check completes
  return null;
}
