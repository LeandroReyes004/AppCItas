import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Términos y Condiciones",
  description: "Condiciones de uso de la plataforma de reservas.",
};

export default function TerminosPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 lg:py-14">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Volver al inicio</span>
      </Link>

      <article className="mt-6 space-y-6 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 sm:p-8">
        <header className="border-b border-[var(--surface-border)] pb-4">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Términos y Condiciones de Uso
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Última actualización: diciembre 2026
          </p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            1. Naturaleza del servicio
          </h2>
          <p>
            Esta plataforma provee software de agenda y reservas en línea para
            negocios locales independientes (barberías, salones, consultorios y
            servicios por cita). El operador de la plataforma actúa únicamente
            como proveedor tecnológico y no presta los servicios presenciales
            ofrecidos por los establecimientos registrados.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            2. Responsabilidad de cada establecimiento
          </h2>
          <p>
            Cada negocio registrado es el único responsable de la veracidad de
            sus precios, horarios, disponibilidad, calidad del servicio
            presencial, política de cancelaciones, cobros y trato hacia sus
            clientes, así como del resguardo de su PIN y credenciales de acceso.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            3. Uso aceptable y suspensión
          </h2>
          <p>
            Queda prohibido utilizar la plataforma para spam, suplantación de
            identidad, contenido ilícito o reserva fraudulenta automatizada. El
            administrador de la plataforma podrá pausar o cancelar el acceso de
            cuentas que incumplan estas reglas o mantengan pagos pendientes.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            4. Disponibilidad y soporte
          </h2>
          <p>
            Trabajamos para mantener el servicio disponible de forma continua,
            pudiendo realizar mantenimientos técnicos programados. El uso de la
            plataforma implica la aceptación de estos términos y de nuestra{" "}
            <Link
              href="/privacidad"
              className="font-medium text-[var(--ink-primary)] underline"
            >
              Política de Privacidad
            </Link>{" "}
            y{" "}
            <Link
              href="/cookies"
              className="font-medium text-[var(--ink-primary)] underline"
            >
              Política de Cookies
            </Link>
            .
          </p>
        </section>
      </article>
    </main>
  );
}
