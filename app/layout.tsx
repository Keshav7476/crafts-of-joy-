import type { Metadata } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Crafts of Joy | Handmade Gifting by SHG Women",
  description:
    "Send anonymous handcrafted gifts made by Self-Help Group women during Crafts of Joy at BITS Pilani Goa Campus.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${instrumentSerif.variable}`}>
      <body className="font-sans min-h-screen bg-cream text-wood-900 antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
