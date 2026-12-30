import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/lib/context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tanis.to"),
  title: {
    default: "Tanış.to | Güvenli ve Modern Tanışma Platformu",
    template: "%s | Tanış.to",
  },
  description: "Tanış.to, gizlilik odaklı ve modern bir tanışma deneyimi sunar. Gerçek insanlar, gerçek bağlantılar.",
  keywords: ["tanışma", "dating", "güvenli tanışma", "online tanışma", "tanış.to"],
  authors: [{ name: "Tanış.to" }],
  creator: "Tanış.to",
  publisher: "Tanış.to",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    url: "https://tanis.to",
    title: "Tanış.to | Güvenli ve Modern Tanışma Platformu",
    description: "Tanış.to, gizlilik odaklı ve modern bir tanışma deneyimi sunar. Gerçek insanlar, gerçek bağlantılar.",
    siteName: "Tanış.to",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tanış.to | Güvenli ve Modern Tanışma Platformu",
    description: "Tanış.to, gizlilik odaklı ve modern bir tanışma deneyimi sunar.",
  },
  alternates: {
    canonical: "https://tanis.to",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
