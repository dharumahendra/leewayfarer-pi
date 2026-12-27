import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const overpass = Overpass({ subsets: ["latin"], variable: "--font-overpass" });

export const metadata: Metadata = {
  title: "Leewayfarer",
  description: "A travel savings planner whose target follows the exchange rate every day.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={overpass.variable}>
      <body className="bg-shallow text-base text-deep antialiased">
        {children}
        <Script src="https://sdk.minepi.com/pi-sdk.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
