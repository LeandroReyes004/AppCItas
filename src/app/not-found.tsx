import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
        <h1 className="text-lg font-semibold text-[var(--ink-primary)]">
          Negocio no encontrado
        </h1>
        <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
          Revisa el enlace o vuelve al directorio para elegir un negocio activo.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0F172A] px-4 text-sm font-medium text-white"
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
