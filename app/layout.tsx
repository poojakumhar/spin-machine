import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./face.css";

// Fonts are bundled in app/fonts (not fetched from Google at build time, which made deploys fail now and then).
const display = localFont({
  src: [
    { path: "./fonts/rozha-one-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/rozha-one-devanagari-400-normal.woff2", weight: "400", style: "normal" },
  ],
  variable: "--font-display", display: "block",
});
const word = localFont({
  src: [
    { path: "./fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-word", display: "block",
});
const body = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-body", display: "swap",
});

export const metadata: Metadata = { title: "Slot Machine" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${word.variable}`}>
      <body>{children}</body>
    </html>
  );
}
