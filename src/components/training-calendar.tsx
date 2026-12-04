"use client";

import { workoutDates } from "@/lib/api";
import { useData } from "@/lib/use-data";
import { Card } from "./ui";

const WEEKDAYS = ["M", "D", "M", "D", "F", "S", "S"];

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

/** Die letzten 4 Wochen (Mo–So), Trainingstage leuchten. */
export function TrainingCalendar() {
  const { data } = useData(async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7) - 21);
    const dates = await workoutDates(monday);
    return { today, monday, trained: new Set(dates.map((d) => dayKey(new Date(d)))) };
  }, []);

  if (!data) return <Card className="h-[184px] animate-pulse" />;
  const { today, monday, trained } = data;
  const days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
  const count = days.filter((d) => trained.has(dayKey(d))).length;
  const thisWeek = days.slice(21).filter((d) => trained.has(dayKey(d))).length;

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Letzte 4 Wochen</p>
        <p className="text-xs text-muted">
          <span className="font-mono font-semibold text-foreground">{count}</span> Trainings · diese Woche{" "}
          <span className="font-mono font-semibold text-foreground">{thisWeek}</span>
        </p>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="text-[10px] font-semibold text-muted">
            {w}
          </span>
        ))}
        {days.map((d) => {
          const on = trained.has(dayKey(d));
          const isToday = d.getTime() === today.getTime();
          const future = d > today;
          return (
            <span
              key={d.toISOString()}
              title={d.toLocaleDateString("de-DE")}
              className={`grid aspect-square place-items-center rounded-lg font-mono text-xs tabular-nums ${
                on ? "bg-accent font-bold text-background" : future ? "text-muted/30" : "bg-background text-muted"
              } ${isToday ? "ring-2 ring-foreground/70" : ""}`}
            >
              {d.getDate()}
            </span>
          );
        })}
      </div>
    </Card>
  );
}
