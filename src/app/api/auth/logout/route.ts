import { NextResponse } from "next/server";
import {
  getCookieOptions,
  OWNER_COOKIE_NAME,
  SUPERADMIN_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const scope = typeof body?.scope === "string" ? body.scope : "all";

  const res = NextResponse.json({ ok: true });

  if (scope === "owner" || scope === "all") {
    res.cookies.set(OWNER_COOKIE_NAME, "", getCookieOptions(0));
  }
  if (scope === "superadmin" || scope === "all") {
    res.cookies.set(SUPERADMIN_COOKIE_NAME, "", getCookieOptions(0));
  }

  return res;
}
