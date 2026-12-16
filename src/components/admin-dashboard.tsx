"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Ban,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Scissors,
  Settings,
  Star,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { IosInstallPrompt } from "@/components/ios-install-prompt";
import { TenantAvatar } from "@/components/tenant-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import type { PerformanceReport } from "@/db/queries";
import { fileToOptimizedLogoDataUrl } from "@/lib/image";
import type {
  Booking,
  BookingStatus,
  Service,
  StaffMember,
  Tenant,
} from "@/db/schema";
import {
  formatPrice,
  formatSpanishDate,
  formatTime12h,
  getTodayIsoDate,
} from "@/lib/format";

type AdminTab = "agenda" | "servicios" | "ajustes";

type AdminDashboardProps = {
  initialTab: AdminTab;
  initialDate: string;
  initialTenant: Tenant;
  initialServices: Service[];
  initialStaff: StaffMember[];
  initialBookings: Booking[];
  initialPerformance: PerformanceReport;
};

const ACCENT_PRESETS = [
  { label: "Pizarra", hex: "#0F172A" },
  { label: "Esmeralda", hex: "#059669" },
  { label: "Azul", hex: "#1D4ED8" },
  { label: "Ámbar", hex: "#B45309" },
  { label: "Grafito", hex: "#27272A" },
];

