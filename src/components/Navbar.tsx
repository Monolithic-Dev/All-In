"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Plug, User, LogIn } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/integrations", label: "Swiggy MCP", icon: Plug },
  { href: "/profile", label: "Profile", icon: User },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#09090b]/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-xs font-extrabold tracking-tighter text-zinc-950 shadow-lg shadow-amber-500/20">
            AI
          </div>
          <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
            AllIn
          </span>
          <span className="hidden rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300 sm:inline-block">
            Enterprise
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-2">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                aria-label={item.label}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition sm:px-3 sm:text-sm ${
                  active
                    ? "bg-black/5 text-amber-600 dark:bg-white/10 dark:text-amber-300"
                    : "text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}

          <ThemeToggle />

          <Link
            href="/login"
            aria-label="Sign in"
            className="ml-1 flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 shadow-md shadow-amber-500/20 transition hover:brightness-110 sm:px-3.5 sm:text-sm"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign In</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
