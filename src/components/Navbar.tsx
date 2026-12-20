"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Plug, User, LogIn } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { BrandMark } from "./BrandMark";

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
          <span className="brand-mark overflow-hidden"><BrandMark /></span>
          <span className="wordmark">AllIn</span>
          <span className="hidden border-l border-[var(--line)] pl-3 text-xs font-medium text-[var(--muted)] sm:inline-block">
            Private planning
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
                className="nav-link flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm"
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
            className="btn-primary ml-1 px-3 py-2 text-xs sm:px-3.5 sm:text-sm"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign in</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
