import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { getTenantBySlug } from "@/db/queries";
import { bookings, reviews } from "@/db/schema";

export async function POST(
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

  const body = await request.json().catch(() => null);
  const bookingId =
    typeof body?.bookingId === "string" ? body.bookingId.trim() : "";
  const rating = Math.round(Number(body?.rating));
  const rawComment =
    typeof body?.comment === "string" ? body.comment.trim() : "";
  const comment = rawComment ? rawComment.slice(0, 400) : null;

  if (!bookingId || Number.isNaN(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "Elige una calificación de 1 a 5 estrellas." },
      { status: 400 }
    );
  }

  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenant.id)))
    .limit(1);

  if (!booking || booking.status === "blocked") {
    return NextResponse.json(
      { error: "Cita no encontrada para opinar." },
      { status: 404 }
    );
  }

  const newReview = {
    id: `rev_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
    tenantId: tenant.id,
    bookingId: booking.id,
    staffId: booking.staffId,
    customerName: booking.customerName,
    rating,
    comment,
    visible: true,
  };

  await db
    .insert(reviews)
    .values(newReview)
    .onConflictDoUpdate({
      target: reviews.bookingId,
      set: {
        rating,
        comment,
      },
    });

  return NextResponse.json({ review: newReview }, { status: 201 });
}
