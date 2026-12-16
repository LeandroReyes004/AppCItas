import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OwnerLoginCard } from "@/components/owner-login-card";

export const metadata: Metadata = {
  title: "Iniciar sesión",
  description: "Entra al panel de agenda de tu negocio.",
};

export default function IngresarPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al inicio</span>
        </Link>
      </div>

      <OwnerLoginCard />
    </main>
  );
}
