import type { Metadata } from "next";
import { SuperAdminPanel } from "@/components/super-admin-panel";
import { getSuperAdminOverview } from "@/db/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Maestro",
  description: "Gestión multi-tenant de todas las empresas registradas.",
};

export default async function SuperAdminPage() {
  const overview = await getSuperAdminOverview();
  const masterPin = process.env.SUPERADMIN_PIN ?? "0000";

  return (
    <SuperAdminPanel
      initialStats={overview.stats}
      initialRows={overview.rows}
      masterPin={masterPin}
    />
  );
}
