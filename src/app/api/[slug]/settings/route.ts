import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { tenants } from "@/db/schema";
import { requireOwnerAccess } from "@/lib/auth";

export async function PATCH(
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

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const patch: Partial<typeof tenants.$inferInsert> = {};

  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    patch.name = body.name.trim().slice(0, 80);
  }
  if (typeof body.phone === "string" && body.phone.trim().length >= 7) {
    patch.phone = body.phone.trim().slice(0, 30);
  }
  if (typeof body.address === "string") {
    patch.address = body.address.trim().slice(0, 140) || null;
  }
  if (typeof body.openTime === "string" && /^\d{2}:\d{2}$/.test(body.openTime)) {
    patch.openTime = body.openTime;
  }
  if (
    typeof body.closeTime === "string" &&
    /^\d{2}:\d{2}$/.test(body.closeTime)
  ) {
    patch.closeTime = body.closeTime;
  }
  if (
    body.slotDurationMin !== undefined &&
    !Number.isNaN(Number(body.slotDurationMin))
  ) {
    patch.slotDurationMin = Math.max(
      10,
      Math.min(120, Math.round(Number(body.slotDurationMin)))
    );
  }
  if (
    typeof body.accentColor === "string" &&
    /^#[0-9A-Fa-f]{6}$/.test(body.accentColor)
  ) {
    patch.accentColor = body.accentColor;
  }
  if (typeof body.adminPin === "string" && /^\d{4,6}$/.test(body.adminPin)) {
    patch.adminPin = body.adminPin;
  }
  if (typeof body.category === "string" && body.category.trim().length >= 2) {
    patch.category = body.category.trim().slice(0, 60);
  }
  if (body.logoUrl === null) {
    patch.logoUrl = null;
  } else if (
    typeof body.logoUrl === "string" &&
    body.logoUrl.length <= 350_000 &&
    (body.logoUrl.startsWith("data:image/") ||
      body.logoUrl.startsWith("https://") ||
      body.logoUrl.startsWith("http://"))
  ) {
    patch.logoUrl = body.logoUrl;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: "No hay cambios válidos" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(tenants)
    .set(patch)
    .where(eq(tenants.id, tenant.id))
    .returning();

  return NextResponse.json({ tenant: updated });
}
