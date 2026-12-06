"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { WorkoutBanner } from "./workout-banner";

const icon = (d: string) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const items = [
  { href: "/", label: "Training", icon: icon("M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12") },
  { href: "/fortschritt", label: "Fortschritt", icon: icon("M3 17l6-6 4 4 8-8M15 7h6v6") },
  { href: "/plaene", label: "Pläne", icon: icon("M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01") },
  { href: "/uebungen", label: "Übungen", icon: icon("M4 5h16v14H4zM4 10h16M9 5v14") },
];

export function BottomNav() {
  const pathname = usePathname();

  // Der Inhalt scrollt in #scroller, nicht im Fenster: bei Seitenwechsel nach oben.
  useEffect(() => {
    document.getElementById("scroller")?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <nav className="shrink-0 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]">
      <WorkoutBanner pathname={pathname} />
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" || pathname.startsWith("/training") : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  active ? "text-accent" : "text-muted"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
