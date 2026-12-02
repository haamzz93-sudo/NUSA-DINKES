"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { PanelShell } from "./PanelShell";

const PUBLIC_ROUTES = ["/", "/login"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublic = PUBLIC_ROUTES.includes(pathname);

  if (isPublic) {
    return (
      <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 dark:border-slate-800 py-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-white/60 dark:bg-slate-900/50">
          <p>
            NUSA Sehati © 2026 • Dinas Kesehatan Kabupaten Madiun • Terintegrasi SATUSEHAT Kemenkes RI (IHS: 1000122846)
          </p>
        </footer>
      </div>
    );
  }

  return <PanelShell>{children}</PanelShell>;
}
