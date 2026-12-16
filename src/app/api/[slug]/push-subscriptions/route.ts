import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { pushSubscriptions } from "@/db/schema";
import { requireOwnerAccess } from "@/lib/auth";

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

  if (!(await requireOwnerAccess(tenant.id))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  const p256dh = typeof body?.keys?.p256dh === "string" ? body.keys.p256dh : "";
  const auth = typeof body?.keys?.auth === "string" ? body.keys.auth : "";

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json(
      { error: "Suscripción push inválida" },
      { status: 400 }
    );
  }

  await db
    .insert(pushSubscriptions)
    .values({
      id: `psh_${crypto.randomUUID()}`,
      tenantId: tenant.id,
      endpoint,
      p256dh,
      auth,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        tenantId: tenant.id,
        p256dh,
        auth,
      },
    });

  return NextResponse.json({ ok: true }, { status: 201 });
}
