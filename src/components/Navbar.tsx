"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Plug, User, LogIn, Sparkles } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/integrations", label: "Swiggy MCP", icon: Plug },
  { href: "/profile", label: "Profile", icon: User },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="app-nav sticky top-0 z-50">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between px-5 sm:px-6">
        <Link href="/" className="group flex items-center gap-3" aria-label="AllIn home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/40 bg-gradient-to-br from-amber-300 to-orange-500 text-zinc-950 shadow-[0_0_1.5rem_rgba(255,177,27,0.2)] transition-transform duration-200 group-hover:rotate-6">
            <Sparkles className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="text-[1.08rem] font-bold tracking-[-0.03em] text-zinc-900 dark:text-white">
            AllIn
          </span>
          <span className="hidden rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[9px] font-extrabold tracking-[0.14em] text-amber-700 dark:text-amber-300 sm:inline-block">
            PRIVATE PLANNING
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
                data-active={active}
                className="nav-link flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium sm:px-3 sm:text-sm"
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
            className="btn-primary ml-1 px-2.5 py-2 text-xs sm:px-3.5 sm:text-sm"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign In</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
