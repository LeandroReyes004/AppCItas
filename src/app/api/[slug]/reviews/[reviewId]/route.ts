import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { reviews } from "@/db/schema";
import { requireOwnerAccess } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; reviewId: string }> }
) {
  const { slug, reviewId } = await context.params;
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
  if (typeof body?.visible !== "boolean") {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const updated = await db
    .update(reviews)
    .set({ visible: body.visible })
    .where(and(eq(reviews.id, reviewId), eq(reviews.tenantId, tenant.id)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Opinión no encontrada" },
      { status: 404 }
    );
  }

  return NextResponse.json({ review: updated[0] });
}
