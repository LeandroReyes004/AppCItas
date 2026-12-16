import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Política de Privacidad",
  description: "Cómo protegemos y tratamos los datos en la plataforma.",
};

export default function PrivacidadPage() {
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
            Política de Privacidad y Protección de Datos
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Última actualización: diciembre 2026
          </p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            1. Datos mínimos que recopilamos
          </h2>
          <p>
            Para clientes que reservan una cita, únicamente solicitamos{" "}
            <strong className="text-[var(--ink-primary)]">
              nombre y teléfono (WhatsApp)
            </strong>{" "}
            con el único fin de coordinar y confirmar la cita solicitada. Para
            establecimientos registrados, almacenamos los datos comerciales del
            negocio (nombre, dirección, teléfono, servicios, logo y horarios).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            2. Aislamiento entre negocios
          </h2>
          <p>
            Cada establecimiento cuenta con un identificador único de empresa y
            acceso protegido mediante sesiones seguras. Ningún negocio puede ver
            las citas, teléfonos ni clientes de otro establecimiento.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            3. Finalidad y no comercialización de datos
          </h2>
          <p>
            No vendemos, alquilamos ni compartimos los números telefónicos ni
            datos personales de clientes con terceros publicitarios. Cada
            negocio es responsable del uso adecuado de los datos de contacto de
            sus propios clientes conforme a la normativa aplicable de protección
            de datos personales (incluyendo la Ley 172-13 en República
            Dominicana y estándares equivalentes).
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            4. Derechos de acceso y eliminación
          </h2>
          <p>
            Cualquier cliente o titular de negocio puede solicitar la corrección
            o eliminación de sus datos de cita o cuenta directamente al
            establecimiento correspondiente o al administrador de la plataforma.
          </p>
        </section>
      </article>
    </main>
  );
}
