"use client";

import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";

const DISMISS_KEY = "ios-install-prompt-dismissed";

export function IosInstallPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) === "1") return;
      const ua = window.navigator.userAgent;
      const isIos = /iPad|iPhone|iPod/.test(ua);
      const isSafari =
        /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
      const isStandalone =
        (window.navigator as Navigator & { standalone?: boolean })
          .standalone === true ||
        window.matchMedia("(display-mode: standalone)").matches;

      if (isIos && isSafari && !isStandalone) {
        setVisible(true);
      }
    } catch {
      // Ignore browser environment detection errors
    }
  }, []);

  if (!visible) return null;

  function dismiss() {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <div className="fixed bottom-20 left-4 right-4 z-30 mx-auto max-w-md rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 lg:hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--ink-primary)]">
            <Share className="h-4 w-4" />
          </span>
          <p className="text-xs leading-relaxed text-[var(--ink-primary)]">
            <span className="font-semibold">Instala tu agenda en iPhone:</span>{" "}
            1. Toca el ícono Compartir en Safari — 2. Elige &ldquo;Agregar a
            pantalla de inicio&rdquo; para recibir avisos de citas.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Cerrar aviso"
          className="rounded-lg p-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
