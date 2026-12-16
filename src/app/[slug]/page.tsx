import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingFlow } from "@/components/booking-flow";
import { getTenantBySlug, getTenantPublicData } from "@/db/queries";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) {
    return { title: "Negocio no encontrado" };
  }
  return {
    title: tenant.name,
    description: `Reserva tu cita en ${tenant.name} sin crear cuenta.`,
  };
}

export default async function TenantPublicPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getTenantPublicData(slug);

  if (!data) {
    notFound();
  }

  const { tenant, services, staff, ratingSummary, reviews } = data;

  if (!tenant.active) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-4 text-center">
        <div className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
          <h1 className="text-lg font-semibold text-[var(--ink-primary)]">
            {tenant.name}
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Las reservas en línea de este negocio están pausadas temporalmente.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] text-sm font-medium text-[var(--ink-primary)]"
          >
            Volver al directorio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-12 pt-6 lg:max-w-5xl lg:px-8 lg:pt-10">
      <BookingFlow
        tenant={tenant}
        services={services}
        staff={staff}
        ratingSummary={ratingSummary}
        reviews={reviews}
      />

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--surface-border)] pt-5 text-xs text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{tenant.name}</span>
          <Link href="/terminos" className="hover:text-[var(--ink-primary)]">
            Términos
          </Link>
          <Link href="/privacidad" className="hover:text-[var(--ink-primary)]">
            Privacidad
          </Link>
          <Link href="/cookies" className="hover:text-[var(--ink-primary)]">
            Cookies
          </Link>
        </div>
        <Link
          href={`/${tenant.slug}/admin`}
          className="font-medium text-[var(--ink-primary)] underline-offset-4 hover:underline"
        >
          Acceso dueño
        </Link>
      </footer>
    </main>
  );
}
