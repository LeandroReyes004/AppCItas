import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/review-form";
import { getReviewContext } from "@/db/queries";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string; bookingId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, bookingId } = await params;
  const ctx = await getReviewContext(slug, bookingId);
  if (!ctx) return { title: "Opinión no disponible" };
  return {
    title: `Califica tu cita · ${ctx.tenant.name}`,
  };
}

export default async function ReviewBookingPage({ params }: PageProps) {
  const { slug, bookingId } = await params;
  const ctx = await getReviewContext(slug, bookingId);

  if (!ctx) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full items-center justify-center px-4 py-8">
      <ReviewForm
        tenant={ctx.tenant}
        bookingId={ctx.booking.id}
        customerName={ctx.booking.customerName}
        serviceName={ctx.serviceName}
        staffName={ctx.staffName}
        date={ctx.booking.date}
        startTime={ctx.booking.startTime}
        initialRating={ctx.existingReview?.rating ?? 5}
        initialComment={ctx.existingReview?.comment ?? ""}
        alreadyReviewed={Boolean(ctx.existingReview)}
      />
    </main>
  );
}
