import type { Metadata } from "next";
import "./globals.css";
import "./editor.css";

export const metadata: Metadata = {
  title: "PixelForge Studio - Professional Photo Editor",
  description: "A powerful browser-based photo editor with advanced retouching tools, adjustments, and export options. No signup required.",
  keywords: ["photo editor", "image editor", "online photo editor", "retouching", "image editing"],
  openGraph: {
    title: "PixelForge Studio - Professional Photo Editor",
    description: "Edit photos instantly in your browser. No signup required.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
