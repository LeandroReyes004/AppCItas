import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import { OwnerPinGate } from "@/components/owner-pin-gate";
import { getTenantAdminSnapshot, getTenantBySlug } from "@/db/queries";
import { requireOwnerAccess } from "@/lib/auth";
import { getTodayIsoDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) {
    return { title: "Panel no encontrado" };
  }
  return {
    title: `Agenda · ${tenant.name}`,
  };
}

export default async function TenantAdminPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);

  if (!tenant) {
    notFound();
  }

  const authorized = await requireOwnerAccess(tenant.id);
  if (!authorized) {
    return (
      <OwnerPinGate
        slug={tenant.slug}
        name={tenant.name}
        accentColor={tenant.accentColor}
        logoUrl={tenant.logoUrl}
      />
    );
  }

  const { tab } = await searchParams;
  const initialTab =
    tab === "servicios" || tab === "ajustes" ? tab : "agenda";

  const today = getTodayIsoDate();
  const snapshot = await getTenantAdminSnapshot(slug, today);

  if (!snapshot) {
    notFound();
  }

  return (
    <AdminDashboard
      initialTab={initialTab}
      initialDate={today}
      initialTenant={snapshot.tenant}
      initialServices={snapshot.services}
      initialStaff={snapshot.staff}
      initialBookings={snapshot.bookings}
      initialPerformance={snapshot.performance}
    />
  );
}
