"use client";

import { useEffect, useState } from "react";

/** Aktuelle Zeit (0 bis zum ersten Tick), tickt alle `interval` ms (0 = nur einmal setzen). */
export function useNow(interval = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = interval ? setInterval(tick, interval) : undefined;
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [interval]);
  return now;
}
