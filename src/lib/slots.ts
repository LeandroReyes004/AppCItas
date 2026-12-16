import { getTodayIsoDate } from "./format";

export type ExistingBookingSlot = {
  staffId: string | null;
  startTime: string;
  endTime: string;
  status: string;
};

export type AvailableSlot = {
  startTime: string;
  endTime: string;
  availableStaffIds: string[];
};

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function rangesOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

export function computeAvailableSlots(params: {
  openTime: string;
  closeTime: string;
  slotDurationMin: number;
  serviceDurationMin: number;
  date: string;
  bookings: ExistingBookingSlot[];
  activeStaffIds: string[];
  selectedStaffId: string | null; // null = cualquiera / sin especialista
  now?: Date;
}): AvailableSlot[] {
  const {
    openTime,
    closeTime,
    slotDurationMin,
    serviceDurationMin,
    date,
    bookings,
    activeStaffIds,
    selectedStaffId,
    now = new Date(),
  } = params;

  const openMin = timeToMinutes(openTime);
  const closeMin = timeToMinutes(closeTime);
  const step = Math.max(10, slotDurationMin || 30);
  const duration = Math.max(10, serviceDurationMin || step);

  const activeBookings = bookings
    .filter((b) => b.status !== "cancelled")
    .map((b) => ({
      staffId: b.staffId,
      start: timeToMinutes(b.startTime),
      end: timeToMinutes(b.endTime),
    }));

  const isToday = date === getTodayIsoDate();
  const minAllowedStart = isToday
    ? now.getHours() * 60 + now.getMinutes() + 10
    : -1;

  const slots: AvailableSlot[] = [];

  for (let start = openMin; start + duration <= closeMin; start += step) {
    if (start < minAllowedStart) continue;
    const end = start + duration;

    // A global block (staffId === null) blocks everyone when staff exist
    const hasGlobalBlock = activeBookings.some(
      (b) => b.staffId === null && rangesOverlap(start, end, b.start, b.end)
    );
    if (hasGlobalBlock) continue;

    if (activeStaffIds.length === 0) {
      const hasAnyConflict = activeBookings.some((b) =>
        rangesOverlap(start, end, b.start, b.end)
      );
      if (!hasAnyConflict) {
        slots.push({
          startTime: minutesToTime(start),
          endTime: minutesToTime(end),
          availableStaffIds: [],
        });
      }
      continue;
    }

    const candidates = selectedStaffId
      ? activeStaffIds.filter((id) => id === selectedStaffId)
      : activeStaffIds;

    const freeStaff = candidates.filter((staffId) => {
      return !activeBookings.some(
        (b) => b.staffId === staffId && rangesOverlap(start, end, b.start, b.end)
      );
    });

    if (freeStaff.length > 0) {
      slots.push({
        startTime: minutesToTime(start),
        endTime: minutesToTime(end),
        availableStaffIds: freeStaff,
      });
    }
  }

  return slots;
}

export function getNextDays(count = 14): {
  iso: string;
  shortLabel: string;
  dayNumber: string;
  weekday: string;
  monthShort: string;
}[] {
  const days = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);

  for (let i = 0; i < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const iso = `${year}-${month}-${day}`;

    const weekday = new Intl.DateTimeFormat("es-DO", {
      weekday: "short",
    })
      .format(d)
      .replace(".", "");
    const monthShort = new Intl.DateTimeFormat("es-DO", {
      month: "short",
    })
      .format(d)
      .replace(".", "");

    days.push({
      iso,
      shortLabel: i === 0 ? "Hoy" : i === 1 ? "Mañana" : weekday,
      dayNumber: String(d.getDate()),
      weekday,
      monthShort,
    });
  }

  return days;
}
