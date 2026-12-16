import { NextResponse } from "next/server";
import { db } from "@/db";
import { tenants } from "@/db/schema";
import {
  buildOwnerSessionToken,
  buildSuperAdminSessionToken,
  getCookieOptions,
  OWNER_COOKIE_NAME,
  SUPERADMIN_COOKIE_NAME,
  timingSafeEqualString,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `auth:login:${ip}`,
    limit: 12,
    windowMs: 15 * 60 * 1000,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Demasiados intentos. Espera ${Math.ceil(rl.retryAfterSec / 60)} min e intenta de nuevo.`,
      },
      { status: 429 }
    );
  }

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

  // Direct Super Admin login
  const masterPin = process.env.SUPERADMIN_PIN ?? "0000";
  if (
    (normalized === "admin" ||
      normalized === "superadmin" ||
      normalized === "maestro") &&
    timingSafeEqualString(pin, masterPin)
  ) {
    const { token, maxAge } = buildSuperAdminSessionToken();
    const res = NextResponse.json({
      role: "superadmin",
      redirectTo: "/superadmin",
    });
    res.cookies.set(SUPERADMIN_COOKIE_NAME, token, getCookieOptions(maxAge));
    return res;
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

  if (!matched || !timingSafeEqualString(pin, matched.adminPin)) {
    return NextResponse.json(
      { error: "ID de empresa o PIN incorrecto. Verifica tus datos." },
      { status: 401 }
    );
  }

  const { token, maxAge } = buildOwnerSessionToken(matched.id, matched.slug);
  const res = NextResponse.json({
    role: "owner",
    slug: matched.slug,
    companyCode: matched.companyCode,
    name: matched.name,
    redirectTo: `/${matched.slug}/admin`,
  });
  res.cookies.set(OWNER_COOKIE_NAME, token, getCookieOptions(maxAge));
  return res;
}
