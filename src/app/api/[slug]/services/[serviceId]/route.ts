import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { services } from "@/db/schema";
import { requireOwnerAccess } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; serviceId: string }> }
) {
  const { slug, serviceId } = await context.params;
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
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const patch: Partial<typeof services.$inferInsert> = {};
  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    patch.name = body.name.trim().slice(0, 80);
  }
  if (body.price !== undefined && !Number.isNaN(Number(body.price))) {
    patch.price = Math.max(0, Math.round(Number(body.price)));
  }
  if (
    body.durationMin !== undefined &&
    !Number.isNaN(Number(body.durationMin))
  ) {
    patch.durationMin = Math.max(
      5,
      Math.min(480, Math.round(Number(body.durationMin)))
    );
  }
  if (typeof body.active === "boolean") {
    patch.active = body.active;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: "No hay cambios para guardar" },
      { status: 400 }
    );
  }

  const updated = await db
    .update(services)
    .set(patch)
    .where(and(eq(services.id, serviceId), eq(services.tenantId, tenant.id)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Servicio no encontrado" },
      { status: 404 }
    );
  }

  return NextResponse.json({ service: updated[0] });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string; serviceId: string }> }
) {
  const { slug, serviceId } = await context.params;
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
    .delete(services)
    .where(and(eq(services.id, serviceId), eq(services.tenantId, tenant.id)))
    .returning();

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Servicio no encontrado" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
