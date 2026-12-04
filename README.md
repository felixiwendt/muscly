# Muscly

Trainingstracker fürs Gym, gebaut als Web-App (PWA), die sich auf dem Handy wie eine App auf den Home-Bildschirm legen lässt.

**Stack:** Next.js (App Router, TypeScript, Tailwind CSS), Supabase, Hosting auf Vercel.

## Lokal starten

```bash
npm install
cp .env.example .env.local   # Supabase-URL und Publishable Key eintragen
npm run dev
```

## Auf den Home-Bildschirm legen

- **iPhone (Safari):** Teilen → „Zum Home-Bildschirm“
- **Android (Chrome):** Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“

## Funktionen

- **Training:** Trainingstage des aktiven Plans starten, Übungen abhaken, pro Satz „Satz starten → Fertig → Gewicht/Wdh bestätigen“ (vorausgefüllt mit dem letzten Stand). Aufwärmsätze zählen nicht in die Statistik. Ein laufendes Training bleibt über die Leiste unten von überall erreichbar.
- **Pläne:** Pläne mit beliebig vielen Trainingstagen, pro Tag Übungen mit Ziel-Sätzen und Wdh-Bereich.
- **Fortschritt:** pro Übung Ø Wdh pro Satz seit der letzten Gewichtsänderung und Arbeitsgewicht über die gesamte Historie.
- **Übungen:** wiederverwendbare Übungen mit Muskelgruppe (farbiges Icon) und Compound/Isolation.

Login nur mit bestehendem Konto (Registrierung ist in Supabase abgeschaltet). Daten werden im Browser über Supabase mit Row Level Security geladen.

## Struktur

- `src/app/manifest.ts` – Web-App-Manifest (Name, Farben, Icons)
- `src/lib/supabase/` – Supabase-Clients für Browser und Server
- `src/lib/api.ts` – alle Datenbankzugriffe
- `src/components/auth-gate.tsx` – Login
- `supabase/migrations/` – Datenbankschema
- `scripts/generate-icons.mjs` – erzeugt die PNG-Icons in `public/icons/` aus `scripts/icon.svg`

## Vercel

Im Vercel-Projekt die Variablen `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` setzen.
