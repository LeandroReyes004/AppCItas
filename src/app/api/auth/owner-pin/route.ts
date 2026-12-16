import { NextResponse } from "next/server";
import { getTenantBySlug } from "@/db/queries";
import {
  buildOwnerSessionToken,
  getCookieOptions,
  OWNER_COOKIE_NAME,
  timingSafeEqualString,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `auth:owner-pin:${ip}`,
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
  const slug = typeof body?.slug === "string" ? body.slug.trim() : "";
  const pin = typeof body?.pin === "string" ? body.pin.trim() : "";

  if (!slug || !pin) {
    return NextResponse.json(
      { error: "Ingresa el PIN de acceso." },
      { status: 400 }
    );
  }

  const tenant = await getTenantBySlug(slug);
  if (!tenant || !timingSafeEqualString(pin, tenant.adminPin)) {
    return NextResponse.json(
      { error: "PIN incorrecto. Verifica e intenta de nuevo." },
      { status: 401 }
    );
  }

  const { token, maxAge } = buildOwnerSessionToken(tenant.id, tenant.slug);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(OWNER_COOKIE_NAME, token, getCookieOptions(maxAge));
  return res;
}
