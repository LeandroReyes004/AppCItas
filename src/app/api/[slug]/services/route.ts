import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { services } from "@/db/schema";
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
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const price = Math.max(0, Math.round(Number(body?.price)));
  const durationMin = Math.max(5, Math.min(480, Math.round(Number(body?.durationMin))));

  if (name.length < 2 || Number.isNaN(price) || Number.isNaN(durationMin)) {
    return NextResponse.json(
      { error: "Completa nombre, precio y duración válidos." },
      { status: 400 }
    );
  }

  const created = {
    id: `srv_${crypto.randomUUID()}`,
    tenantId: tenant.id,
    name: name.slice(0, 80),
    price,
    durationMin,
    active: true,
  };

  await db.insert(services).values(created);
  return NextResponse.json({ service: created }, { status: 201 });
}
