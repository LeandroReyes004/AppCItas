import { Store } from "lucide-react";

type TenantAvatarProps = {
  name: string;
  accentColor: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
};

export function TenantAvatar({
  name,
  accentColor,
  logoUrl,
  size = "md",
}: TenantAvatarProps) {
  const sizeClass =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-12 w-12 rounded-xl"
        : "h-10 w-10 rounded-xl";

  const iconClass =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-5 w-5" : "h-4 w-4";

  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={`Logo de ${name}`}
        className={`${sizeClass} shrink-0 border border-[var(--surface-border)] bg-white object-cover`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center border border-white/10 text-white`}
      style={{ backgroundColor: accentColor }}
    >
      <Store className={iconClass} />
    </span>
  );
}
