import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Public_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NUSA Sehati - Dinas Kesehatan Kab. Madiun",
  description:
    "Platform Kesehatan Terpadu Masyarakat & Tenaga Kesehatan Dinas Kesehatan Kab. Madiun terintegrasi SATUSEHAT",
  icons: {
    icon: "/nusa-logo.jpg?v=2",
    shortcut: "/nusa-logo.jpg?v=2",
    apple: "/nusa-logo.jpg?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-scroll-behavior="smooth" suppressHydrationWarning className={`${plusJakartaSans.variable} ${publicSans.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased min-h-screen bg-[#f4f8fc] dark:bg-[#08101c] text-slate-900 dark:text-slate-100 transition-colors duration-200 font-sans">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
