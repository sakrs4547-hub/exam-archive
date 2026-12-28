import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const arabicFont = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const monoFont = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "المَرصَد الأكاديمي — أرشيف وتحليل الامتحانات | كينج مريوط",
  description:
    "منصة أرشيف وتحليل الامتحانات السابقة والمحاضرات والسكاشن للمعهد العالي للهندسة والتكنولوجيا — كينج مريوط (72 امتحان، 10 مواد، 6 سنين + ملحق 2019).",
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
      data-theme="navy"
      suppressHydrationWarning
      className={`${arabicFont.variable} ${monoFont.variable}`}
    >
      <body className="antialiased">
        <div className="ambient-bg" aria-hidden="true" />
        <div className="grain" aria-hidden="true" />
        <div className="shell min-h-screen flex flex-col">{children}</div>
        <Toaster
          position="bottom-left"
          richColors
          dir="rtl"
          toastOptions={{
            style: {
              background: "var(--bg-surface-2)",
              color: "var(--ink)",
              border: "1px solid var(--line-strong)",
              fontFamily: "var(--font-arabic), sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
