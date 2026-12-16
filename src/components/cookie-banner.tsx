"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "reservas-cookies-ack";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(CONSENT_KEY) !== "1") {
        setVisible(true);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  if (!visible) return null;

  function handleAck() {
    setVisible(false);
    try {
      localStorage.setItem(CONSENT_KEY, "1");
    } catch {
      // Ignore storage error
    }
  }

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-md rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-3.5 sm:left-auto sm:right-5 sm:max-w-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
          Usamos solo cookies esenciales de sesión y seguridad.{" "}
          <Link
            href="/cookies"
            className="font-medium text-[var(--ink-primary)] underline underline-offset-2"
          >
            Ver política
          </Link>
        </p>
        <button
          type="button"
          onClick={handleAck}
          className="shrink-0 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
