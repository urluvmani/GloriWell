import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5173"),
  title: { default: "GloriWell — Fine Jewellery", template: "%s · GloriWell" },
  description: "GloriWell — necklaces, earrings, tops, bracelets and rings. Try them on virtually before you buy. Cash on delivery all over Pakistan.",
  openGraph: { siteName: "GloriWell", type: "website", images: ["/hero/rings-original.jpg"] },
};

export const viewport: Viewport = { themeColor: "#f4eee6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
