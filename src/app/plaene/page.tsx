"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Chevron, Empty, ErrorBox, Input, Loading, PageHeader, Sheet } from "@/components/ui";
import { createPlan, listPlans } from "@/lib/api";
import { useData } from "@/lib/use-data";

export default function PlansPage() {
  const router = useRouter();
  const { data, error } = useData(listPlans, []);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [days, setDays] = useState(3);
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;

  return (
    <div>
      <PageHeader
        title="Pläne"
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            + Neu
          </Button>
        }
      />
      {data.length === 0 ? (
        <Empty>Erstelle deinen ersten Trainingsplan und lege fest, wie viele Trainingstage er hat.</Empty>
      ) : (
        <div className="flex flex-col gap-2">
          {data.map((p) => (
            <Link key={p.id} href={`/plaene/${p.id}`}>
              <Card className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="flex items-center gap-2 text-lg font-semibold">
                    {p.name}
                    {p.is_active && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
                        Aktiv
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted">
                    {p.plan_days.length} Trainingstage · {p.plan_days.reduce((a, d) => a + d.plan_day_exercises.length, 0)} Übungen
                  </p>
                </div>
                <Chevron />
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Neuer Plan">
        <div className="flex flex-col gap-5 pb-2">
          <Input placeholder="Name, z.B. Push Pull Legs" value={name} onChange={(e) => setName(e.target.value)} />
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Trainingstage</p>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setDays(n)}
                  className={`h-11 rounded-xl font-mono text-lg font-semibold ${days === n ? "bg-accent text-background" : "bg-surface text-muted"}`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <Button
            disabled={busy || !name.trim()}
            onClick={async () => {
              setBusy(true);
              const p = await createPlan(name.trim(), days);
              router.push(`/plaene/${p.id}`);
              setOpen(false);
              setName("");
              setBusy(false);
            }}
          >
            Plan erstellen
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
