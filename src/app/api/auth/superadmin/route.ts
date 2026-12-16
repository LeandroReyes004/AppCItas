import { NextResponse } from "next/server";
import {
  buildSuperAdminSessionToken,
  getCookieOptions,
  SUPERADMIN_COOKIE_NAME,
  timingSafeEqualString,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    key: `auth:superadmin:${ip}`,
    limit: 10,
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
  const pin = typeof body?.pin === "string" ? body.pin.trim() : "";
  const masterPin = process.env.SUPERADMIN_PIN ?? "0000";

  if (!pin || !timingSafeEqualString(pin, masterPin)) {
    return NextResponse.json(
      { error: "PIN maestro incorrecto." },
      { status: 401 }
    );
  }

  const { token, maxAge } = buildSuperAdminSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SUPERADMIN_COOKIE_NAME, token, getCookieOptions(maxAge));
  return res;
}
