import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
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
    <html lang="id" data-scroll-behavior="smooth" suppressHydrationWarning className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`}>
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
