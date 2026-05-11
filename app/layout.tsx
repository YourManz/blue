import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Providers from "@/components/Providers";
import { auth } from "@/lib/auth";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "BLUE — Broad Learning Universal Education",
  description: "A free, open platform for practical, hierarchical how-to knowledge.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-gray-50 text-gray-900">
        <Providers>
          <Nav session={session} />
          <main className="flex-1">{children}</main>
        </Providers>
        <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500">
          BLUE — Free knowledge for everyone.
        </footer>
      </body>
    </html>
  );
}
