"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";

export function ActiveSessionGuard() {
  const pathname = usePathname();
  const router = useRouter();

  const checkSession = useCallback(async () => {
    if (pathname === "/login") return;

    try {
      const response = await fetch("/api/auth/session", {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) return;
      const session = await response.json();

      if (session?.user?.accountDisabled) {
        window.location.assign("/login?reason=disabled");
      }
    } catch {
      // A transient network issue should not end the current session.
    }
  }, [pathname]);

  const refreshCurrentModule = useCallback(() => {
    if (pathname !== "/login" && document.visibilityState === "visible") {
      router.refresh();
    }
  }, [pathname, router]);

  useEffect(() => {
    if (pathname === "/login") return;

    void checkSession();
    const interval = window.setInterval(() => void checkSession(), 5000);
    const refreshInterval = window.setInterval(refreshCurrentModule, 10000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void checkSession();
        refreshCurrentModule();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      window.clearInterval(refreshInterval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [checkSession, pathname, refreshCurrentModule]);

  return null;
}
