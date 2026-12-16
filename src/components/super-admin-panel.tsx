"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  ExternalLink,
  Lock,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { TenantAvatar } from "@/components/tenant-avatar";
import type { SuperAdminTenantRow } from "@/db/queries";
import { formatTime12h } from "@/lib/format";

type SuperAdminStats = {
  totalTenants: number;
  activeTenants: number;
  totalBookings: number;
  todayBookings: number;
};

type SuperAdminPanelProps = {
  initialStats: SuperAdminStats;
  initialRows: SuperAdminTenantRow[];
  masterPin: string;
};

const STORAGE_KEY = "booking-superadmin-unlocked";

export function SuperAdminPanel({
  initialStats,
  initialRows,
  masterPin,
}: SuperAdminPanelProps) {
  const [unlocked, setUnlocked] = useState(true);
  const [pinChecked, setPinChecked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [stats, setStats] = useState<SuperAdminStats>(initialStats);
  const [rows, setRows] = useState<SuperAdminTenantRow[]>(initialRows);
  const [search, setSearch] = useState("");
  const [selectedTenantId, setSelectedTenantId] = useState<string>(
    initialRows[0]?.tenant.id ?? ""
  );
  const [refreshing, setRefreshing] = useState(false);
  const [busyTenantId, setBusyTenantId] = useState<string | null>(null);

  useEffect(() => {
    try {
      setUnlocked(localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      setUnlocked(false);
    } finally {
      setPinChecked(true);
    }
  }, []);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      ({ tenant }) =>
        tenant.name.toLowerCase().includes(q) ||
        tenant.slug.toLowerCase().includes(q) ||
        tenant.companyCode.toLowerCase().includes(q) ||
        tenant.id.toLowerCase().includes(q) ||
        tenant.category.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const selectedRow = useMemo(
    () =>
      rows.find((r) => r.tenant.id === selectedTenantId) ??
      filteredRows[0] ??
      null,
    [rows, filteredRows, selectedTenantId]
  );

  function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pinInput.trim() === masterPin) {
      setUnlocked(true);
      setPinError("");
      setPinInput("");
      try {
        localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // Ignore storage error
      }
    } else {
      setPinError("PIN maestro incorrecto.");
    }
  }

  function handleLock() {
    setUnlocked(false);
    setPinInput("");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/superadmin/tenants", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setRows(data.rows);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleToggleActive(row: SuperAdminTenantRow) {
    setBusyTenantId(row.tenant.id);
    try {
      const res = await fetch(`/api/superadmin/tenants/${row.tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !row.tenant.active }),
      });
      if (res.ok) {
        await handleRefresh();
      }
    } finally {
      setBusyTenantId(null);
    }
  }

  async function handleDeleteTenant(row: SuperAdminTenantRow) {
    const confirmed = window.confirm(
      `¿Eliminar "${row.tenant.name}" (${row.tenant.companyCode}) y todas sus citas y servicios?`
    );
    if (!confirmed) return;

    setBusyTenantId(row.tenant.id);
    try {
      const res = await fetch(`/api/superadmin/tenants/${row.tenant.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await handleRefresh();
      }
    } finally {
      setBusyTenantId(null);
    }
  }

  if (pinChecked && !unlocked) {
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
                Control de todas tus empresas clientes
              </p>
            </div>
          </div>

          <form onSubmit={handlePinSubmit} className="mt-5 space-y-3">
            <div>
              <label
                htmlFor="superadmin-pin"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                PIN maestro
              </label>
              <input
                id="superadmin-pin"
                type="password"
                inputMode="numeric"
                maxLength={32}
                autoFocus
                placeholder="••••"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-center text-lg tracking-[0.2em] text-[var(--ink-primary)] tabular-nums focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            {pinError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0F172A] text-sm font-medium text-white"
            >
              Entrar al Panel Maestro
            </button>

            {masterPin === "0000" && (
              <p className="pt-1 text-center text-xs text-[var(--ink-secondary)] tabular-nums">
                PIN maestro demo: <span className="font-semibold">0000</span>
              </p>
            )}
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

  return (
    <div className="min-h-dvh bg-[var(--surface-bg)] text-[var(--ink-primary)]">
      <header className="border-b border-[var(--surface-border)] bg-[var(--surface-card)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F172A] text-white">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
                Panel Maestro · Mis Empresas
              </h1>
              <p className="text-xs text-[var(--ink-secondary)]">
                Vista privada multi-tenant de todos tus negocios clientes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Actualizar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Bloquear</span>
            </button>
            <Link
              href="/registro"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 text-xs font-medium text-white"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva empresa</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 lg:px-8 lg:py-8">
        {/* Métricas globales */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
            <p className="text-xs text-[var(--ink-secondary)]">
              Empresas clientes
            </p>
            <p className="mt-1 text-2xl font-semibold text-[var(--ink-primary)] tabular-nums">
              {stats.totalTenants}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
            <p className="text-xs text-[var(--ink-secondary)]">
              Empresas activas
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#059669] tabular-nums">
              {stats.activeTenants}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
            <p className="text-xs text-[var(--ink-secondary)]">
              Citas hoy (global)
            </p>
            <p className="mt-1 text-2xl font-semibold text-[var(--ink-primary)] tabular-nums">
              {stats.todayBookings}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
            <p className="text-xs text-[var(--ink-secondary)]">
              Citas totales
            </p>
            <p className="mt-1 text-2xl font-semibold text-[var(--ink-primary)] tabular-nums">
              {stats.totalBookings}
            </p>
          </div>
        </section>

        {/* Dos paneles: lista de empresas + detalle */}
        <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
          {/* Panel izquierdo: listado buscable */}
          <section className="space-y-3 lg:col-span-7">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-secondary)]" />
              <input
                type="search"
                placeholder="Buscar por nombre, ID (EMP-001), enlace o rubro..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] pl-10 pr-4 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/70 focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            {filteredRows.length === 0 ? (
              <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 text-center text-sm text-[var(--ink-secondary)]">
                No se encontraron empresas con ese filtro.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {filteredRows.map((row) => {
                  const { tenant } = row;
                  const isSelected = selectedRow?.tenant.id === tenant.id;
                  return (
                    <li key={tenant.id}>
                      <div
                        onClick={() => setSelectedTenantId(tenant.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            setSelectedTenantId(tenant.id);
                          }
                        }}
                        className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                          isSelected
                            ? "border-[var(--ink-primary)] bg-[var(--surface-card)] ring-1 ring-[var(--ink-primary)]"
                            : "border-[var(--surface-border)] bg-[var(--surface-card)] hover:border-[var(--ink-secondary)]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <TenantAvatar
                              name={tenant.name}
                              accentColor={tenant.accentColor}
                              logoUrl={tenant.logoUrl}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                                  {tenant.name}
                                </p>
                                <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)] tabular-nums">
                                  {tenant.companyCode}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">
                                {tenant.category} · /{tenant.slug}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                              tenant.active
                                ? "bg-[#059669]/15 text-[#059669]"
                                : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            }`}
                          >
                            {tenant.active ? "Activa" : "Pausada"}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--surface-border)] pt-3 text-xs text-[var(--ink-secondary)] tabular-nums">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {row.todayBookings} hoy · {row.totalBookings}{" "}
                              total
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5" />
                              {row.servicesCount} serv.
                            </span>
                            {row.reviewCount > 0 && (
                              <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                {row.avgRating.toFixed(1)} ({row.reviewCount})
                              </span>
                            )}
                          </div>

                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              href={`/${tenant.slug}`}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                            >
                              <span>Reservas</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                            <Link
                              href={`/${tenant.slug}/admin`}
                              className="inline-flex h-8 items-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                            >
                              Panel
                            </Link>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Panel derecho: detalle y clientes de la empresa seleccionada */}
          <aside className="lg:sticky lg:top-6 lg:col-span-5">
            {selectedRow ? (
              <div className="space-y-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5">
                <div className="flex items-center gap-3">
                  <TenantAvatar
                    name={selectedRow.tenant.name}
                    accentColor={selectedRow.tenant.accentColor}
                    logoUrl={selectedRow.tenant.logoUrl}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-[var(--ink-primary)]">
                      {selectedRow.tenant.name}
                    </h2>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {selectedRow.tenant.category}
                    </p>
                  </div>
                </div>

                <dl className="space-y-2.5 border-t border-[var(--surface-border)] pt-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-secondary)]">
                      ID de empresa
                    </dt>
                    <dd className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                      {selectedRow.tenant.companyCode}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-secondary)]">
                      tenant_id (BD)
                    </dt>
                    <dd className="font-mono text-[var(--ink-primary)]">
                      {selectedRow.tenant.id}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-secondary)]">Color marca</dt>
                    <dd className="inline-flex items-center gap-1.5 font-mono text-[var(--ink-primary)]">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-[var(--surface-border)]"
                        style={{
                          backgroundColor: selectedRow.tenant.accentColor,
                        }}
                      />
                      {selectedRow.tenant.accentColor}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-secondary)]">WhatsApp</dt>
                    <dd className="font-medium text-[var(--ink-primary)] tabular-nums">
                      {selectedRow.tenant.phone}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-secondary)]">Horario</dt>
                    <dd className="font-medium text-[var(--ink-primary)] tabular-nums">
                      {formatTime12h(selectedRow.tenant.openTime)} –{" "}
                      {formatTime12h(selectedRow.tenant.closeTime)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--ink-secondary)]">PIN dueño</dt>
                    <dd className="font-semibold text-[var(--ink-primary)] tabular-nums">
                      {selectedRow.tenant.adminPin}
                    </dd>
                  </div>
                </dl>

                {/* Últimos clientes / reservas de esta empresa */}
                <div className="border-t border-[var(--surface-border)] pt-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                      <Users className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                      Últimas reservas registradas
                    </p>
                    <span className="text-xs text-[var(--ink-secondary)] tabular-nums">
                      {selectedRow.totalBookings} total
                    </span>
                  </div>

                  {selectedRow.recentCustomers.length === 0 ? (
                    <p className="rounded-lg bg-[var(--surface-subtle)] p-3 text-xs text-[var(--ink-secondary)]">
                      Esta empresa aún no ha recibido citas.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {selectedRow.recentCustomers.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--ink-primary)]">
                              {item.customerName}
                            </p>
                            <p className="text-[11px] text-[var(--ink-secondary)] tabular-nums">
                              {item.customerPhone}
                            </p>
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <p className="font-medium text-[var(--ink-primary)]">
                              {formatTime12h(item.startTime)}
                            </p>
                            <p className="text-[11px] text-[var(--ink-secondary)]">
                              {item.date}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Acciones de administración sobre esta empresa */}
                <div className="grid grid-cols-2 gap-2 border-t border-[var(--surface-border)] pt-4">
                  <button
                    type="button"
                    disabled={busyTenantId === selectedRow.tenant.id}
                    onClick={() => handleToggleActive(selectedRow)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-50"
                  >
                    {selectedRow.tenant.active ? (
                      <>
                        <PauseCircle className="h-4 w-4 text-amber-600" />
                        <span>Pausar cuenta</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-4 w-4 text-[#059669]" />
                        <span>Reactivar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busyTenantId === selectedRow.tenant.id}
                    onClick={() => handleDeleteTenant(selectedRow)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-xs font-medium text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 text-center text-sm text-[var(--ink-secondary)]">
                Selecciona una empresa para ver sus detalles.
              </div>
            )}
          </aside>
        </div>

        <footer className="border-t border-[var(--surface-border)] pt-5 text-xs text-[var(--ink-secondary)]">
          <Link href="/" className="hover:text-[var(--ink-primary)]">
            ← Volver al directorio público
          </Link>
        </footer>
      </main>
    </div>
  );
}
