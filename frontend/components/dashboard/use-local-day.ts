import { useEffect, useState } from "react";
import { calendarDay } from "@/lib/workspace";

export function useLocalDay() {
  const [day, setDay] = useState(() => calendarDay(new Date()));
  useEffect(() => {
    let timer: number;
    function sync() {
      const now = new Date();
      setDay(calendarDay(now));
      // Local midnight may be 23 or 25 hours away on DST transitions.
      const next = new Date(now);
      next.setHours(24, 0, 0, 0);
      window.clearTimeout(timer);
      timer = window.setTimeout(sync, next.getTime() - now.getTime());
    }
    sync();
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return day;
}
