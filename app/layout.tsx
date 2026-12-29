import type { Metadata } from "next";
import { Fraunces, Nunito } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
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
    <html
      lang="en"
      data-page="rose"
      className={`${fraunces.variable} ${nunito.variable}`}
    >
      <body className="font-sans min-h-screen bg-desk text-ink antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
