"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { nextBeijingReset } from "@/lib/daily";

// A refreshed server date remounts the keyed player, dropping any prefetched
// round from yesterday. A suspended tab can miss the midnight timer.
export function DailyReset({ day }: { day: string }) {
  const router = useRouter();
  useEffect(() => {
    const boundary = nextBeijingReset(day);
    let timer: number;
    const check = () => {
      window.clearTimeout(timer);
      const remaining = boundary - Date.now();
      if (remaining > 0) {
        timer = window.setTimeout(check, remaining);
      } else if (!document.hidden && navigator.onLine) {
        router.refresh();
      }
    };
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("online", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("online", check);
    };
  }, [day, router]);
  return null;
}
