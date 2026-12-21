"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "@phosphor-icons/react";

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("allin_theme");
    const isDark = saved ? saved === "dark" : false;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  }, []);

  function toggle() {
    if (dark === null) return;
    const next = !dark;
    setDark(next);
    localStorage.setItem("allin_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark === null ? "Loading theme preference" : dark ? "Switch to light mode" : "Switch to dark mode"}
      disabled={dark === null}
      className="btn-ghost h-9 w-9 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"
    >
      {dark === null ? <span className="h-4 w-4 rounded-full bg-[var(--line)]" aria-hidden="true" /> : dark ? <Sun size={18} weight="duotone" aria-hidden="true" /> : <Moon size={18} weight="duotone" aria-hidden="true" />}
    </button>
  );
}
