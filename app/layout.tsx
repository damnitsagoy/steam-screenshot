import type { Metadata, Viewport } from "next";
import { Archivo, Inter, Instrument_Serif, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Variable width axis: 62% (condensed) to 125% (expanded) from one file.
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap", axes: ["wdth"] });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});
// Labels and small print on the cards (replaces the old monospace).
const label = Space_Grotesk({ subsets: ["latin"], variable: "--font-label", display: "swap" });

export const metadata: Metadata = {
  title: "Steam Wrapped — your year on Steam",
  description: "Your Steam year as shareable 9:16 cards. Pick which games count, then download or share.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0c0c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${archivo.variable} ${serif.variable} ${label.variable}`}>
      <body className="min-h-screen bg-ink text-white antialiased">{children}</body>
    </html>
  );
}
