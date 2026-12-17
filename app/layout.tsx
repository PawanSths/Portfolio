import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./observatory.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter"
});
const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display"
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono"
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Pawan Shrestha | Computer Engineer",
  description:
    "Computer Engineering graduate working in software development, machine learning and AI. An interactive observatory of eight projects, from an urban sprawl forecasting model to a Roblox physics game.",
  openGraph: {
    title: "Pawan Shrestha | Personal Observatory",
    description: "Eight software projects, each one a world you can explore.",
    type: "website"
  }
};

export const viewport: Viewport = {
  themeColor: "#08080b",
  colorScheme: "dark"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} ${mono.variable}`} data-theme="dark">
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
