"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Lock } from "lucide-react";
import { TenantAvatar } from "@/components/tenant-avatar";

type OwnerPinGateProps = {
  slug: string;
  name: string;
  accentColor: string;
  logoUrl: string | null;
};

export function OwnerPinGate({
  slug,
  name,
  accentColor,
  logoUrl,
}: OwnerPinGateProps) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/owner-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, pin }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "PIN incorrecto.");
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
          <TenantAvatar
            name={name}
            accentColor={accentColor}
            logoUrl={logoUrl}
            size="md"
          />
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-[var(--ink-primary)]">
              {name}
            </h1>
            <p className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)]">
              <Lock className="h-3 w-3" />
              <span>Acceso protegido del dueño</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div>
            <label
              htmlFor="owner-pin-input"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Ingresa tu PIN de acceso
            </label>
            <input
              id="owner-pin-input"
              type="password"
              inputMode="numeric"
              maxLength={12}
              autoFocus
              required
              placeholder="••••"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-center text-lg tracking-[0.3em] text-[var(--ink-primary)] tabular-nums focus:border-[var(--ink-primary)] focus:outline-none"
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
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 text-sm font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: accentColor }}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Entrar al panel</span>
          </button>
        </form>

        <div className="mt-5 border-t border-[var(--surface-border)] pt-4 text-center">
          <Link
            href={`/${slug}`}
            className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            Volver a la página de reservas
          </Link>
        </div>
      </div>
    </main>
  );
}
