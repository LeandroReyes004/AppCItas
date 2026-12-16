import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RegisterBusinessForm } from "@/components/register-business-form";

export const metadata: Metadata = {
  title: "Registrar empresa",
  description: "Crea tu página de reservas con tu logo, color y horario.",
};

export default function RegistroPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-8 lg:max-w-5xl lg:px-8 lg:py-10">
      <header className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al inicio</span>
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
          Registrar nueva empresa
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Configura el nombre, logo y color de tu negocio para activar reservas
          al instante.
        </p>
      </header>

      <RegisterBusinessForm />
    </main>
  );
}
