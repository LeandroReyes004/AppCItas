import { NextResponse } from "next/server";
import { getSuperAdminOverview } from "@/db/queries";
import { requireSuperAdminAccess } from "@/lib/auth";

export async function GET() {
  if (!(await requireSuperAdminAccess())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const overview = await getSuperAdminOverview();
  return NextResponse.json(overview);
}
