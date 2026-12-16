import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Plus,
  Shield,
} from "lucide-react";
import { OwnerLoginCard } from "@/components/owner-login-card";
import { TenantAvatar } from "@/components/tenant-avatar";
import { listTenants } from "@/db/queries";
import { formatTime12h } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const allTenants = await listTenants(true);
  const firstTenant = allTenants[0] ?? null;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-bg)] text-[var(--ink-primary)]">
      {/* Barra superior limpia */}
      <header className="border-b border-[var(--surface-border)] bg-[var(--surface-card)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white">
              <Calendar className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--ink-primary)]">
              Reservas
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/ingresar"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/registro"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-xs font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Registrar negocio</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 lg:px-8 lg:py-14">
        {/* Panel de bienvenida + Inicio de sesión directo */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="space-y-5 lg:col-span-7">
            <p className="inline-flex items-center rounded-full border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)]">
              Agenda de citas para negocios locales
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Tus citas ordenadas, sin mensajes de ida y vuelta
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              Crea el enlace de tu negocio con tu logo y color. Tus clientes
              eligen servicio y hora en segundos desde el celular, sin crear
              cuenta ni descargar nada.
            </p>

            <ul className="space-y-2.5 pt-1 text-sm text-[var(--ink-primary)]">
              <li className="flex items-center gap-2.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#059669]/15 text-[#059669]">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span>
                  Disponibilidad en tiempo real sin riesgo de doble reserva.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#059669]/15 text-[#059669]">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span>
                  Panel para el dueño en iPhone, Android y PC con rendimiento e
                  ingresos.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#059669]/15 text-[#059669]">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span>
                  Comprobante por WhatsApp, calendario (.ics) y opiniones con
                  estrellas.
                </span>
              </li>
            </ul>

            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
              <Link
                href="/registro"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-5 text-sm font-medium text-white hover:opacity-95"
              >
                <span>Registrar mi negocio</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              {firstTenant && (
                <Link
                  href={`/${firstTenant.slug}`}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] px-5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                >
                  <Calendar className="h-4 w-4 text-[var(--ink-secondary)]" />
                  <span>Probar reserva demo</span>
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <OwnerLoginCard />
          </div>
        </section>

        {/* Directorio de negocios activos para reservar */}
        {allTenants.length > 0 && (
          <section className="mt-14 border-t border-[var(--surface-border)] pt-10">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
                  Negocios activos
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Reserva directamente sin crear cuenta.
                </p>
              </div>
              <span className="text-xs text-[var(--ink-secondary)] tabular-nums">
                {allTenants.length}{" "}
                {allTenants.length === 1 ? "negocio" : "negocios"}
              </span>
            </div>

            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {allTenants.map((tenant) => (
                <li
                  key={tenant.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 sm:p-5"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <TenantAvatar
                        name={tenant.name}
                        accentColor={tenant.accentColor}
                        logoUrl={tenant.logoUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-[var(--ink-primary)]">
                            {tenant.name}
                          </h3>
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

                  <div className="mt-4">
                    <Link
                      href={`/${tenant.slug}`}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white transition-opacity active:opacity-90"
                      style={{ backgroundColor: tenant.accentColor }}
                    >
                      <Calendar className="h-4 w-4" />
                      <span>Reservar cita</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="border-t border-[var(--surface-border)] bg-[var(--surface-card)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-[var(--ink-secondary)] lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Reservas · Sistema multi-empresa</span>
            <Link href="/terminos" className="hover:text-[var(--ink-primary)]">
              Términos
            </Link>
            <Link
              href="/privacidad"
              className="hover:text-[var(--ink-primary)]"
            >
              Privacidad
            </Link>
            <Link href="/cookies" className="hover:text-[var(--ink-primary)]">
              Cookies
            </Link>
          </div>
          <Link
            href="/superadmin"
            className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Panel Maestro</span>
          </Link>
        </div>
      </footer>
    </div>
  );
}
