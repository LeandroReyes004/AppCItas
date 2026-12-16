import Link from "next/link";
import { Calendar, ChevronRight, Clock, Plus, Shield } from "lucide-react";
import { TenantAvatar } from "@/components/tenant-avatar";
import { listTenants } from "@/db/queries";
import { formatTime12h } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const allTenants = await listTenants(true);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-8 md:max-w-2xl md:px-6 md:py-12">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
            Directorio local
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Negocios disponibles
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Elige un negocio para reservar o registra una empresa nueva.
          </p>
        </div>

        <Link
          href="/registro"
          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 text-xs font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          <span>Registrar empresa</span>
        </Link>
      </header>

      {allTenants.length === 0 ? (
        <section className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5">
          <p className="text-sm font-medium text-[var(--ink-primary)]">
            Aún no hay negocios activos
          </p>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Registra el primero desde{" "}
            <Link
              href="/registro"
              className="font-medium text-[var(--ink-primary)] underline"
            >
              /registro
            </Link>{" "}
            o ejecuta{" "}
            <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-xs">
              npm run db:seed
            </code>
            .
          </p>
        </section>
      ) : (
        <ul className="space-y-4">
          {allTenants.map((tenant) => (
            <li
              key={tenant.id}
              className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 md:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <TenantAvatar
                      name={tenant.name}
                      accentColor={tenant.accentColor}
                      logoUrl={tenant.logoUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-semibold text-[var(--ink-primary)]">
                          {tenant.name}
                        </h2>
                        <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-secondary)] tabular-nums">
                          {tenant.companyCode}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[var(--ink-secondary)]">
                        {tenant.category} · /{tenant.slug}
                      </p>
                    </div>
                  </div>

                  {tenant.address && (
                    <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                      {tenant.address}
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {formatTime12h(tenant.openTime)} –{" "}
                      {formatTime12h(tenant.closeTime)}
                    </span>
                    <span>·</span>
                    <span>Turnos de {tenant.slotDurationMin} min</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Link
                  href={`/${tenant.slug}`}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white transition-opacity active:opacity-90"
                  style={{ backgroundColor: tenant.accentColor }}
                >
                  <Calendar className="h-4 w-4" />
                  <span>Reservar cita</span>
                </Link>
                <Link
                  href={`/${tenant.slug}/admin`}
                  className="inline-flex h-12 w-full items-center justify-center gap-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)] active:bg-[var(--surface-subtle)]"
                >
                  <span>Panel del dueño</span>
                  <ChevronRight className="h-4 w-4 text-[var(--ink-secondary)]" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <footer className="mt-auto flex items-center justify-between border-t border-[var(--surface-border)] pt-6 text-xs text-[var(--ink-secondary)]">
        <span>Plataforma multi-tenant de reservas</span>
        <Link
          href="/superadmin"
          className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)] hover:underline"
        >
          <Shield className="h-3.5 w-3.5" />
          <span>Panel Maestro</span>
        </Link>
      </footer>
    </main>
  );
}
