import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { BOOKING_STATUSES, bookings, type BookingStatus } from "@/db/schema";
import { requireOwnerAccess } from "@/lib/auth";

export async function PATCH(
  request: Request,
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

  if (!(await requireOwnerAccess(tenant.id))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const status = body?.status as BookingStatus | undefined;

  if (!status || !BOOKING_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }

  const updated = await db
    .update(bookings)
    .set({ status })
    .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenant.id)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Cita no encontrada" },
      { status: 404 }
    );
  }

  return NextResponse.json({ booking: updated[0] });
}

export async function DELETE(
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

  if (!(await requireOwnerAccess(tenant.id))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const deleted = await db
    .delete(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenant.id)))
    .returning();

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Registro no encontrado" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
