import crypto from "node:crypto";
import { cookies } from "next/headers";

export const OWNER_COOKIE_NAME = "reservas_owner_session";
export const SUPERADMIN_COOKIE_NAME = "reservas_superadmin_session";

const OWNER_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SUPERADMIN_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

export type OwnerSessionPayload = {
  role: "owner";
  tenantId: string;
  slug: string;
  iat: number;
  exp: number;
};

export type SuperAdminSessionPayload = {
  role: "superadmin";
  iat: number;
  exp: number;
};

type AnySessionPayload = OwnerSessionPayload | SuperAdminSessionPayload;

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  // Fallback for local dev when SESSION_SECRET isn't configured yet
  const seed = `${process.env.SUPERADMIN_PIN ?? "0000"}::${
    process.env.DATABASE_URL ?? "local-sqlite"
  }::reservas-v2-session`;
  return crypto.createHash("sha256").update(seed).digest("hex");
}

function signPayload(payload: AnySessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken<T extends AnySessionPayload>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (
      !parsed ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildOwnerSessionToken(
  tenantId: string,
  slug: string
): { token: string; maxAge: number } {
  const now = Math.floor(Date.now() / 1000);
  return {
    token: signPayload({
      role: "owner",
      tenantId,
      slug,
      iat: now,
      exp: now + OWNER_TTL_SECONDS,
    }),
    maxAge: OWNER_TTL_SECONDS,
  };
}

export function buildSuperAdminSessionToken(): {
  token: string;
  maxAge: number;
} {
  const now = Math.floor(Date.now() / 1000);
  return {
    token: signPayload({
      role: "superadmin",
      iat: now,
      exp: now + SUPERADMIN_TTL_SECONDS,
    }),
    maxAge: SUPERADMIN_TTL_SECONDS,
  };
}

export function getCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function getOwnerSession(): Promise<OwnerSessionPayload | null> {
  const store = await cookies();
  const raw = store.get(OWNER_COOKIE_NAME)?.value;
  if (!raw) return null;
  const parsed = verifyToken<OwnerSessionPayload>(raw);
  if (!parsed || parsed.role !== "owner") return null;
  return parsed;
}

export async function getSuperAdminSession(): Promise<SuperAdminSessionPayload | null> {
  const store = await cookies();
  const raw = store.get(SUPERADMIN_COOKIE_NAME)?.value;
  if (!raw) return null;
  const parsed = verifyToken<SuperAdminSessionPayload>(raw);
  if (!parsed || parsed.role !== "superadmin") return null;
  return parsed;
}

export async function requireOwnerAccess(tenantId: string): Promise<boolean> {
  const superAdmin = await getSuperAdminSession();
  if (superAdmin) return true;

  const owner = await getOwnerSession();
  return Boolean(owner && owner.tenantId === tenantId);
}

export async function requireSuperAdminAccess(): Promise<boolean> {
  const superAdmin = await getSuperAdminSession();
  return Boolean(superAdmin);
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
