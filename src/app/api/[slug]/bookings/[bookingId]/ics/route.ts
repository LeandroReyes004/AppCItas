import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { bookings, services, staff } from "@/db/schema";
import { buildBookingIcs } from "@/lib/ics";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string; bookingId: string }> }
) {
  const { slug, bookingId } = await context.params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) {
    return NextResponse.json(
      { error: "Negocio no encontrado" },
      { status: 404 }
    );
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenant.id)))
    .limit(1);

  if (!booking) {
    return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });
  }

  const [serviceRow, staffRow] = await Promise.all([
    booking.serviceId
      ? db
          .select()
          .from(services)
          .where(eq(services.id, booking.serviceId))
          .limit(1)
      : Promise.resolve([]),
    booking.staffId
      ? db
          .select()
          .from(staff)
          .where(eq(staff.id, booking.staffId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  const icsContent = buildBookingIcs({
    bookingId: booking.id,
    tenantName: tenant.name,
    serviceName: serviceRow[0]?.name ?? "Cita",
    staffName: staffRow[0]?.name ?? null,
    customerName: booking.customerName,
    address: tenant.address,
    phone: tenant.phone,
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
  });

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="cita-${tenant.slug}-${booking.date}.ics"`,
    },
  });
}
