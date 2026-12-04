import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { AuthGate } from "@/components/auth-gate";
import { BottomNav } from "@/components/bottom-nav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Muscly",
  description: "Trainings im Gym schnell erfassen und Fortschritt verfolgen.",
  applicationName: "Muscly",
  appleWebApp: { capable: true, title: "Muscly", statusBarStyle: "black-translucent" },
  icons: {
    icon: [{ url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0d0c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="fixed inset-0 flex flex-col overflow-hidden">
        {/* Deckt die Statusleiste ab, damit beim Scrollen nichts darunter durchläuft. */}
        <div className="h-[env(safe-area-inset-top)] shrink-0 bg-background" />
        <AuthGate>
          <div id="scroller" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <main className="mx-auto w-full max-w-md px-5 pt-3 pb-10">{children}</main>
          </div>
          <Suspense>
            <BottomNav />
          </Suspense>
        </AuthGate>
      </body>
    </html>
  );
}
