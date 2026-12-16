import type { Metadata } from "next";
import { SuperAdminPanel } from "@/components/super-admin-panel";
import { SuperAdminPinGate } from "@/components/superadmin-pin-gate";
import { getSuperAdminOverview } from "@/db/queries";
import { requireSuperAdminAccess } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Maestro",
  description: "Gestión multi-tenant de todas las empresas registradas.",
};

export default async function SuperAdminPage() {
  const authorized = await requireSuperAdminAccess();
  if (!authorized) {
    return <SuperAdminPinGate />;
  }

  const overview = await getSuperAdminOverview();

  return (
    <SuperAdminPanel
      initialStats={overview.stats}
      initialRows={overview.rows}
    />
  );
}
