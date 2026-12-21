"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Plug, SignIn, SignOut, SquaresFour, UserCircle } from "@phosphor-icons/react";
import { ThemeToggle } from "./ThemeToggle";
import { BrandMark } from "./BrandMark";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: SquaresFour },
  { href: "/integrations", label: "Evidence", icon: Plug },
  { href: "/profile", label: "Profile", icon: UserCircle },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [account, setAccount] = useState<{ displayName: string; email: string } | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const isOutingWorkspace = pathname?.startsWith("/o/") ?? false;

  useEffect(() => {
    let active = true;
    setAccountLoading(true);

    fetch("/api/v1/profile", { cache: "no-store" })
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) {
          setAccount(null);
          return;
        }
        const payload = (await response.json()) as {
          displayName?: string;
          email?: string;
        };
        setAccount(
          payload.displayName && payload.email
            ? { displayName: payload.displayName, email: payload.email }
            : null,
        );
      })
      .catch(() => {
        if (active) setAccount(null);
      })
      .finally(() => {
        if (active) setAccountLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      setAccount(null);
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="app-nav sticky top-0 z-50">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between px-5 sm:px-6">
        <Link href="/" className="group flex items-center gap-3" aria-label="AllIn home">
          <span className="brand-mark overflow-hidden"><BrandMark /></span>
          <span className="wordmark">AllIn</span>
          <span className="hidden border-l border-[var(--line)] pl-3 text-xs font-medium text-[var(--muted)] sm:inline-block">
            Private group planning
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-2">
          {!isOutingWorkspace && NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                href={item.href}
                data-active={active}
                className="nav-link flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm"
              >
                <Icon size={17} weight="duotone" aria-hidden="true" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}

          <ThemeToggle />

          {!accountLoading && account ? (
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              aria-label={`Sign out ${account.displayName}`}
              title={`Signed in as ${account.email}`}
              className="btn-secondary ml-1 px-3 py-2 text-xs sm:px-3.5 sm:text-sm disabled:opacity-50"
            >
              <SignOut size={17} weight="duotone" aria-hidden="true" />
              <span className="hidden sm:inline">{loggingOut ? "Signing out…" : "Sign out"}</span>
            </button>
          ) : !accountLoading ? (
            <Link
              href="/login"
              aria-label="Sign in"
              className="btn-primary ml-1 px-3 py-2 text-xs sm:px-3.5 sm:text-sm"
            >
              <SignIn size={17} weight="duotone" aria-hidden="true" />
              <span className="hidden sm:inline">Sign in</span>
            </Link>
          ) : (
            <span className="ml-1 h-9 w-9 rounded-lg bg-[var(--surface-soft)]" aria-hidden="true" />
          )}
        </nav>
      </div>
    </header>
  );
}
