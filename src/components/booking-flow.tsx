"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Star,
  User,
} from "lucide-react";
import { TenantAvatar } from "@/components/tenant-avatar";
import type { PublicReviewItem, RatingSummary } from "@/db/queries";
import type { Service, StaffMember, Tenant } from "@/db/schema";
import { formatPrice, formatSpanishDate, formatTime12h } from "@/lib/format";
import { getNextDays, type AvailableSlot } from "@/lib/slots";

type BookingFlowProps = {
  tenant: Tenant;
  services: Service[];
  staff: StaffMember[];
  ratingSummary: RatingSummary;
  reviews: PublicReviewItem[];
};

type ConfirmedBooking = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  customerName: string;
  customerPhone: string;
  serviceName: string;
  servicePrice: number;
  serviceDurationMin: number;
  staffName: string | null;
  icsUrl: string;
};

export function BookingFlow({
  tenant,
  services,
  staff,
  ratingSummary,
  reviews,
}: BookingFlowProps) {
  const days = useMemo(() => getNextDays(14), []);

  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    services[0]?.id ?? ""
  );
  const [selectedStaffId, setSelectedStaffId] = useState<string>("any");
  const [selectedDate, setSelectedDate] = useState<string>(days[0]?.iso ?? "");
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const selectedStaff = useMemo(
    () => staff.find((m) => m.id === selectedStaffId) ?? null,
    [staff, selectedStaffId]
  );

  useEffect(() => {
    if (!selectedServiceId || !selectedDate || confirmed) return;

    let cancelled = false;
    setLoadingSlots(true);
    setSelectedTime("");
    setErrorMessage("");

    const params = new URLSearchParams({
      date: selectedDate,
      serviceId: selectedServiceId,
      staffId: selectedStaffId,
    });

    fetch(`/api/${tenant.slug}/availability?${params.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "No se pudo cargar horarios");
        return data.slots as AvailableSlot[];
      })
      .then((available) => {
        if (!cancelled) {
          setSlots(available);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSlots([]);
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar las horas disponibles."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    tenant.slug,
    selectedServiceId,
    selectedDate,
    selectedStaffId,
    confirmed,
    refreshCounter,
  ]);

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedDate || !selectedTime) return;

    setSubmitting(true);
    setErrorMessage("");

    try {
      const res = await fetch(`/api/${tenant.slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          staffId: selectedStaffId,
          date: selectedDate,
          startTime: selectedTime,
          customerName,
          customerPhone,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setRefreshCounter((n) => n + 1);
        }
        setErrorMessage(data.error || "No se pudo confirmar tu cita.");
        return;
      }

      setConfirmed({
        id: data.booking.id,
        date: data.booking.date,
        startTime: data.booking.startTime,
        endTime: data.booking.endTime,
        customerName: data.booking.customerName,
        customerPhone: data.booking.customerPhone,
        serviceName: data.service.name,
        servicePrice: data.service.price,
        serviceDurationMin: data.service.durationMin,
        staffName: data.staffName,
        icsUrl: data.icsUrl,
      });
    } catch {
      setErrorMessage("Error de conexión. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setConfirmed(null);
    setSelectedTime("");
    setCustomerName("");
    setCustomerPhone("");
    setErrorMessage("");
    setRefreshCounter((n) => n + 1);
  }

  if (confirmed) {
    const cleanBusinessPhone = tenant.phone.replace(/\D/g, "");
    const whatsappMessage = [
      `Hola ${tenant.name}, acabo de reservar mi cita:`,
      `• Servicio: ${confirmed.serviceName} (${formatPrice(confirmed.servicePrice, tenant.currency)})`,
      confirmed.staffName ? `• Especialista: ${confirmed.staffName}` : null,
      `• Fecha: ${formatSpanishDate(confirmed.date)}`,
      `• Hora: ${formatTime12h(confirmed.startTime)}`,
      `• Nombre: ${confirmed.customerName}`,
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = `https://wa.me/${cleanBusinessPhone}?text=${encodeURIComponent(whatsappMessage)}`;

    return (
      <section className="mx-auto w-full max-w-md space-y-4">
        <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#059669]/15 text-[#059669]">
              <Check className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Cita confirmada
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Te esperamos en {tenant.name}
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-[var(--surface-border)] pt-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Servicio</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {confirmed.serviceName}
              </dd>
            </div>
            {confirmed.staffName && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--ink-secondary)]">Especialista</dt>
                <dd className="font-medium text-[var(--ink-primary)]">
                  {confirmed.staffName}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Fecha</dt>
              <dd className="font-medium capitalize text-[var(--ink-primary)]">
                {formatSpanishDate(confirmed.date)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Hora</dt>
              <dd className="font-semibold text-[var(--ink-primary)] tabular-nums">
                {formatTime12h(confirmed.startTime)} –{" "}
                {formatTime12h(confirmed.endTime)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Cliente</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {confirmed.customerName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-3">
              <dt className="text-[var(--ink-secondary)]">Total</dt>
              <dd className="text-base font-semibold text-[var(--ink-primary)] tabular-nums">
                {formatPrice(confirmed.servicePrice, tenant.currency)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 space-y-2.5">
            <a
              href={confirmed.icsUrl}
              download
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white transition-opacity active:opacity-90"
              style={{ backgroundColor: tenant.accentColor }}
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Agregar a mi Calendario</span>
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
            >
              <MessageCircle className="h-4 w-4 text-[#059669]" />
              <span>Enviar comprobante por WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reservar otra cita</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const canSubmit =
    Boolean(selectedService) &&
    Boolean(selectedDate) &&
    Boolean(selectedTime) &&
    customerName.trim().length >= 2 &&
    customerPhone.replace(/\D/g, "").length >= 7 &&
    !submitting;

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0">
      {/* Columna principal: flujo progresivo en 3 pasos */}
      <div className="space-y-6 lg:col-span-7">
        {/* Cabecera del negocio */}
        <header className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <TenantAvatar
                name={tenant.name}
                accentColor={tenant.accentColor}
                logoUrl={tenant.logoUrl}
                size="lg"
              />
              <div className="min-w-0">
                <h1 className="truncate text-xl font-semibold tracking-tight text-[var(--ink-primary)]">
                  {tenant.name}
                </h1>
                {tenant.address && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--ink-secondary)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tenant.address}</span>
                  </p>
                )}
              </div>
            </div>
            <span
              className="h-3 w-3 shrink-0 rounded-full border border-[var(--surface-border)]"
              style={{ backgroundColor: tenant.accentColor }}
              aria-hidden="true"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--surface-border)] pt-3 text-xs text-[var(--ink-secondary)] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {formatTime12h(tenant.openTime)} –{" "}
              {formatTime12h(tenant.closeTime)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" />
              {tenant.phone}
            </span>
            {ratingSummary.count > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {ratingSummary.average.toFixed(1)}
                <span className="font-normal text-[var(--ink-secondary)]">
                  ({ratingSummary.count}{" "}
                  {ratingSummary.count === 1 ? "opinión" : "opiniones"})
                </span>
              </span>
            )}
          </div>
        </header>

        {/* Paso 1: Servicio y especialista */}
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-[var(--ink-primary)]">
              1. Elige un servicio
            </h2>
            <span className="text-xs text-[var(--ink-secondary)] tabular-nums">
              {services.length} disponibles
            </span>
          </div>

          {services.length === 0 ? (
            <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 text-sm text-[var(--ink-secondary)]">
              Este negocio aún no tiene servicios activos.
            </div>
          ) : (
            <div className="space-y-2.5">
              {services.map((service) => {
                const isSelected = service.id === selectedServiceId;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => setSelectedServiceId(service.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? "border-[var(--ink-primary)] bg-[var(--surface-card)] ring-1 ring-[var(--ink-primary)]"
                        : "border-[var(--surface-border)] bg-[var(--surface-card)] hover:border-[var(--ink-secondary)]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-transparent text-white"
                            : "border-[var(--surface-border)]"
                        }`}
                        style={
                          isSelected
                            ? { backgroundColor: tenant.accentColor }
                            : undefined
                        }
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--ink-primary)]">
                          {service.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-secondary)] tabular-nums">
                          {service.durationMin} min
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                      {formatPrice(service.price, tenant.currency)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {staff.length > 1 && (
            <div className="mt-5">
              <p className="mb-2.5 text-sm font-medium text-[var(--ink-primary)]">
                Especialista
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setSelectedStaffId("any")}
                  className={`flex h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors ${
                    selectedStaffId === "any"
                      ? "border-[var(--ink-primary)] bg-[var(--surface-card)] text-[var(--ink-primary)] ring-1 ring-[var(--ink-primary)]"
                      : "border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>Cualquiera</span>
                </button>
                {staff.map((member) => {
                  const isSelected = selectedStaffId === member.id;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedStaffId(member.id)}
                      className={`flex h-12 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors ${
                        isSelected
                          ? "border-[var(--ink-primary)] bg-[var(--surface-card)] text-[var(--ink-primary)] ring-1 ring-[var(--ink-primary)]"
                          : "border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      <User className="h-4 w-4 shrink-0" />
                      <span className="truncate">{member.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Paso 2: Fecha y hora */}
        {selectedService && (
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                2. Selecciona fecha y hora
              </h2>
              <span className="text-xs capitalize text-[var(--ink-secondary)]">
                {formatSpanishDate(selectedDate)}
              </span>
            </div>

            {/* Selector horizontal de 14 días */}
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
              {days.map((day) => {
                const isSelected = day.iso === selectedDate;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => setSelectedDate(day.iso)}
                    className={`flex min-w-[74px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2.5 transition-colors ${
                      isSelected
                        ? "border-transparent text-white"
                        : "border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:border-[var(--ink-secondary)]"
                    }`}
                    style={
                      isSelected
                        ? { backgroundColor: tenant.accentColor }
                        : undefined
                    }
                  >
                    <span
                      className={`text-[11px] font-medium capitalize ${
                        isSelected
                          ? "text-white/80"
                          : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      {day.shortLabel}
                    </span>
                    <span className="mt-0.5 text-base font-semibold tabular-nums">
                      {day.dayNumber}
                    </span>
                    <span
                      className={`text-[10px] uppercase ${
                        isSelected
                          ? "text-white/75"
                          : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      {day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Cuadrícula de horarios libres */}
            <div className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
              {loadingSlots ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--ink-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Buscando horas disponibles...</span>
                </div>
              ) : slots.length === 0 ? (
                <div className="py-5 text-center">
                  <p className="text-sm font-medium text-[var(--ink-primary)]">
                    No quedan horas libres este día
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Prueba con otro día o selecciona “Cualquiera” en
                    especialista.
                  </p>
                  {selectedDate === days[0]?.iso && days[1] && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(days[1].iso)}
                      className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                    >
                      Ver horarios de mañana
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((slot) => {
                    const isSelected = selectedTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        onClick={() => setSelectedTime(slot.startTime)}
                        className={`flex h-12 items-center justify-center rounded-xl border text-sm font-medium tabular-nums transition-colors ${
                          isSelected
                            ? "border-transparent text-white"
                            : "border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:border-[var(--ink-secondary)]"
                        }`}
                        style={
                          isSelected
                            ? { backgroundColor: tenant.accentColor }
                            : undefined
                        }
                      >
                        {formatTime12h(slot.startTime)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Paso 3: Datos mínimos y confirmación */}
        <section>
          <h2 className="mb-3 text-base font-semibold text-[var(--ink-primary)]">
            3. Tus datos
          </h2>
          <form
            onSubmit={handleConfirm}
            className="space-y-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4"
          >
            <div>
              <label
                htmlFor="customer-name"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Nombre
              </label>
              <input
                id="customer-name"
                type="text"
                autoComplete="name"
                required
                placeholder="Ej. Carlos Pérez"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Teléfono (WhatsApp)
              </label>
              <input
                id="customer-phone"
                type="tel"
                autoComplete="tel"
                required
                placeholder="Ej. 809-555-0199"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-base text-[var(--ink-primary)] tabular-nums placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>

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
              disabled={!canSubmit}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
              style={{ backgroundColor: tenant.accentColor }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Confirmando...</span>
                </>
              ) : (
                <span>Confirmar cita</span>
              )}
            </button>

            {!selectedTime && (
              <p className="text-center text-xs text-[var(--ink-secondary)]">
                Selecciona una hora disponible arriba para confirmar.
              </p>
            )}
          </form>
        </section>

        {/* Opiniones verificadas en móvil */}
        {reviews.length > 0 && (
          <section className="lg:hidden">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                Opiniones de clientes
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {ratingSummary.average.toFixed(1)} ({ratingSummary.count})
              </span>
            </div>
            <ul className="space-y-2.5">
              {reviews.map((review) => (
                <li
                  key={review.id}
                  className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--ink-primary)]">
                      {review.customerName}
                    </p>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= review.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-[var(--surface-border)]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {review.comment}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Columna derecha en PC: resumen en vivo + opiniones */}
      <aside className="hidden space-y-4 lg:sticky lg:top-6 lg:col-span-5 lg:block">
        <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
            <Calendar className="h-4 w-4 text-[var(--ink-secondary)]" />
            <span>Resumen de tu cita</span>
          </div>

          <dl className="mt-4 space-y-3 border-t border-[var(--surface-border)] pt-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Negocio</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {tenant.name}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Servicio</dt>
              <dd className="font-medium text-[var(--ink-primary)]">
                {selectedService ? selectedService.name : "Sin elegir"}
              </dd>
            </div>
            {staff.length > 0 && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-[var(--ink-secondary)]">Especialista</dt>
                <dd className="font-medium text-[var(--ink-primary)]">
                  {selectedStaff ? selectedStaff.name : "Cualquiera disponible"}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Fecha</dt>
              <dd className="font-medium capitalize text-[var(--ink-primary)]">
                {selectedDate ? formatSpanishDate(selectedDate) : "Sin elegir"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--ink-secondary)]">Hora</dt>
              <dd className="font-medium text-[var(--ink-primary)] tabular-nums">
                {selectedTime ? formatTime12h(selectedTime) : "Pendiente"}
              </dd>
            </div>
            {selectedService && (
              <div className="flex items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-3">
                <dt className="text-[var(--ink-secondary)]">
                  Total ({selectedService.durationMin} min)
                </dt>
                <dd className="text-base font-semibold text-[var(--ink-primary)] tabular-nums">
                  {formatPrice(selectedService.price, tenant.currency)}
                </dd>
              </div>
            )}
          </dl>

          <p className="mt-4 rounded-lg bg-[var(--surface-subtle)] p-3 text-xs text-[var(--ink-secondary)]">
            Sin crear cuenta ni contraseña. Al confirmar podrás guardarla en tu
            calendario o enviar comprobante por WhatsApp.
          </p>
        </div>

        {reviews.length > 0 && (
          <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Opiniones verificadas
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {ratingSummary.average.toFixed(1)} ({ratingSummary.count})
              </span>
            </div>
            <ul className="mt-3.5 space-y-3 border-t border-[var(--surface-border)] pt-3.5">
              {reviews.slice(0, 4).map((review) => (
                <li key={review.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--ink-primary)]">
                      {review.customerName}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3 w-3 ${
                            star <= review.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-[var(--surface-border)]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {review.comment}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
