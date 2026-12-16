"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Star } from "lucide-react";
import { TenantAvatar } from "@/components/tenant-avatar";
import type { Tenant } from "@/db/schema";
import { formatSpanishDate, formatTime12h } from "@/lib/format";

type ReviewFormProps = {
  tenant: Tenant;
  bookingId: string;
  customerName: string;
  serviceName: string;
  staffName: string | null;
  date: string;
  startTime: string;
  initialRating?: number;
  initialComment?: string | null;
  alreadyReviewed: boolean;
};

const RATING_LABELS: Record<number, string> = {
  1: "Malo",
  2: "Regular",
  3: "Bueno",
  4: "Muy bueno",
  5: "Excelente",
};

export function ReviewForm({
  tenant,
  bookingId,
  customerName,
  serviceName,
  staffName,
  date,
  startTime,
  initialRating = 5,
  initialComment = "",
  alreadyReviewed,
}: ReviewFormProps) {
  const [rating, setRating] = useState<number>(initialRating);
  const [comment, setComment] = useState<string>(initialComment ?? "");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [submitted, setSubmitted] = useState<boolean>(alreadyReviewed);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`/api/${tenant.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo guardar tu opinión.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6">
      <div className="flex items-center gap-3">
        <TenantAvatar
          name={tenant.name}
          accentColor={tenant.accentColor}
          logoUrl={tenant.logoUrl}
          size="lg"
        />
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-[var(--ink-primary)]">
            {tenant.name}
          </h1>
          <p className="text-xs text-[var(--ink-secondary)]">
            {serviceName}
            {staffName ? ` · ${staffName}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
        Cita de <strong className="text-[var(--ink-primary)]">{customerName}</strong>{" "}
        · <span className="capitalize">{formatSpanishDate(date)}</span> ·{" "}
        <span className="tabular-nums">{formatTime12h(startTime)}</span>
      </div>

      {submitted ? (
        <div className="mt-6 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#059669]/15 text-[#059669]">
            <Check className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
            ¡Gracias por tu opinión!
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Calificaste este servicio con {rating} de 5 estrellas.
          </p>

          <div className="mt-3 flex items-center justify-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-5 w-5 ${
                  star <= rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-[var(--surface-border)]"
                }`}
              />
            ))}
          </div>

          {comment.trim() && (
            <p className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3 text-xs text-[var(--ink-primary)]">
              &ldquo;{comment.trim()}&rdquo;
            </p>
          )}

          <div className="mt-6 space-y-2">
            <Link
              href={`/${tenant.slug}`}
              className="inline-flex h-12 w-full items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-medium text-white"
              style={{ backgroundColor: tenant.accentColor }}
            >
              Volver a {tenant.name}
            </Link>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="inline-flex h-10 w-full items-center justify-center text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              Editar mi opinión
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <p className="text-center text-sm font-semibold text-[var(--ink-primary)]">
              ¿Qué tal te fue con el servicio?
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} estrellas`}
                    onClick={() => setRating(star)}
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] transition-colors hover:border-[var(--ink-primary)]"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        active
                          ? "fill-amber-400 text-amber-400"
                          : "text-[var(--ink-secondary)]/40"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-center text-xs font-medium text-[var(--ink-secondary)]">
              {RATING_LABELS[rating]}
            </p>
          </div>

          <div>
            <label
              htmlFor="review-comment"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Comentario (opcional)
            </label>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={400}
              placeholder="Cuéntanos qué te gustó o qué podemos mejorar..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-bg)] p-3 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 focus:border-[var(--ink-primary)] focus:outline-none"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: tenant.accentColor }}
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Enviar opinión</span>
          </button>
        </form>
      )}
    </div>
  );
}
