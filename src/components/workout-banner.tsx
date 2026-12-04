"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { AuthContext } from "@/lib/auth-context";
import { getRunningWorkout } from "@/lib/api";
import { duration } from "@/lib/format";
import type { Workout } from "@/lib/types";
import { useNow } from "@/lib/use-now";

/** Läuft ein Training, bleibt es von jeder Seite aus mit einem Tipp erreichbar. */
export function WorkoutBanner({ pathname }: { pathname: string }) {
  const [workout, setWorkout] = useState<Workout | null>(null);
  const now = useNow(workout ? 1000 : 0);

  const userId = useContext(AuthContext);

  useEffect(() => {
    if (userId) getRunningWorkout().then(setWorkout, () => setWorkout(null));
  }, [pathname, userId]);

  if (!workout || pathname === "/" || pathname.startsWith("/training")) return null;
  return (
    <Link
      href="/training"
      className="mx-auto flex max-w-md items-center justify-between gap-3 border-b border-border bg-accent/10 px-5 py-2.5 text-sm"
    >
      <span className="flex items-center gap-2 font-medium">
        <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
        {workout.name} läuft
      </span>
      <span className="font-mono tabular-nums text-accent">{duration(now - new Date(workout.started_at).getTime())}</span>
    </Link>
  );
}
