import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "Tanış - Seçici Eşleşme, Gerçek Buluşma",
  description: "Tanış'ta amaç sonsuz mesajlaşma değil, gerçek buluşma. En az 3 foto ve yüz görünümü zorunlu. Doğrulama olmadan mesaj yok. Dating, BFF ve sosyal modlarıyla kapalı beta.",
  keywords: ["tanış", "dating", "eşleşme", "buluşma", "arkadaşlık", "bff", "sosyal"],
  authors: [{ name: "Tanış" }],
  openGraph: {
    title: "Tanış - Seçici Eşleşme, Gerçek Buluşma",
    description: "Gerçek buluşma odaklı dating uygulaması. En az 3 foto, doğrulama zorunlu.",
    url: "https://tanis.to",
    siteName: "Tanış",
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tanış - Seçici Eşleşme, Gerçek Buluşma",
    description: "Gerçek buluşma odaklı dating uygulaması.",
  },
  robots: {
    index: true,
    follow: true,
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
        {children}
      </body>
    </html>
  );
}
