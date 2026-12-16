"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect } from "react";

export function ActiveSessionGuard() {
  const pathname = usePathname();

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

  useEffect(() => {
    void checkSession();
    const interval = window.setInterval(() => void checkSession(), 5000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkSession();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [checkSession]);

  return null;
}
