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

## Struktur

- `src/app/manifest.ts` – Web-App-Manifest (Name, Farben, Icons)
- `src/lib/supabase/` – Supabase-Clients für Browser und Server
- `scripts/generate-icons.mjs` – erzeugt die PNG-Icons in `public/icons/` aus `scripts/icon.svg`

## Vercel

Im Vercel-Projekt die Variablen `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` setzen.
