import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { services, staff, tenants } from "@/db/schema";
import {
  buildOwnerSessionToken,
  getCookieOptions,
  OWNER_COOKIE_NAME,
} from "@/lib/auth";
import {
  getStarterServicesForCategory,
  RESERVED_SLUGS,
  slugify,
} from "@/lib/slug";

function isValidLogoUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.length > 350_000) return false;
  return (
    value.startsWith("data:image/") ||
    value.startsWith("https://") ||
    value.startsWith("http://")
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const rawSlug =
    typeof body.slug === "string" && body.slug.trim() ? body.slug : name;
  const slug = slugify(rawSlug);
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const category =
    typeof body.category === "string" && body.category.trim()
      ? body.category.trim().slice(0, 60)
      : "Barbería";
  const address =
    typeof body.address === "string" && body.address.trim()
      ? body.address.trim().slice(0, 140)
      : null;
  const accentColor =
    typeof body.accentColor === "string" &&
    /^#[0-9A-Fa-f]{6}$/.test(body.accentColor)
      ? body.accentColor
      : "#0F172A";
  const openTime =
    typeof body.openTime === "string" && /^\d{2}:\d{2}$/.test(body.openTime)
      ? body.openTime
      : "09:00";
  const closeTime =
    typeof body.closeTime === "string" && /^\d{2}:\d{2}$/.test(body.closeTime)
      ? body.closeTime
      : "19:00";
  const slotDurationMin = Math.max(
    10,
    Math.min(120, Math.round(Number(body.slotDurationMin) || 30))
  );
  const adminPin =
    typeof body.adminPin === "string" && /^\d{4,6}$/.test(body.adminPin.trim())
      ? body.adminPin.trim()
      : "1234";
  const ownerName =
    typeof body.ownerName === "string" ? body.ownerName.trim().slice(0, 60) : "";
  const logoUrl = isValidLogoUrl(body.logoUrl) ? body.logoUrl : null;

  if (body.acceptedTerms !== true) {
    return NextResponse.json(
      { error: "Debes aceptar los Términos y la Política de Privacidad." },
      { status: 400 }
    );
  }

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Escribe el nombre de la empresa." },
      { status: 400 }
    );
  }

  if (slug.length < 2 || RESERVED_SLUGS.has(slug)) {
    return NextResponse.json(
      { error: "El enlace elegido no es válido o está reservado." },
      { status: 400 }
    );
  }

  if (phone.replace(/\D/g, "").length < 7) {
    return NextResponse.json(
      { error: "Escribe un teléfono o WhatsApp válido." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.slug, slug))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: `El enlace /${slug} ya está ocupado. Prueba con otro nombre.` },
      { status: 409 }
    );
  }

  const existingTenants = await db
    .select({ companyCode: tenants.companyCode })
    .from(tenants);

  const maxNumber = existingTenants.reduce((max, row) => {
    const match = /^EMP-(\d+)$/.exec(row.companyCode);
    const num = match ? Number(match[1]) : 0;
    return Math.max(max, num);
  }, 0);

  const companyCode = `EMP-${String(maxNumber + 1).padStart(3, "0")}`;
  const tenantId = `emp_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;

  const newTenant = {
    id: tenantId,
    companyCode,
    slug,
    name: name.slice(0, 80),
    category,
    phone: phone.slice(0, 30),
    accentColor,
    logoUrl,
    openTime,
    closeTime,
    slotDurationMin,
    currency: "RD$",
    address,
    adminPin,
    active: true,
    termsAcceptedAt: new Date().toISOString(),
  };

  const starterServices = getStarterServicesForCategory(category);

  await db.transaction(async (tx) => {
    await tx.insert(tenants).values(newTenant);

    for (const srv of starterServices) {
      await tx.insert(services).values({
        id: `srv_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
        tenantId,
        name: srv.name,
        price: srv.price,
        durationMin: srv.durationMin,
        active: true,
      });
    }

    if (ownerName.length >= 2) {
      await tx.insert(staff).values({
        id: `stf_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
        tenantId,
        name: ownerName,
        active: true,
      });
    }
  });

  const { token, maxAge } = buildOwnerSessionToken(newTenant.id, newTenant.slug);
  const res = NextResponse.json(
    {
      tenant: newTenant,
      starterServicesCount: starterServices.length,
    },
    { status: 201 }
  );
  res.cookies.set(OWNER_COOKIE_NAME, token, getCookieOptions(maxAge));
  return res;
}
