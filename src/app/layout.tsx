import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/index.css";
import "@fontsource/noto-color-emoji/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "WELL Motion — Motion Graphics Template",
  description:
    "92 template motion graphics siap pakai: chat, notifikasi, kolase foto, chart, mockup, judul, tutorial, background loop, dan sosmed. Edit, export MP4/WebM alpha/PNG sequence, atau lanjutkan di Studio timeline. Semua diproses di browser.",
  applicationName: "WELL Motion",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/favicon.png", sizes: "512x512" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#07080b",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
