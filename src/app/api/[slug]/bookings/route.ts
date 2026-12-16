import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { bookings, services, staff } from "@/db/schema";
import { requireOwnerAccess } from "@/lib/auth";
import {
  computeAvailableSlots,
  minutesToTime,
  timeToMinutes,
} from "@/lib/slots";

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

  if (!(await requireOwnerAccess(tenant.id))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "Fecha inválida" }, { status: 400 });
  }

  const dayBookings = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.tenantId, tenant.id), eq(bookings.date, date)))
    .orderBy(asc(bookings.startTime));

  return NextResponse.json({ date, bookings: dayBookings });
}

export async function POST(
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

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const date = typeof body.date === "string" ? body.date.trim() : "";
  const startTime =
    typeof body.startTime === "string" ? body.startTime.trim() : "";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
    return NextResponse.json(
      { error: "Fecha u hora inválida" },
      { status: 400 }
    );
  }

  // Admin quick slot block
  if (body.type === "block") {
    if (!(await requireOwnerAccess(tenant.id))) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
    const durationMin = Math.max(
      15,
      Math.min(480, Number(body.durationMin) || tenant.slotDurationMin)
    );
    const endTime = minutesToTime(timeToMinutes(startTime) + durationMin);
    const reason =
      typeof body.reason === "string" && body.reason.trim()
        ? body.reason.trim().slice(0, 80)
        : "Horario bloqueado";
    const staffId =
      typeof body.staffId === "string" && body.staffId !== "all" && body.staffId
        ? body.staffId
        : null;

    const newBlock = {
      id: `blk_${crypto.randomUUID()}`,
      tenantId: tenant.id,
      serviceId: null,
      staffId,
      customerName: reason,
      customerPhone: "Bloqueo interno",
      date,
      startTime,
      endTime,
      status: "blocked" as const,
    };

    await db.insert(bookings).values(newBlock);
    return NextResponse.json({ booking: newBlock }, { status: 201 });
  }

  // Client booking flow
  if (!tenant.active) {
    return NextResponse.json(
      { error: "Las reservas de este negocio están pausadas temporalmente." },
      { status: 403 }
    );
  }
  const serviceId =
    typeof body.serviceId === "string" ? body.serviceId.trim() : "";
  const customerName =
    typeof body.customerName === "string" ? body.customerName.trim() : "";
  const customerPhone =
    typeof body.customerPhone === "string" ? body.customerPhone.trim() : "";
  const requestedStaffId =
    typeof body.staffId === "string" && body.staffId !== "any" && body.staffId
      ? body.staffId.trim()
      : null;

  if (!serviceId) {
    return NextResponse.json(
      { error: "Elige un servicio para continuar." },
      { status: 400 }
    );
  }
  if (customerName.length < 2) {
    return NextResponse.json(
      { error: "Escribe tu nombre completo." },
      { status: 400 }
    );
  }
  if (customerPhone.replace(/\D/g, "").length < 7) {
    return NextResponse.json(
      { error: "Escribe un teléfono de WhatsApp válido." },
      { status: 400 }
    );
  }

  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, serviceId), eq(services.tenantId, tenant.id)))
    .limit(1);

  if (!service || !service.active) {
    return NextResponse.json(
      { error: "Este servicio ya no está disponible." },
      { status: 404 }
    );
  }

  const result = await db.transaction(async (tx) => {
    const [activeStaff, dayBookings] = await Promise.all([
      tx
        .select()
        .from(staff)
        .where(and(eq(staff.tenantId, tenant.id), eq(staff.active, true))),
      tx
        .select()
        .from(bookings)
        .where(and(eq(bookings.tenantId, tenant.id), eq(bookings.date, date))),
    ]);

    const availableSlots = computeAvailableSlots({
      openTime: tenant.openTime,
      closeTime: tenant.closeTime,
      slotDurationMin: tenant.slotDurationMin,
      serviceDurationMin: service.durationMin,
      date,
      bookings: dayBookings,
      activeStaffIds: activeStaff.map((s) => s.id),
      selectedStaffId: requestedStaffId,
    });

    const matchingSlot = availableSlots.find((s) => s.startTime === startTime);
    if (!matchingSlot) {
      return { conflict: true as const };
    }

    const assignedStaffId =
      requestedStaffId ?? matchingSlot.availableStaffIds[0] ?? null;
    const assignedStaff =
      activeStaff.find((s) => s.id === assignedStaffId) ?? null;

    const newBooking = {
      id: `bkg_${crypto.randomUUID()}`,
      tenantId: tenant.id,
      serviceId: service.id,
      staffId: assignedStaffId,
      customerName: customerName.slice(0, 80),
      customerPhone: customerPhone.slice(0, 30),
      date,
      startTime: matchingSlot.startTime,
      endTime: matchingSlot.endTime,
      status: "confirmed" as const,
    };

    await tx.insert(bookings).values(newBooking);

    return {
      conflict: false as const,
      booking: newBooking,
      service,
      staffName: assignedStaff?.name ?? null,
    };
  });

  if (result.conflict) {
    return NextResponse.json(
      {
        error:
          "Esa hora acaba de ocuparse. Por favor selecciona otro horario disponible.",
      },
      { status: 409 }
    );
  }

  return NextResponse.json(
    {
      booking: result.booking,
      service: result.service,
      staffName: result.staffName,
      icsUrl: `/api/${tenant.slug}/bookings/${result.booking.id}/ics`,
    },
    { status: 201 }
  );
}
