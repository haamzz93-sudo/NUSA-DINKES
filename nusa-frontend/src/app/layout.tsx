import type { Metadata } from "next";
import { Poppins, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { SplashAndMaintenance } from "@/components/SplashAndMaintenance";
import { UiSoundProvider } from "@/components/UiSoundProvider";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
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
    <html lang="id" data-scroll-behavior="smooth" suppressHydrationWarning className={`${poppins.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-[#171717] dark:text-zinc-100 transition-colors duration-200 font-sans">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <AuthProvider>
            <SplashAndMaintenance />
            <UiSoundProvider />
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
