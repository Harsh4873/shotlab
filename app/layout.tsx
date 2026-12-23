import type { Metadata, Viewport } from "next";

import { THEME_INIT_SCRIPT } from "./lib/theme";
import "./globals.css";

const siteUrl = new URL("https://harsh.bet/shotlab/");

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "ShotLab: basketball shot analysis",
    template: "%s - ShotLab",
  },
  description:
    "Measures your shooting form from a phone video and compares your makes with your misses. The video is analyzed on your device.",
  applicationName: "ShotLab",
  manifest: "manifest.webmanifest",
  alternates: {
    canonical: "https://harsh.bet/shotlab/",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ShotLab",
  },
  icons: {
    icon: [
      { url: "icons/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "icons/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    title: "ShotLab: basketball shot analysis",
    description:
      "Measures your shooting form from a phone video and compares your makes with your misses.",
    images: [{ url: "og.png", width: 1200, height: 630, alt: "ShotLab, with a diagram of the joints it measures at release" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ShotLab: basketball shot analysis",
    description: "Measures your shooting form from a phone video and compares your makes with your misses.",
    images: ["og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f3f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e11" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme is rewritten by the inline resolver below before the first
    // paint, so the server-rendered default will not match on light setups.
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
