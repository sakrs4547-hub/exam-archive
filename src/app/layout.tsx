import type { Metadata } from "next";
import {
  Amiri,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
  IBM_Plex_Mono,
} from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const displayFont = Amiri({
  variable: "--font-display",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  display: "swap",
});

const arabicFont = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const sansFont = IBM_Plex_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const monoFont = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "المَرصَد الأكاديمي — أرشيف امتحانات كينج مريوط",
  description:
    "أرشيف تحريري ورقمي للامتحانات السابقة والمحاضرات والسكاشن — المعهد العالي للهندسة والتكنولوجيا، كينج مريوط (72 امتحاناً و67 وثيقة أصلية).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme="light"
      suppressHydrationWarning
      className={`${displayFont.variable} ${arabicFont.variable} ${sansFont.variable} ${monoFont.variable}`}
    >
      <body className="antialiased">
        {children}
        <Toaster
          position="bottom-left"
          dir="rtl"
          toastOptions={{
            style: {
              background: "var(--bg-surface)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
              borderRadius: "6px",
              fontFamily: "var(--font-arabic), var(--font-sans), sans-serif",
              fontSize: "13px",
              boxShadow: "var(--shadow-popover)",
            },
          }}
        />
      </body>
    </html>
  );
}
