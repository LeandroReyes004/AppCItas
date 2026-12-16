export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export const RESERVED_SLUGS = new Set([
  "api",
  "admin",
  "registro",
  "superadmin",
  "icons",
  "manifest.webmanifest",
  "sw.js",
  "login",
  "logout",
]);

export const BUSINESS_CATEGORIES = [
  "Barbería",
  "Salón de belleza / Uñas",
  "Clínica / Consultorio",
  "Spa y masajes",
  "Taller / Detailing",
  "Asesoría / Servicios",
] as const;

export function getStarterServicesForCategory(category: string): {
  name: string;
  price: number;
  durationMin: number;
}[] {
  switch (category) {
    case "Salón de belleza / Uñas":
      return [
        { name: "Manicure en gel", price: 900, durationMin: 45 },
        { name: "Lavado y blower", price: 1000, durationMin: 45 },
        { name: "Diseño de cejas", price: 500, durationMin: 20 },
      ];
    case "Clínica / Consultorio":
      return [
        { name: "Consulta general", price: 1500, durationMin: 30 },
        { name: "Limpieza / Evaluación", price: 2200, durationMin: 45 },
      ];
    case "Spa y masajes":
      return [
        { name: "Masaje relajante", price: 2000, durationMin: 60 },
        { name: "Limpieza facial", price: 1800, durationMin: 45 },
      ];
    case "Taller / Detailing":
      return [
        { name: "Lavado detallado interior y exterior", price: 1500, durationMin: 60 },
        { name: "Cambio de aceite y revisión", price: 2500, durationMin: 45 },
      ];
    case "Asesoría / Servicios":
      return [
        { name: "Sesión de asesoría", price: 1500, durationMin: 45 },
        { name: "Evaluación inicial", price: 800, durationMin: 30 },
      ];
    default:
      return [
        { name: "Corte clásico", price: 800, durationMin: 30 },
        { name: "Corte + Barba", price: 1100, durationMin: 45 },
      ];
  }
}
