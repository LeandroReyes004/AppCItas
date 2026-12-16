import { NextResponse } from "next/server";
import { getSuperAdminOverview } from "@/db/queries";

export async function GET() {
  const overview = await getSuperAdminOverview();
  return NextResponse.json(overview);
}
