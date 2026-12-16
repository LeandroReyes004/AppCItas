import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Política de Cookies",
  description: "Información sobre cookies esenciales de sesión y preferencias.",
};

export default function CookiesPage() {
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
            Política de Cookies
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Última actualización: diciembre 2026
          </p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            Solo cookies técnicas esenciales
          </h2>
          <p>
            Esta aplicación utiliza únicamente cookies técnicas estrictamente
            necesarias para mantener la seguridad y el funcionamiento del
            sistema. No utilizamos cookies de publicidad ni rastreadores de
            terceros.
          </p>
        </section>

        <div className="overflow-x-auto rounded-xl border border-[var(--surface-border)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--surface-border)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Nombre</th>
                <th className="px-3.5 py-2.5 font-semibold">Finalidad</th>
                <th className="px-3.5 py-2.5 font-semibold">Duración</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--surface-border)] text-[var(--ink-secondary)]">
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--ink-primary)]">
                  reservas_owner_session
                </td>
                <td className="px-3.5 py-2.5">
                  Cookie firmada <code className="font-mono">HttpOnly</code>{" "}
                  para mantener la sesión segura del dueño del negocio.
                </td>
                <td className="px-3.5 py-2.5">30 días</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--ink-primary)]">
                  reservas_superadmin_session
                </td>
                <td className="px-3.5 py-2.5">
                  Cookie firmada <code className="font-mono">HttpOnly</code> del
                  Panel Maestro administrativo.
                </td>
                <td className="px-3.5 py-2.5">14 días</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-mono text-[var(--ink-primary)]">
                  booking-theme
                </td>
                <td className="px-3.5 py-2.5">
                  Preferencia local de tema claro u oscuro en tu dispositivo.
                </td>
                <td className="px-3.5 py-2.5">Persistente</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </main>
  );
}
