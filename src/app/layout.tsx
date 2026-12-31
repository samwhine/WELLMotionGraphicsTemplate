import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "@fontsource-variable/outfit/index.css";
import "@fontsource-variable/playfair-display/index.css";
import "@fontsource-variable/lora/index.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/source-serif-4/index.css";
import "@fontsource-variable/oswald/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "@fontsource-variable/caveat/index.css";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/anton/400.css";
import "@fontsource/archivo-black/400.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "@fontsource/patrick-hand/400.css";
import "@fontsource/permanent-marker/400.css";
import "@fontsource/noto-color-emoji/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "WELL Motion - Motion Graphics Template",
  description:
    "102 ready-to-use motion graphics templates: chat, notifications, photo collages, charts, mockups, titles, tutorials, loop backgrounds, and social media. Edit, export MP4/WebM alpha/PNG sequence, or continue in the Studio timeline. All processed in the browser.",
  applicationName: "WELL Motion",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/favicon.png", sizes: "512x512" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
