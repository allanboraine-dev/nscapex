"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bot,
  HardDriveDownload,
  Moon,
  ShieldCheck,
  Sun,
  Swords,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "APS Twin", icon: Activity },
  { href: "/ghost", label: "Ghost AI", icon: Bot },
  { href: "/arena", label: "Arena", icon: Swords },
  { href: "/arena#vault", label: "Offline Vault", icon: HardDriveDownload },
];

const SECONDARY_ITEMS = [
  { href: "/parent", label: "Parent Portal", icon: Users },
  { href: "/sponsor", label: "CSI Sponsor", icon: ShieldCheck },
  { href: "/admin", label: "Admin Console", icon: ShieldCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isLightExam, setIsLightExam] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("nsc-apex-theme");
    if (saved === "light-exam") {
      document.documentElement.classList.add("light-exam");
      setIsLightExam(true);
    }

    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const toggleTheme = () => {
    const next = !isLightExam;
    setIsLightExam(next);
    if (next) {
      document.documentElement.classList.add("light-exam");
      localStorage.setItem("nsc-apex-theme", "light-exam");
    } else {
      document.documentElement.classList.remove("light-exam");
      localStorage.setItem("nsc-apex-theme", "dark");
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 apex-card border-r">
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              NA
            </div>
            <div>
              <p className="font-bold text-sm tracking-tight">NSC Apex</p>
              <p className="text-[11px] apex-muted">Matric Exam OS</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle Exam Paper Light Mode"
            className="p-2 rounded-lg border border-slate-700/60 hover:bg-slate-800/50 transition"
          >
            {isLightExam ? (
              <Moon className="w-4 h-4 text-slate-700" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider apex-muted">
            Core Modules
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href.split("#")[0];
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "hover:bg-slate-800/50 apex-muted hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider apex-muted">
            Portals & Ops
          </p>
          {SECONDARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "hover:bg-slate-800/50 apex-muted hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center gap-2 text-xs">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Online Sync Active</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-400 font-medium">Offline Vault Mode</span>
              </>
            )}
          </div>
          <p className="text-[11px] apex-muted">
            Engineered by Boraine Tech (Pty) Ltd
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">
        <div className="md:hidden flex items-center justify-between px-4 py-3 apex-card border-b sticky top-0 z-30">
          <Link href="/" className="font-bold text-sm flex items-center gap-2">
            <span className="w-7 h-7 rounded-md bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
              NA
            </span>
            NSC Apex
          </Link>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                isOnline
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-amber-500/15 text-amber-400"
              }`}
            >
              {isOnline ? "Online" : "Offline"}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className="p-1.5 rounded-lg border border-slate-700/60"
            >
              {isLightExam ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 apex-card border-t grid grid-cols-4 h-16">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href.split("#")[0];
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                active ? "text-blue-500" : "apex-muted"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
