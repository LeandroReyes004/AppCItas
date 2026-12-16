"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

const STORAGE_KEY = "booking-theme";

function applyTheme(theme: Theme) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", isDark ? "#09090B" : "#FAFAFA");
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
    setMounted(true);
  }, []);

  function handleSelect(next: Theme) {
    setTheme(next);
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label="Tema de la aplicación"
      className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-subtle)] p-1"
    >
      <button
        type="button"
        role="radio"
        aria-checked={mounted ? theme === "light" : true}
        onClick={() => handleSelect("light")}
        className={`flex h-12 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${
          !mounted || theme === "light"
            ? "border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--ink-primary)]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        }`}
      >
        <Sun className="h-4 w-4" />
        <span>Claro</span>
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={mounted ? theme === "dark" : false}
        onClick={() => handleSelect("dark")}
        className={`flex h-12 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${
          mounted && theme === "dark"
            ? "border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--ink-primary)]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        }`}
      >
        <Moon className="h-4 w-4" />
        <span>Oscuro</span>
      </button>
    </div>
  );
}
