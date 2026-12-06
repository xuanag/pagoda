"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLifeStore } from "@/store/useLifeStore";
import { useHasMounted, useNow } from "@/hooks/useHasMounted";
import { isJailed } from "@/components/layout/StationShell";

/** Stations show their own bars; the dashboard and the planner send a prisoner straight back to the cell. */
export function JailGuard() {
  const path = (usePathname() || "/").replace(/\/+$/, "") || "/";
  const router = useRouter();
  const mounted = useHasMounted();
  const now = useNow(2000);
  const jailUntil = useLifeStore((s) => s.jailUntil);
  const jailed = mounted && isJailed({ jailUntil }, now);

  useEffect(() => {
    if (jailed && (path === "/" || path === "/life-planner")) router.replace("/prison/");
  }, [jailed, path, router]);

  return null;
}
