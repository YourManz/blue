import type { Metadata } from "next";
import { DM_Serif_Display, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Providers from "@/components/Providers";
import { auth } from "@/lib/auth";

const serif = DM_Serif_Display({
  weight: "400",
  variable: "--font-dm-serif",
  subsets: ["latin"],
  display: "swap",
});

const sans = IBM_Plex_Sans({
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex",
  subsets: ["latin"],
  display: "swap",
});

const mono = IBM_Plex_Mono({
  weight: ["400"],
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "BLUE — Broad Learning Universal Education",
  description: "A free, open platform for practical, hierarchical how-to knowledge.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen flex flex-col bg-ink text-parchment font-sans">
        <Providers>
          <Nav session={session} />
          <main className="flex-1">{children}</main>
        </Providers>
        <footer className="border-t border-wire mt-16">
          <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
            <span className="font-serif text-gold text-sm">BLUE</span>
            <span className="font-mono text-xs text-smoke tracking-widest uppercase">
              Free knowledge for everyone
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
