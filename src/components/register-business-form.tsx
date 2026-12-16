"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Shield,
  Upload,
  X,
} from "lucide-react";
import { TenantAvatar } from "@/components/tenant-avatar";
import type { Tenant } from "@/db/schema";
import { formatTime12h } from "@/lib/format";
import { fileToOptimizedLogoDataUrl } from "@/lib/image";
import { BUSINESS_CATEGORIES, slugify } from "@/lib/slug";

const ACCENT_PRESETS = [
  { label: "Pizarra", hex: "#0F172A" },
  { label: "Esmeralda", hex: "#059669" },
  { label: "Azul", hex: "#1D4ED8" },
  { label: "Ámbar", hex: "#B45309" },
  { label: "Vino", hex: "#9F1239" },
  { label: "Grafito", hex: "#27272A" },
];

export function RegisterBusinessForm() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<string>(BUSINESS_CATEGORIES[0]);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("19:00");
  const [slotDurationMin, setSlotDurationMin] = useState("30");
  const [accentColor, setAccentColor] = useState("#0F172A");
  const [adminPin, setAdminPin] = useState("1234");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [createdTenant, setCreatedTenant] = useState<Tenant | null>(null);
  const [copied, setCopied] = useState(false);

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError("");
    try {
      const optimized = await fileToOptimizedLogoDataUrl(file);
      setLogoUrl(optimized);
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : "No se pudo procesar la imagen."
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || slugify(name),
          category,
          phone,
          address,
          ownerName,
          openTime,
          closeTime,
          slotDurationMin: Number(slotDurationMin),
          accentColor,
          adminPin,
          logoUrl,
          acceptedTerms,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "No se pudo registrar la empresa.");
        return;
      }

      setCreatedTenant(data.tenant as Tenant);
    } catch {
      setErrorMessage("Error de conexión. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyLink(targetSlug: string) {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/${targetSlug}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  if (createdTenant) {
    return (
      <section className="mx-auto w-full max-w-lg rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
        <div className="flex items-center gap-3">
          <TenantAvatar
            name={createdTenant.name}
            accentColor={createdTenant.accentColor}
            logoUrl={createdTenant.logoUrl}
            size="lg"
          />
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-md bg-[#059669]/15 px-2 py-0.5 text-xs font-medium text-[#059669]">
              <Check className="h-3 w-3" />
              Empresa registrada
            </span>
            <h2 className="mt-1 truncate text-lg font-semibold text-[var(--ink-primary)]">
              {createdTenant.name}
            </h2>
          </div>
        </div>

        <dl className="mt-5 space-y-3 border-t border-[var(--surface-border)] pt-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--ink-secondary)]">ID de empresa</dt>
            <dd className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
              {createdTenant.companyCode}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--ink-secondary)]">ID en base de datos</dt>
            <dd className="font-mono text-xs text-[var(--ink-secondary)]">
              {createdTenant.id}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--ink-secondary)]">Enlace clientes</dt>
            <dd className="font-medium text-[var(--ink-primary)]">
              /{createdTenant.slug}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--ink-secondary)]">PIN del dueño</dt>
            <dd className="font-semibold text-[var(--ink-primary)] tabular-nums">
              {createdTenant.adminPin}
            </dd>
          </div>
        </dl>

        <div className="mt-6 space-y-2.5">
          <Link
            href={`/${createdTenant.slug}`}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white"
            style={{ backgroundColor: createdTenant.accentColor }}
          >
            <Calendar className="h-4 w-4" />
            <span>Ver página de reservas</span>
          </Link>

          <Link
            href={`/${createdTenant.slug}/admin`}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <span>Abrir panel del dueño</span>
            <ArrowRight className="h-4 w-4 text-[var(--ink-secondary)]" />
          </Link>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleCopyLink(createdTenant.slug)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#059669]" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar enlace</span>
                </>
              )}
            </button>

            <Link
              href="/superadmin"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Ver en Panel Maestro</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const previewName = name.trim() || "Tu Negocio";
  const previewSlug = slug.trim() || "tu-negocio";

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0">
      {/* Formulario de registro */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 lg:col-span-7"
      >
        <div className="space-y-3.5">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            1. Identidad de la empresa
          </h2>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Nombre del negocio
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Studio Bella Vista"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base text-[var(--ink-primary)] focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Enlace público (slug)
              </label>
              <div className="mt-1.5 flex h-12 items-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3">
                <span className="text-sm text-[var(--ink-secondary)]">/</span>
                <input
                  type="text"
                  required
                  placeholder="studio-bella-vista"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  className="h-full min-w-0 flex-1 bg-transparent pl-1 text-sm text-[var(--ink-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Tipo de negocio
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)]"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Logo y color */}
        <div className="space-y-3.5 border-t border-[var(--surface-border)] pt-5">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            2. Logo y color de marca
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <TenantAvatar
              name={previewName}
              accentColor={accentColor}
              logoUrl={logoUrl}
              size="lg"
            />

            <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]">
              <Upload className="h-4 w-4" />
              <span>{logoUrl ? "Cambiar logo" : "Subir logo"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>

            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl(null)}
                className="inline-flex h-11 items-center gap-1 rounded-xl border border-[var(--surface-border)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Quitar</span>
              </button>
            )}
          </div>
          {logoError && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {logoError}
            </p>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Color principal
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => setAccentColor(preset.hex)}
                  className={`inline-flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium ${
                    accentColor.toLowerCase() === preset.hex.toLowerCase()
                      ? "border-[var(--ink-primary)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                      : "border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-secondary)]"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span>{preset.label}</span>
                </button>
              ))}

              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-secondary)]">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="tabular-nums">{accentColor}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Contacto, horario y PIN */}
        <div className="space-y-3.5 border-t border-[var(--surface-border)] pt-5">
          <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
            3. Contacto y horario
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                WhatsApp del negocio
              </label>
              <input
                type="tel"
                required
                placeholder="Ej. 18095550199"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base text-[var(--ink-primary)] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Nombre del dueño / especialista
              </label>
              <input
                type="text"
                placeholder="Ej. María Gómez (opcional)"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base text-[var(--ink-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Dirección (opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. Av. Abraham Lincoln 105, Santo Domingo"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base text-[var(--ink-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Abre
              </label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Cierra
              </label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Turnos
              </label>
              <select
                value={slotDurationMin}
                onChange={(e) => setSlotDurationMin(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--ink-primary)] tabular-nums"
              >
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">60 min</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                PIN dueño
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={adminPin}
                onChange={(e) =>
                  setAdminPin(e.target.value.replace(/\D/g, ""))
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
              />
            </div>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <input
            type="checkbox"
            required
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--surface-border)] accent-[#0F172A]"
          />
          <span>
            Acepto los{" "}
            <Link
              href="/terminos"
              target="_blank"
              className="font-medium text-[var(--ink-primary)] underline"
            >
              Términos y Condiciones
            </Link>{" "}
            y la{" "}
            <Link
              href="/privacidad"
              target="_blank"
              className="font-medium text-[var(--ink-primary)] underline"
            >
              Política de Privacidad
            </Link>
            .
          </span>
        </label>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
          >
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting || !acceptedTerms}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white transition-opacity disabled:opacity-50"
          style={{ backgroundColor: accentColor }}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Creando empresa...</span>
            </>
          ) : (
            <span>Crear página de reservas</span>
          )}
        </button>
      </form>

      {/* Vista previa en vivo */}
      <aside className="lg:sticky lg:top-8 lg:col-span-5">
        <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
            Vista previa en vivo
          </p>

          <div className="mt-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-4">
            <div className="flex items-start gap-3">
              <TenantAvatar
                name={previewName}
                accentColor={accentColor}
                logoUrl={logoUrl}
                size="lg"
              />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-[var(--ink-primary)]">
                  {previewName}
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {category} · /{previewSlug}
                </p>
                {address.trim() && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-[var(--ink-secondary)]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{address}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-[var(--surface-border)] pt-3 text-xs text-[var(--ink-secondary)] tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              <span>
                {formatTime12h(openTime)} – {formatTime12h(closeTime)}
              </span>
              <span>·</span>
              <span>Turnos de {slotDurationMin} min</span>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2.5 text-xs">
                <span className="font-medium text-[var(--ink-primary)]">
                  Servicio inicial (ejemplo)
                </span>
                <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
                  RD$ 900
                </span>
              </div>
              <div
                className="flex h-11 w-full items-center justify-center rounded-xl border border-white/10 text-xs font-medium text-white"
                style={{ backgroundColor: accentColor }}
              >
                Confirmar cita
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs text-[var(--ink-secondary)]">
            Al registrar la empresa se genera automáticamente un{" "}
            <strong className="text-[var(--ink-primary)]">ID de empresa</strong>{" "}
            único en SQLite, su enlace público{" "}
            <span className="font-medium text-[var(--ink-primary)]">
              /{previewSlug}
            </span>{" "}
            y servicios de arranque editables.
          </p>

          <Link
            href="/superadmin"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)] hover:underline"
          >
            <span>Ver empresas registradas en Panel Maestro</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
