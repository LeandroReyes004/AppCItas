import { NextResponse } from "next/server";
import { db } from "@/db";
import { tenants } from "@/db/schema";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const identifierRaw =
    typeof body.identifier === "string" ? body.identifier.trim() : "";
  const pin = typeof body.pin === "string" ? body.pin.trim() : "";

  if (!identifierRaw || !pin) {
    return NextResponse.json(
      { error: "Ingresa el ID o enlace de tu empresa y tu PIN." },
      { status: 400 }
    );
  }

  const normalized = identifierRaw
    .toLowerCase()
    .replace(/^\/+/, "")
    .trim();
  const digitsOnly = identifierRaw.replace(/\D/g, "");

  // Optional direct Super Admin login if user enters "admin" or "maestro" + master PIN
  const masterPin = process.env.SUPERADMIN_PIN ?? "0000";
  if (
    (normalized === "admin" ||
      normalized === "superadmin" ||
      normalized === "maestro") &&
    pin === masterPin
  ) {
    return NextResponse.json({
      role: "superadmin",
      redirectTo: "/superadmin",
    });
  }

  const allTenants = await db.select().from(tenants);
  const matched = allTenants.find((t) => {
    const codeMatch = t.companyCode.toLowerCase() === normalized;
    const slugMatch = t.slug.toLowerCase() === normalized;
    const idMatch = t.id.toLowerCase() === normalized;
    const phoneMatch =
      digitsOnly.length >= 7 &&
      t.phone.replace(/\D/g, "").endsWith(digitsOnly);
    return codeMatch || slugMatch || idMatch || phoneMatch;
  });

  if (!matched || matched.adminPin !== pin) {
    return NextResponse.json(
      { error: "ID de empresa o PIN incorrecto. Verifica tus datos." },
      { status: 401 }
    );
  }

  return NextResponse.json({
    role: "owner",
    slug: matched.slug,
    companyCode: matched.companyCode,
    name: matched.name,
    redirectTo: `/${matched.slug}/admin`,
  });
}
