import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { bookings, services, staff } from "@/db/schema";
import { computeAvailableSlots } from "@/lib/slots";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) {
    return NextResponse.json(
      { error: "Negocio no encontrado" },
      { status: 404 }
    );
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  const serviceId = searchParams.get("serviceId");
  const staffIdParam = searchParams.get("staffId");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Fecha inválida (usa YYYY-MM-DD)" },
      { status: 400 }
    );
  }

  let serviceDurationMin = tenant.slotDurationMin;
  if (serviceId) {
    const [service] = await db
      .select()
      .from(services)
      .where(and(eq(services.id, serviceId), eq(services.tenantId, tenant.id)))
      .limit(1);

    if (!service || !service.active) {
      return NextResponse.json(
        { error: "Servicio no disponible" },
        { status: 404 }
      );
    }
    serviceDurationMin = service.durationMin;
  }

  const [activeStaff, dayBookings] = await Promise.all([
    db
      .select()
      .from(staff)
      .where(and(eq(staff.tenantId, tenant.id), eq(staff.active, true))),
    db
      .select()
      .from(bookings)
      .where(and(eq(bookings.tenantId, tenant.id), eq(bookings.date, date))),
  ]);

  const selectedStaffId =
    staffIdParam && staffIdParam !== "any" ? staffIdParam : null;

  const slots = computeAvailableSlots({
    openTime: tenant.openTime,
    closeTime: tenant.closeTime,
    slotDurationMin: tenant.slotDurationMin,
    serviceDurationMin,
    date,
    bookings: dayBookings,
    activeStaffIds: activeStaff.map((s) => s.id),
    selectedStaffId,
  });

  return NextResponse.json({
    date,
    slots,
  });
}
