import { NextResponse } from "next/server";
import { getTenantBySlug, getTenantPerformance } from "@/db/queries";
import { requireOwnerAccess } from "@/lib/auth";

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
  const days = Number(searchParams.get("days")) === 7 ? 7 : 30;
  const report = await getTenantPerformance(tenant.id, days);

  return NextResponse.json(report);
}
