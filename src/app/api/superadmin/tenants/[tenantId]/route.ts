import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tenants } from "@/db/schema";
import { requireSuperAdminAccess } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  if (!(await requireSuperAdminAccess())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const patch: Partial<typeof tenants.$inferInsert> = {};
  if (typeof body.active === "boolean") {
    patch.active = body.active;
  }
  if (
    typeof body.accentColor === "string" &&
    /^#[0-9A-Fa-f]{6}$/.test(body.accentColor)
  ) {
    patch.accentColor = body.accentColor;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Sin cambios" }, { status: 400 });
  }

  const updated = await db
    .update(tenants)
    .set(patch)
    .where(eq(tenants.id, tenantId))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Empresa no encontrada" },
      { status: 404 }
    );
  }

  return NextResponse.json({ tenant: updated[0] });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ tenantId: string }> }
) {
  const { tenantId } = await context.params;
  if (!(await requireSuperAdminAccess())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const deleted = await db
    .delete(tenants)
    .where(eq(tenants.id, tenantId))
    .returning();

  if (deleted.length === 0) {
    return NextResponse.json(
      { error: "Empresa no encontrada" },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
