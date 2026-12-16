import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { staff } from "@/db/schema";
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

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Escribe el nombre del especialista." },
      { status: 400 }
    );
  }

  const created = {
    id: `stf_${crypto.randomUUID()}`,
    tenantId: tenant.id,
    name: name.slice(0, 60),
    active: true,
  };

  await db.insert(staff).values(created);
  return NextResponse.json({ staffMember: created }, { status: 201 });
}
