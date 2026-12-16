function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatIcsLocalDateTime(dateIso: string, time24: string): string {
  const cleanDate = dateIso.replace(/-/g, "");
  const [hh = "00", mm = "00"] = time24.split(":");
  return `${cleanDate}T${hh.padStart(2, "0")}${mm.padStart(2, "0")}00`;
}

export function buildBookingIcs(params: {
  bookingId: string;
  tenantName: string;
  serviceName: string;
  staffName?: string | null;
  customerName: string;
  address?: string | null;
  phone: string;
  date: string;
  startTime: string;
  endTime: string;
}): string {
  const dtStart = formatIcsLocalDateTime(params.date, params.startTime);
  const dtEnd = formatIcsLocalDateTime(params.date, params.endTime);
  const dtStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const summary = `${params.serviceName} — ${params.tenantName}`;
  const descriptionParts = [
    `Cliente: ${params.customerName}`,
    `Servicio: ${params.serviceName}`,
    params.staffName ? `Especialista: ${params.staffName}` : null,
    `Teléfono del negocio: ${params.phone}`,
  ].filter(Boolean);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Reservas PWA//Citas Locales//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(params.bookingId)}@reservas.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n"))}`,
    params.address ? `LOCATION:${escapeIcsText(params.address)}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((line): line is string => Boolean(line));

  return lines.join("\r\n");
}
