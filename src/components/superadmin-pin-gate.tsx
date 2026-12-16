"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Shield } from "lucide-react";

export function SuperAdminPinGate() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/superadmin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "PIN maestro incorrecto.");
        return;
      }

      router.refresh();
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center px-4">
      <div className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F172A] text-white">
            <Shield className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-base font-semibold text-[var(--ink-primary)]">
              Panel Maestro
            </h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              Acceso verificado por sesión segura
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="superadmin-pin-input"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              PIN maestro
            </label>
            <input
              id="superadmin-pin-input"
              type="password"
              inputMode="numeric"
              maxLength={32}
              autoFocus
              required
              placeholder="••••"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-center text-lg tracking-[0.2em] text-[var(--ink-primary)] tabular-nums focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] text-sm font-medium text-white disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Entrar al Panel Maestro</span>
          </button>
        </form>

        <div className="mt-5 border-t border-[var(--surface-border)] pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
