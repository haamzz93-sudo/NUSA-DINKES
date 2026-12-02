import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "NUSA Health AI - National Unified Smart Health Assistant",
  description: "Platform Asisten Kesehatan Cerdas Terintegrasi SATUSEHAT & Pemetaan GIS Puskesmas Jiwan",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="antialiased min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              <p>NUSA Health AI © 2026 • Terhubung Resmi dengan SATUSEHAT Kemenkes RI (Puskesmas Jiwan, Kab. Madiun)</p>
            </footer>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
