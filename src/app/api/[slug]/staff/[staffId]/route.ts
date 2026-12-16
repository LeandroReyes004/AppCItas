import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { staff } from "@/db/schema";
import { requireOwnerAccess } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; staffId: string }> }
) {
  const { slug, staffId } = await context.params;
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
  const patch: Partial<typeof staff.$inferInsert> = {};
  if (typeof body?.name === "string" && body.name.trim().length >= 2) {
    patch.name = body.name.trim().slice(0, 60);
  }
  if (typeof body?.active === "boolean") {
    patch.active = body.active;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
  }

  const updated = await db
    .update(staff)
    .set(patch)
    .where(and(eq(staff.id, staffId), eq(staff.tenantId, tenant.id)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Especialista no encontrado" },
      { status: 404 }
    );
  }

  return NextResponse.json({ staffMember: updated[0] });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string; staffId: string }> }
) {
  const { slug, staffId } = await context.params;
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
    .delete(staff)
    .where(and(eq(staff.id, staffId), eq(staff.tenantId, tenant.id)))
    .returning();

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Especialista no encontrado" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