function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
  dt.setDate(dt.getDate() + deltaDays);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function AdminDashboard({
  initialTab,
  initialDate,
  initialTenant,
  initialServices,
  initialStaff,
  initialBookings,
  initialPerformance,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [agendaView, setAgendaView] = useState<"day" | "performance">("day");
  const [tenant, setTenant] = useState<Tenant>(initialTenant);
  const [services, setServices] = useState<Service[]>(initialServices);
  const [staff, setStaff] = useState<StaffMember[]>(initialStaff);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [performance, setPerformance] =
    useState<PerformanceReport>(initialPerformance);
  const [perfDays, setPerfDays] = useState<7 | 30>(30);
  const [loadingPerformance, setLoadingPerformance] = useState<boolean>(false);

  // PIN session (persisted in localStorage)
  const pinStorageKey = `booking-admin-pin-ok:${initialTenant.slug}`;
  const [unlocked, setUnlocked] = useState<boolean>(true);
  const [pinChecked, setPinChecked] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>("");
  const [pinError, setPinError] = useState<string>("");

  // Agenda state
  const [selectedDate, setSelectedDate] = useState<string>(initialDate);
  const [loadingBookings, setLoadingBookings] = useState<boolean>(false);
  const [showBlockForm, setShowBlockForm] = useState<boolean>(false);
  const [blockStartTime, setBlockStartTime] = useState<string>("12:00");
  const [blockDuration, setBlockDuration] = useState<string>("60");
  const [blockStaffId, setBlockStaffId] = useState<string>("all");
  const [blockReason, setBlockReason] = useState<string>("");
  const [savingBlock, setSavingBlock] = useState<boolean>(false);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  // Services CRUD state
  const [newServiceName, setNewServiceName] = useState<string>("");
  const [newServicePrice, setNewServicePrice] = useState<string>("");
  const [newServiceDuration, setNewServiceDuration] = useState<string>("30");
  const [savingService, setSavingService] = useState<boolean>(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editServiceName, setEditServiceName] = useState<string>("");
  const [editServicePrice, setEditServicePrice] = useState<string>("");
  const [editServiceDuration, setEditServiceDuration] = useState<string>("");

  // Staff CRUD state
  const [newStaffName, setNewStaffName] = useState<string>("");
  const [savingStaff, setSavingStaff] = useState<boolean>(false);

  // Settings form state
  const [settingsName, setSettingsName] = useState<string>(initialTenant.name);
  const [settingsPhone, setSettingsPhone] = useState<string>(
    initialTenant.phone
  );
  const [settingsAddress, setSettingsAddress] = useState<string>(
    initialTenant.address ?? ""
  );
  const [settingsOpenTime, setSettingsOpenTime] = useState<string>(
    initialTenant.openTime
  );
  const [settingsCloseTime, setSettingsCloseTime] = useState<string>(
    initialTenant.closeTime
  );
  const [settingsSlotMin, setSettingsSlotMin] = useState<string>(
    String(initialTenant.slotDurationMin)
  );
  const [settingsAccent, setSettingsAccent] = useState<string>(
    initialTenant.accentColor
  );
  const [settingsPin, setSettingsPin] = useState<string>(
    initialTenant.adminPin
  );
  const [settingsLogoUrl, setSettingsLogoUrl] = useState<string | null>(
    initialTenant.logoUrl ?? null
  );
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [settingsMessage, setSettingsMessage] = useState<string>("");

  // Utility state (copy link & notifications)
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [origin, setOrigin] = useState<string>("");
  const [notifStatus, setNotifStatus] = useState<string>("default");
  const [notifMessage, setNotifMessage] = useState<string>("");

  useEffect(() => {
    setOrigin(window.location.origin);
    try {
      const saved = localStorage.getItem(pinStorageKey);
      setUnlocked(saved === "1");
      if (typeof Notification !== "undefined") {
        setNotifStatus(Notification.permission);
      }
    } catch {
      setUnlocked(false);
    } finally {
      setPinChecked(true);
    }
  }, [pinStorageKey]);

  const serviceMap = useMemo(
    () => new Map(services.map((s) => [s.id, s])),
    [services]
  );
  const staffMap = useMemo(
    () => new Map(staff.map((m) => [m.id, m])),
    [staff]
  );

  function switchTab(next: AdminTab) {
    setTab(next);
    if (typeof window !== "undefined") {
      const url =
        next === "agenda"
          ? `/${tenant.slug}/admin`
          : `/${tenant.slug}/admin?tab=${next}`;
      window.history.replaceState(null, "", url);
    }
  }

  function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pinInput.trim() === tenant.adminPin) {
      setUnlocked(true);
      setPinError("");
      setPinInput("");
      try {
        localStorage.setItem(pinStorageKey, "1");
      } catch {
        // Ignore storage error
      }
    } else {
      setPinError("PIN incorrecto. Verifica e intenta de nuevo.");
    }
  }

  function handleLockSession() {
    setUnlocked(false);
    setPinInput("");
    try {
      localStorage.removeItem(pinStorageKey);
    } catch {
      // Ignore storage error
    }
  }

  async function fetchBookingsForDate(dateIso: string) {
    setLoadingBookings(true);
    try {
      const res = await fetch(
        `/api/${tenant.slug}/bookings?date=${encodeURIComponent(dateIso)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings as Booking[]);
      }
    } finally {
      setLoadingBookings(false);
    }
  }

  async function fetchPerformance(days: 7 | 30) {
    setPerfDays(days);
    setLoadingPerformance(true);
    try {
      const res = await fetch(
        `/api/${tenant.slug}/performance?days=${days}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as PerformanceReport;
        setPerformance(data);
      }
    } finally {
      setLoadingPerformance(false);
    }
  }

  async function handleToggleReviewVisibility(
    reviewId: string,
    visible: boolean
  ) {
    const res = await fetch(`/api/${tenant.slug}/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visible }),
    });
    if (res.ok) {
      setPerformance((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, visible } : r
        ),
      }));
    }
  }

  function handleDateChange(nextDate: string) {
    setSelectedDate(nextDate);
    void fetchBookingsForDate(nextDate);
  }

  async function handleUpdateBookingStatus(
    bookingId: string,
    status: BookingStatus
  ) {
    setBusyBookingId(bookingId);
    try {
      const res = await fetch(`/api/${tenant.slug}/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? data.booking : b))
        );
        void fetchPerformance(perfDays);
      }
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleDeleteBooking(bookingId: string) {
    setBusyBookingId(bookingId);
    try {
      const res = await fetch(`/api/${tenant.slug}/bookings/${bookingId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setBookings((prev) => prev.filter((b) => b.id !== bookingId));
      }
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleCreateBlock(e: React.FormEvent) {
    e.preventDefault();
    setSavingBlock(true);
    try {
      const res = await fetch(`/api/${tenant.slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "block",
          date: selectedDate,
          startTime: blockStartTime,
          durationMin: Number(blockDuration),
          staffId: blockStaffId,
          reason: blockReason || "Horario bloqueado",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setBookings((prev) =>
          [...prev, data.booking].sort((a, b) =>
            a.startTime.localeCompare(b.startTime)
          )
        );
        setBlockReason("");
        setShowBlockForm(false);
      }
    } finally {
      setSavingBlock(false);
    }
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    if (!newServiceName.trim() || !newServicePrice) return;
    setSavingService(true);
    try {
      const res = await fetch(`/api/${tenant.slug}/services`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newServiceName,
          price: Number(newServicePrice),
          durationMin: Number(newServiceDuration),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setServices((prev) =>
          [...prev, data.service].sort((a, b) => a.name.localeCompare(b.name))
        );
        setNewServiceName("");
        setNewServicePrice("");
        setNewServiceDuration("30");
      }
    } finally {
      setSavingService(false);
    }
  }

  function startEditService(service: Service) {
    setEditingServiceId(service.id);
    setEditServiceName(service.name);
    setEditServicePrice(String(service.price));
    setEditServiceDuration(String(service.durationMin));
  }

  async function handleSaveEditService(serviceId: string) {
    const res = await fetch(`/api/${tenant.slug}/services/${serviceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editServiceName,
        price: Number(editServicePrice),
        durationMin: Number(editServiceDuration),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setServices((prev) =>
        prev.map((s) => (s.id === serviceId ? data.service : s))
      );
      setEditingServiceId(null);
    }
  }

  async function handleToggleServiceActive(service: Service) {
    const res = await fetch(`/api/${tenant.slug}/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !service.active }),
    });
    if (res.ok) {
      const data = await res.json();
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? data.service : s))
      );
    }
  }

  async function handleDeleteService(serviceId: string) {
    const res = await fetch(`/api/${tenant.slug}/services/${serviceId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setServices((prev) => prev.filter((s) => s.id !== serviceId));
    }
  }

  async function handleAddStaff(e: React.FormEvent) {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    setSavingStaff(true);
    try {
      const res = await fetch(`/api/${tenant.slug}/staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newStaffName }),
      });
      if (res.ok) {
        const data = await res.json();
        setStaff((prev) => [...prev, data.staffMember]);
        setNewStaffName("");
      }
    } finally {
      setSavingStaff(false);
    }
  }

  async function handleToggleStaff(member: StaffMember) {
    const res = await fetch(`/api/${tenant.slug}/staff/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !member.active }),
    });
    if (res.ok) {
      const data = await res.json();
      setStaff((prev) =>
        prev.map((m) => (m.id === member.id ? data.staffMember : m))
      );
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMessage("");
    try {
      const res = await fetch(`/api/${tenant.slug}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: settingsName,
          phone: settingsPhone,
          address: settingsAddress,
          openTime: settingsOpenTime,
          closeTime: settingsCloseTime,
          slotDurationMin: Number(settingsSlotMin),
          accentColor: settingsAccent,
          adminPin: settingsPin,
          logoUrl: settingsLogoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSettingsMessage(data.error || "No se pudieron guardar los cambios.");
        return;
      }
      setTenant(data.tenant);
      setSettingsMessage("Cambios guardados correctamente.");
    } catch {
      setSettingsMessage("Error de conexión al guardar.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCopyPublicLink() {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/${tenant.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  }

  async function handleEnableNotifications() {
    setNotifMessage("");
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifMessage("Este navegador no soporta avisos locales.");
      return;
    }

    try {
      if ("serviceWorker" in navigator) {
        await navigator.serviceWorker.register("/sw.js");
      }
      const permission = await Notification.requestPermission();
      setNotifStatus(permission);
      if (permission === "granted") {
        setNotifMessage("Avisos activados en este dispositivo.");
      } else if (permission === "denied") {
        setNotifMessage(
          "Permiso bloqueado. Actívalo desde los ajustes del navegador."
        );
      }
    } catch {
      setNotifMessage("No se pudo activar el servicio de notificaciones.");
    }
  }

  async function handleTestNotification() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") {
      await handleEnableNotifications();
      return;
    }
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(`Nueva cita · ${tenant.name}`, {
          body: "Corte clásico · Hoy 4:30 PM · Cliente de prueba",
          icon: "/icons/icon-192.png",
        });
        setNotifMessage("Aviso de prueba enviado.");
        return;
      }
      new Notification(`Nueva cita · ${tenant.name}`, {
        body: "Corte clásico · Hoy 4:30 PM · Cliente de prueba",
      });
      setNotifMessage("Aviso de prueba enviado.");
    } catch {
      setNotifMessage("No se pudo mostrar el aviso de prueba.");
    }
  }

  // PIN gate view
  if (pinChecked && !unlocked) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center px-4">
        <div className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-white"
              style={{ backgroundColor: tenant.accentColor }}
            >
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-semibold text-[var(--ink-primary)]">
                {tenant.name}
              </h1>
              <p className="text-xs text-[var(--ink-secondary)]">
                Panel del dueño
              </p>
            </div>
          </div>

          <form onSubmit={handlePinSubmit} className="mt-5 space-y-3">
            <div>
              <label
                htmlFor="admin-pin"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Ingresa tu PIN de acceso
              </label>
              <input
                id="admin-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                placeholder="••••"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="mt-1.5 h-12 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-center text-lg tracking-[0.4em] text-[var(--ink-primary)] tabular-nums focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>

            {pinError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-white/10 text-sm font-medium text-white"
              style={{ backgroundColor: tenant.accentColor }}
            >
              Entrar al panel
            </button>

            <p className="pt-1 text-center text-xs text-[var(--ink-secondary)] tabular-nums">
              PIN de demostración: <span className="font-semibold">1234</span>
            </p>
          </form>

          <div className="mt-5 border-t border-[var(--surface-border)] pt-4 text-center">
            <Link
              href={`/${tenant.slug}`}
              className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              Volver a la página de reservas
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const confirmedCount = bookings.filter((b) => b.status === "confirmed").length;
  const completedCount = bookings.filter((b) => b.status === "completed").length;
  const estimatedTotal = bookings.reduce((sum, booking) => {
    if (booking.status === "cancelled" || booking.status === "blocked") {
      return sum;
    }
    const service = booking.serviceId
      ? serviceMap.get(booking.serviceId)
      : undefined;
    return sum + (service?.price ?? 0);
  }, 0);

  const activeStaff = staff.filter((m) => m.active);
  const bookingsByStaff = activeStaff.map((member) => ({
    ...member,
    count: bookings.filter(
      (b) =>
        b.staffId === member.id &&
        b.status !== "cancelled" &&
        b.status !== "blocked"
    ).length,
  }));

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof CalendarDays;
  }[] = [
    { id: "agenda", label: "Agenda", icon: CalendarDays },
    { id: "servicios", label: "Servicios", icon: Scissors },
    { id: "ajustes", label: "Ajustes", icon: Settings },
  ];

  const isTodaySelected = selectedDate === getTodayIsoDate();
  const sectionTitle =
    tab === "agenda"
      ? isTodaySelected
        ? "Agenda de hoy"
        : "Agenda"
      : tab === "servicios"
        ? "Servicios"
        : "Ajustes";

  return (
    <div className="min-h-dvh bg-[var(--surface-bg)] text-[var(--ink-primary)] lg:flex">
      {/* Sidebar fijo en PC */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--surface-border)] lg:bg-[var(--surface-card)]">
        <div className="border-b border-[var(--surface-border)] p-5">
          <div className="flex items-center gap-3">
            <TenantAvatar
              name={tenant.name}
              accentColor={tenant.accentColor}
              logoUrl={tenant.logoUrl}
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
                {tenant.name}
              </p>
              <p className="truncate font-mono text-[11px] text-[var(--ink-secondary)]">
                {tenant.companyCode} · /{tenant.slug}
              </p>
            </div>
          </div>
        </div>

        <nav aria-label="Navegación principal" className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/60 hover:text-[var(--ink-primary)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-[var(--surface-border)] p-4">
          <div className="text-xs text-[var(--ink-secondary)] tabular-nums">
            <p className="font-medium text-[var(--ink-primary)]">Horario</p>
            <p className="mt-0.5">
              {formatTime12h(tenant.openTime)} –{" "}
              {formatTime12h(tenant.closeTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyPublicLink}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                <span>Enlace copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar enlace cliente</span>
              </>
            )}
          </button>
          <Link
            href={`/${tenant.slug}`}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-xs font-medium text-white"
            style={{ backgroundColor: tenant.accentColor }}
          >
            <span>Abrir página pública</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Contenido principal */}
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col pb-24 lg:mx-0 lg:max-w-none lg:flex-1 lg:pb-10">
        {/* Cabecera móvil */}
        <header className="sticky top-0 z-10 border-b border-[var(--surface-border)] bg-[var(--surface-bg)]/95 px-4 py-3.5 backdrop-blur-sm lg:hidden">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium capitalize text-[var(--ink-secondary)]">
                {formatSpanishDate(selectedDate)}
              </p>
              <h1 className="truncate text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
                {tenant.name}
              </h1>
            </div>
            <Link
              href={`/${tenant.slug}`}
              className="shrink-0 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              Ver página
            </Link>
          </div>
        </header>

        {/* Cabecera PC */}
        <header className="hidden border-b border-[var(--surface-border)] bg-[var(--surface-card)] px-8 py-5 lg:block">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium capitalize text-[var(--ink-secondary)]">
                {formatSpanishDate(selectedDate)}
              </p>
              <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
                {sectionTitle}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              {tab === "agenda" && (
                <button
                  type="button"
                  onClick={() => setShowBlockForm((v) => !v)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white"
                  style={{ backgroundColor: tenant.accentColor }}
                >
                  <Ban className="h-4 w-4" />
                  <span>Bloquear hora</span>
                </button>
              )}
              <Link
                href={`/${tenant.slug}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
              >
                <span>Ver página pública</span>
                <ExternalLink className="h-4 w-4 text-[var(--ink-secondary)]" />
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full flex-1 px-4 pt-5 lg:max-w-5xl lg:px-8 lg:pt-8">
          {/* PESTAÑA AGENDA */}
          {tab === "agenda" && (
            <div className="space-y-5">
              {/* Sub-navegación limpia: Citas del día | Rendimiento y opiniones */}
              <div className="inline-grid w-full grid-cols-2 gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-1 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setAgendaView("day")}
                  className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-medium transition-colors ${
                    agendaView === "day"
                      ? "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span>Citas del día</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAgendaView("performance");
                    void fetchPerformance(perfDays);
                  }}
                  className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-xs font-medium transition-colors ${
                    agendaView === "performance"
                      ? "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Rendimiento y opiniones</span>
                </button>
              </div>

              {agendaView === "performance" ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                        Rendimiento del negocio
                      </h2>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Resumen real de citas, ingresos y satisfacción de clientes
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-1">
                      <button
                        type="button"
                        onClick={() => fetchPerformance(7)}
                        className={`h-8 rounded-lg px-3 text-xs font-medium ${
                          perfDays === 7
                            ? "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                            : "text-[var(--ink-secondary)]"
                        }`}
                      >
                        7 días
                      </button>
                      <button
                        type="button"
                        onClick={() => fetchPerformance(30)}
                        className={`h-8 rounded-lg px-3 text-xs font-medium ${
                          perfDays === 30
                            ? "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                            : "text-[var(--ink-secondary)]"
                        }`}
                      >
                        30 días
                      </button>
                    </div>
                  </div>

                  {/* 4 KPIs */}
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Ingresos cobrados
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[var(--ink-primary)] tabular-nums">
                        {formatPrice(
                          performance.completedRevenue,
                          tenant.currency
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)] tabular-nums">
                        Proyectado:{" "}
                        {formatPrice(
                          performance.projectedRevenue,
                          tenant.currency
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Citas completadas
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[var(--ink-primary)] tabular-nums">
                        {performance.completedCount}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)] tabular-nums">
                        {performance.confirmedCount} próximas ·{" "}
                        {performance.cancelledCount} canc.
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Asistencia
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[#059669] tabular-nums">
                        {performance.attendanceRate}%
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                        Últimos {performance.days} días
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Calificación
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-semibold text-[var(--ink-primary)] tabular-nums">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {performance.ratingSummary.count > 0
                          ? performance.ratingSummary.average.toFixed(1)
                          : "—"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)] tabular-nums">
                        {performance.ratingSummary.count}{" "}
                        {performance.ratingSummary.count === 1
                          ? "opinión"
                          : "opiniones"}
                      </p>
                    </div>
                  </div>

                  {loadingPerformance && (
                    <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Actualizando métricas...</span>
                    </div>
                  )}

                  {/* Dos columnas: Servicios + Equipo | Opiniones */}
                  <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
                    <div className="space-y-4 lg:col-span-6">
                      {/* Servicios más solicitados */}
                      <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                          Servicios más solicitados
                        </h3>
                        {performance.topServices.length === 0 ? (
                          <p className="mt-3 text-xs text-[var(--ink-secondary)]">
                            Aún no hay citas en este período.
                          </p>
                        ) : (
                          <ul className="mt-3.5 space-y-3">
                            {performance.topServices.map((srv) => {
                              const maxCount = Math.max(
                                1,
                                performance.topServices[0]?.count ?? 1
                              );
                              const pct = Math.round(
                                (srv.count / maxCount) * 100
                              );
                              return (
                                <li key={srv.serviceId} className="space-y-1">
                                  <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="truncate font-medium text-[var(--ink-primary)]">
                                      {srv.name}
                                    </span>
                                    <span className="shrink-0 text-[var(--ink-secondary)] tabular-nums">
                                      {srv.count} citas ·{" "}
                                      <strong className="text-[var(--ink-primary)]">
                                        {formatPrice(
                                          srv.revenue,
                                          tenant.currency
                                        )}
                                      </strong>
                                    </span>
                                  </div>
                                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${pct}%`,
                                        backgroundColor: tenant.accentColor,
                                      }}
                                    />
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      {/* Rendimiento por especialista */}
                      {performance.staffStats.length > 0 && (
                        <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                          <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                            Rendimiento por especialista
                          </h3>
                          <ul className="mt-3 space-y-2.5">
                            {performance.staffStats.map((member) => (
                              <li
                                key={member.staffId}
                                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2.5 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-[var(--ink-primary)]">
                                    {member.name}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)] tabular-nums">
                                    {member.completedCount} completadas
                                    {member.reviewCount > 0
                                      ? ` · ★ ${member.avgRating.toFixed(1)}`
                                      : ""}
                                  </p>
                                </div>
                                <span className="shrink-0 font-semibold text-[var(--ink-primary)] tabular-nums">
                                  {formatPrice(member.revenue, tenant.currency)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Opiniones con estrellas */}
                    <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 lg:col-span-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                          Opiniones de clientes
                        </h3>
                        <span className="text-xs text-[var(--ink-secondary)] tabular-nums">
                          {performance.reviews.length} registradas
                        </span>
                      </div>

                      {performance.reviews.length === 0 ? (
                        <p className="mt-3 text-xs text-[var(--ink-secondary)]">
                          Cuando marques una cita como completada podrás enviar
                          el enlace de valoración por WhatsApp.
                        </p>
                      ) : (
                        <ul className="mt-3.5 space-y-2.5">
                          {performance.reviews.map((review) => (
                            <li
                              key={review.id}
                              className={`rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3.5 ${
                                !review.visible ? "opacity-60" : ""
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                                    {review.customerName}
                                  </p>
                                  <p className="text-[11px] text-[var(--ink-secondary)]">
                                    {review.serviceName ?? "Cita verificada"}
                                    {review.staffName
                                      ? ` · ${review.staffName}`
                                      : ""}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-0.5">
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
                                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-primary)]">
                                  &ldquo;{review.comment}&rdquo;
                                </p>
                              )}

                              <div className="mt-2.5 flex items-center justify-between border-t border-[var(--surface-border)] pt-2">
                                <span className="text-[11px] text-[var(--ink-secondary)]">
                                  {review.visible
                                    ? "Visible en página pública"
                                    : "Oculta al público"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleReviewVisibility(
                                      review.id,
                                      !review.visible
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-primary)] hover:underline"
                                >
                                  {review.visible ? (
                                    <>
                                      <EyeOff className="h-3.5 w-3.5" />
                                      <span>Ocultar</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="h-3.5 w-3.5" />
                                      <span>Mostrar</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
              <section className="space-y-4 lg:col-span-8">
                {/* Barra selector de fecha + acciones */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleDateChange(shiftIsoDate(selectedDate, -1))
                      }
                      aria-label="Día anterior"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDateChange(getTodayIsoDate())}
                      className="h-10 rounded-lg px-3 text-xs font-medium capitalize text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                    >
                      {isTodaySelected
                        ? "Hoy"
                        : formatSpanishDate(selectedDate)}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDateChange(shiftIsoDate(selectedDate, 1))
                      }
                      aria-label="Día siguiente"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fetchBookingsForDate(selectedDate)}
                      aria-label="Actualizar citas"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${loadingBookings ? "animate-spin" : ""}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBlockForm((v) => !v)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-white lg:hidden"
                      style={{ backgroundColor: tenant.accentColor }}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Bloquear hora</span>
                    </button>
                  </div>
                </div>

                {/* Formulario rápido para bloquear hora */}
                {showBlockForm && (
                  <form
                    onSubmit={handleCreateBlock}
                    className="space-y-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                        Bloquear horario
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowBlockForm(false)}
                        className="rounded-lg p-1 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs text-[var(--ink-secondary)]">
                          Hora inicio
                        </label>
                        <input
                          type="time"
                          required
                          value={blockStartTime}
                          onChange={(e) => setBlockStartTime(e.target.value)}
                          className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[var(--ink-secondary)]">
                          Duración
                        </label>
                        <select
                          value={blockDuration}
                          onChange={(e) => setBlockDuration(e.target.value)}
                          className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
                        >
                          <option value="30">30 min</option>
                          <option value="60">1 hora</option>
                          <option value="90">1 h 30 min</option>
                          <option value="120">2 horas</option>
                        </select>
                      </div>

                      {staff.length > 0 && (
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-xs text-[var(--ink-secondary)]">
                            Aplica a
                          </label>
                          <select
                            value={blockStaffId}
                            onChange={(e) => setBlockStaffId(e.target.value)}
                            className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)]"
                          >
                            <option value="all">Todo el local</option>
                            {staff.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-[var(--ink-secondary)]">
                        Motivo (opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Almuerzo, diligencia..."
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingBlock}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white disabled:opacity-50"
                      style={{ backgroundColor: tenant.accentColor }}
                    >
                      {savingBlock ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Ban className="h-4 w-4" />
                      )}
                      <span>Guardar bloqueo</span>
                    </button>
                  </form>
                )}

                {/* Lista de citas */}
                {loadingBookings ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] py-10 text-sm text-[var(--ink-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Cargando agenda...</span>
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 text-center">
                    <p className="text-sm font-medium text-[var(--ink-primary)]">
                      Sin citas para este día
                    </p>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      Comparte tu enlace{" "}
                      <span className="font-medium text-[var(--ink-primary)]">
                        /{tenant.slug}
                      </span>{" "}
                      para empezar a recibir reservas.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {bookings.map((booking) => {
                      const service = booking.serviceId
                        ? serviceMap.get(booking.serviceId)
                        : undefined;
                      const member = booking.staffId
                        ? staffMap.get(booking.staffId)
                        : undefined;
                      const isBusy = busyBookingId === booking.id;
                      const cleanPhone = booking.customerPhone.replace(/\D/g, "");

                      return (
                        <li
                          key={booking.id}
                          className={`rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 ${
                            booking.status === "cancelled" ? "opacity-60" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                                {formatTime12h(booking.startTime)} –{" "}
                                {formatTime12h(booking.endTime)}
                              </p>
                              <p className="mt-1 truncate text-sm font-medium text-[var(--ink-primary)]">
                                {booking.customerName}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                                {booking.status === "blocked"
                                  ? member
                                    ? `Bloqueo · ${member.name}`
                                    : "Bloqueo de todo el local"
                                  : `${service?.name ?? "Servicio"}${
                                      member ? ` · ${member.name}` : ""
                                    }`}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${
                                booking.status === "completed"
                                  ? "bg-[#059669]/15 text-[#059669]"
                                  : booking.status === "cancelled"
                                    ? "bg-red-500/15 text-red-600 dark:text-red-400"
                                    : "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                              }`}
                            >
                              {booking.status === "confirmed"
                                ? "Confirmada"
                                : booking.status === "completed"
                                  ? "Completada"
                                  : booking.status === "blocked"
                                    ? "Bloqueada"
                                    : "Cancelada"}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--surface-border)] pt-3">
                            <div className="flex items-center gap-3 text-xs text-[var(--ink-secondary)] tabular-nums">
                              {booking.status !== "blocked" && (
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="h-3.5 w-3.5" />
                                  {booking.customerPhone}
                                </span>
                              )}
                              {service && (
                                <span className="font-semibold text-[var(--ink-primary)]">
                                  {formatPrice(service.price, tenant.currency)}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {booking.status === "confirmed" && (
                                <>
                                  {cleanPhone.length >= 7 && (
                                    <a
                                      href={`https://wa.me/${cleanPhone}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5 text-[#059669]" />
                                      <span>WhatsApp</span>
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleUpdateBookingStatus(
                                        booking.id,
                                        "completed"
                                      )
                                    }
                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-50"
                                  >
                                    <Check className="h-3.5 w-3.5 text-[#059669]" />
                                    <span>Completar</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleUpdateBookingStatus(
                                        booking.id,
                                        "cancelled"
                                      )
                                    }
                                    className="inline-flex h-8 items-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-red-600 disabled:opacity-50"
                                  >
                                    Cancelar
                                  </button>
                                </>
                              )}

                              {booking.status === "blocked" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleDeleteBooking(booking.id)
                                  }
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Desbloquear</span>
                                </button>
                              )}

                              {booking.status === "completed" && (
                                <>
                                  {cleanPhone.length >= 7 && (
                                    <a
                                      href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                                        `¡Gracias por visitarnos en ${tenant.name}, ${booking.customerName}! ¿Nos dejas tu opinión en 10 segundos? ${origin}/${tenant.slug}/opinar/${booking.id}`
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                                    >
                                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                      <span>Pedir opinión</span>
                                    </a>
                                  )}
                                  <Link
                                    href={`/${tenant.slug}/opinar/${booking.id}`}
                                    className="inline-flex h-8 items-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                                  >
                                    Opinar
                                  </Link>
                                </>
                              )}

                              {(booking.status === "cancelled" ||
                                booking.status === "completed") && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateBookingStatus(
                                      booking.id,
                                      "confirmed"
                                    )
                                  }
                                  className="inline-flex h-8 items-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-50"
                                >
                                  Reabrir
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Panel 2: Resumen del día */}
              <aside className="space-y-4 lg:col-span-4">
                <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                    Resumen del día
                  </h3>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Confirmadas
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[var(--ink-primary)] tabular-nums">
                        {confirmedCount}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Completadas
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[var(--ink-primary)] tabular-nums">
                        {completedCount}
                      </p>
                    </div>
                    <div className="col-span-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Ingreso estimado
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[var(--ink-primary)] tabular-nums">
                        {formatPrice(estimatedTotal, tenant.currency)}
                      </p>
                    </div>
                  </div>
                </div>

                {bookingsByStaff.length > 0 && (
                  <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      Por especialista
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {bookingsByStaff.map((member) => (
                        <li
                          key={member.id}
                          className="flex items-center justify-between text-sm"
                        >
                          <span className="inline-flex items-center gap-2 text-[var(--ink-primary)]">
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                              <User className="h-3.5 w-3.5" />
                            </span>
                            <span>{member.name}</span>
                          </span>
                          <span className="text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
                            {member.count}{" "}
                            {member.count === 1 ? "cita" : "citas"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
              )}
            </div>
          )}

          {/* PESTAÑA SERVICIOS */}
          {tab === "servicios" && (
            <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
              <section className="space-y-4 lg:col-span-8">
                {/* Nuevo servicio */}
                <form
                  onSubmit={handleCreateService}
                  className="space-y-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4"
                >
                  <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                    Agregar servicio
                  </h2>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                    <input
                      type="text"
                      required
                      placeholder="Nombre (ej. Fade + Ceja)"
                      value={newServiceName}
                      onChange={(e) => setNewServiceName(e.target.value)}
                      className="h-11 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] sm:col-span-6"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder={`Precio (${tenant.currency})`}
                      value={newServicePrice}
                      onChange={(e) => setNewServicePrice(e.target.value)}
                      className="h-11 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums sm:col-span-3"
                    />
                    <input
                      type="number"
                      min={5}
                      max={480}
                      required
                      placeholder="Minutos"
                      value={newServiceDuration}
                      onChange={(e) => setNewServiceDuration(e.target.value)}
                      className="h-11 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums sm:col-span-3"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingService}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white disabled:opacity-50 sm:w-auto"
                    style={{ backgroundColor: tenant.accentColor }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Agregar servicio</span>
                  </button>
                </form>

                {/* Listado editable */}
                <ul className="space-y-2.5">
                  {services.map((service) => {
                    const isEditing = editingServiceId === service.id;

                    if (isEditing) {
                      return (
                        <li
                          key={service.id}
                          className="space-y-3 rounded-xl border border-[var(--ink-primary)] bg-[var(--surface-card)] p-4"
                        >
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                            <input
                              type="text"
                              value={editServiceName}
                              onChange={(e) =>
                                setEditServiceName(e.target.value)
                              }
                              className="h-10 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] sm:col-span-6"
                            />
                            <input
                              type="number"
                              min={0}
                              value={editServicePrice}
                              onChange={(e) =>
                                setEditServicePrice(e.target.value)
                              }
                              className="h-10 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums sm:col-span-3"
                            />
                            <input
                              type="number"
                              min={5}
                              value={editServiceDuration}
                              onChange={(e) =>
                                setEditServiceDuration(e.target.value)
                              }
                              className="h-10 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums sm:col-span-3"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingServiceId(null)}
                              className="h-9 rounded-lg border border-[var(--surface-border)] px-3 text-xs font-medium text-[var(--ink-secondary)]"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditService(service.id)}
                              className="h-9 rounded-lg px-3.5 text-xs font-medium text-white"
                              style={{ backgroundColor: tenant.accentColor }}
                            >
                              Guardar
                            </button>
                          </div>
                        </li>
                      );
                    }

                    return (
                      <li
                        key={service.id}
                        className={`rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 ${
                          !service.active ? "opacity-65" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                              {service.name}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--ink-secondary)] tabular-nums">
                              {service.durationMin} min ·{" "}
                              {service.active
                                ? "Visible en reservas"
                                : "Oculto"}
                            </p>
                          </div>
                          <p className="shrink-0 text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                            {formatPrice(service.price, tenant.currency)}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-[var(--surface-border)] pt-2.5">
                          <button
                            type="button"
                            onClick={() => startEditService(service)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleServiceActive(service)}
                            className="inline-flex h-8 items-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                          >
                            {service.active ? "Ocultar" : "Activar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(service.id)}
                            aria-label={`Eliminar ${service.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--ink-secondary)] hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Panel 2: Equipo / Especialistas */}
              <aside className="space-y-4 lg:col-span-4">
                <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                    Especialistas
                  </h3>
                  <form onSubmit={handleAddStaff} className="mt-3 flex gap-2">
                    <input
                      type="text"
                      placeholder="Nombre del barbero..."
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      className="h-10 min-w-0 flex-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={savingStaff}
                      className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-white/10 px-3 text-xs font-medium text-white"
                      style={{ backgroundColor: tenant.accentColor }}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </form>

                  <ul className="mt-3 space-y-2">
                    {staff.map((member) => (
                      <li
                        key={member.id}
                        className="flex items-center justify-between rounded-lg border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 py-2 text-sm"
                      >
                        <span
                          className={
                            member.active
                              ? "text-[var(--ink-primary)]"
                              : "text-[var(--ink-secondary)] line-through"
                          }
                        >
                          {member.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleStaff(member)}
                          className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                        >
                          {member.active ? "Desactivar" : "Activar"}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          )}

          {/* PESTAÑA AJUSTES */}
          {tab === "ajustes" && (
            <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
              {/* Panel 1: Configuración editable del negocio */}
              <section className="space-y-3 lg:col-span-7">
                <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                  Datos del negocio
                </h2>
                <form
                  onSubmit={handleSaveSettings}
                  className="space-y-3.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 py-2.5 text-xs">
                    <span className="text-[var(--ink-secondary)]">
                      ID de empresa
                    </span>
                    <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                      {tenant.companyCode} ({tenant.id})
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Logo de la empresa
                    </label>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <TenantAvatar
                        name={settingsName || tenant.name}
                        accentColor={settingsAccent}
                        logoUrl={settingsLogoUrl}
                        size="lg"
                      />
                      <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {settingsLogoUrl ? "Cambiar logo" : "Subir logo"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const dataUrl =
                                await fileToOptimizedLogoDataUrl(file);
                              setSettingsLogoUrl(dataUrl);
                            } catch {
                              setSettingsMessage(
                                "No se pudo leer la imagen del logo."
                              );
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      {settingsLogoUrl && (
                        <button
                          type="button"
                          onClick={() => setSettingsLogoUrl(null)}
                          className="inline-flex h-10 items-center rounded-xl border border-[var(--surface-border)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Nombre del negocio
                    </label>
                    <input
                      type="text"
                      required
                      value={settingsName}
                      onChange={(e) => setSettingsName(e.target.value)}
                      className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Dirección
                    </label>
                    <input
                      type="text"
                      value={settingsAddress}
                      onChange={(e) => setSettingsAddress(e.target.value)}
                      className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        WhatsApp del negocio
                      </label>
                      <input
                        type="tel"
                        required
                        value={settingsPhone}
                        onChange={(e) => setSettingsPhone(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        PIN del panel (4-6 dígitos)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={settingsPin}
                        onChange={(e) =>
                          setSettingsPin(e.target.value.replace(/\D/g, ""))
                        }
                        className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-3 text-sm text-[var(--ink-primary)] tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Abre
                      </label>
                      <input
                        type="time"
                        value={settingsOpenTime}
                        onChange={(e) => setSettingsOpenTime(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--ink-primary)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Cierra
                      </label>
                      <input
                        type="time"
                        value={settingsCloseTime}
                        onChange={(e) => setSettingsCloseTime(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--ink-primary)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Turnos
                      </label>
                      <select
                        value={settingsSlotMin}
                        onChange={(e) => setSettingsSlotMin(e.target.value)}
                        className="mt-1 h-11 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-2.5 text-sm text-[var(--ink-primary)] tabular-nums"
                      >
                        <option value="15">15 min</option>
                        <option value="20">20 min</option>
                        <option value="30">30 min</option>
                        <option value="45">45 min</option>
                        <option value="60">60 min</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Color de acento
                    </label>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {ACCENT_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => setSettingsAccent(preset.hex)}
                          className={`inline-flex h-9 items-center gap-2 rounded-lg border px-2.5 text-xs font-medium ${
                            settingsAccent.toLowerCase() ===
                            preset.hex.toLowerCase()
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
                          value={settingsAccent}
                          onChange={(e) => setSettingsAccent(e.target.value)}
                          className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="tabular-nums">{settingsAccent}</span>
                      </label>
                    </div>
                  </div>

                  {settingsMessage && (
                    <p className="text-xs font-medium text-[#059669]">
                      {settingsMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white disabled:opacity-50"
                    style={{ backgroundColor: settingsAccent }}
                  >
                    {savingSettings && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Guardar cambios</span>
                  </button>
                </form>
              </section>

              {/* Panel 2: Apariencia, Avisos Push y Sesión */}
              <aside className="space-y-4 lg:col-span-5">
                <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Tema de pantalla
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Modo claro por defecto. Cambia a modo oscuro cuando
                    prefieras.
                  </p>
                  <div className="mt-3.5">
                    <ThemeToggle />
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Avisos de nuevas citas
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Recibe alertas en tu iPhone o Android cuando un cliente
                    reserve.
                  </p>

                  <div className="mt-3.5 space-y-2">
                    <button
                      type="button"
                      onClick={handleEnableNotifications}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white"
                      style={{ backgroundColor: tenant.accentColor }}
                    >
                      <Bell className="h-4 w-4" />
                      <span>
                        {notifStatus === "granted"
                          ? "Avisos activos en este teléfono"
                          : "Activar avisos en este teléfono"}
                      </span>
                    </button>

                    {notifStatus === "granted" && (
                      <button
                        type="button"
                        onClick={handleTestNotification}
                        className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                      >
                        Enviar aviso de prueba
                      </button>
                    )}

                    {notifMessage && (
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {notifMessage}
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4">
                  <button
                    type="button"
                    onClick={handleLockSession}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                  >
                    <Lock className="h-4 w-4 text-[var(--ink-secondary)]" />
                    <span>Bloquear panel (pedir PIN)</span>
                  </button>
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>

      {/* Prompt discreto de instalación para iOS Safari */}
      <IosInstallPrompt />

      {/* Navegación inferior fija en móvil/tablet */}
      <nav
        aria-label="Navegación del panel"
        className="pb-safe fixed bottom-0 left-0 right-0 z-20 border-t border-[var(--surface-border)] bg-[var(--surface-card)] lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  isActive
                    ? "text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
