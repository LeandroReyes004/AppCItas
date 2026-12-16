"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Loader2, Lock } from "lucide-react";

type OwnerLoginCardProps = {
  compact?: boolean;
};

export function OwnerLoginCard({ compact = false }: OwnerLoginCardProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, pin }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo iniciar sesión.");
        return;
      }

      try {
        if (data.role === "superadmin") {
          localStorage.setItem("booking-superadmin-unlocked", "1");
        } else if (data.slug) {
          localStorage.setItem(`booking-admin-pin-ok:${data.slug}`, "1");
        }
      } catch {
        // Ignore storage errors
      }

      router.push(data.redirectTo);
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white">
          <Lock className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            Iniciar sesión
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            Accede al panel de tu negocio
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label
            htmlFor="login-identifier"
            className="block text-xs font-medium text-[var(--ink-secondary)]"
          >
            ID de empresa, enlace o WhatsApp
          </label>
          <input
            id="login-identifier"
            type="text"
            required
            autoComplete="username"
            placeholder="Ej. EMP-001 o barberia-el-clasico"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-pin"
            className="block text-xs font-medium text-[var(--ink-secondary)]"
          >
            PIN de acceso
          </label>
          <input
            id="login-pin"
            type="password"
            inputMode="numeric"
            maxLength={32}
            required
            autoComplete="current-password"
            placeholder="••••"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base tracking-[0.2em] text-[var(--ink-primary)] tabular-nums placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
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
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Entrando...</span>
            </>
          ) : (
            <>
              <span>Entrar a mi panel</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {!compact && (
        <div className="mt-5 border-t border-[var(--surface-border)] pt-4 text-center text-xs text-[var(--ink-secondary)]">
          ¿Aún no registras tu negocio?{" "}
          <Link
            href="/registro"
            className="font-medium text-[var(--ink-primary)] underline-offset-4 hover:underline"
          >
            Crear cuenta gratis
          </Link>
        </div>
      )}
    </div>
  );
}
