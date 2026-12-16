import { eq } from "drizzle-orm";
import { db, sqliteClient } from "./index";
import { bookings, reviews, services, staff, tenants } from "./schema";
import { getTodayIsoDate } from "../lib/format";

const DEMO_TENANT = {
  id: "tenant_barberia_el_clasico",
  companyCode: "EMP-001",
  slug: "barberia-el-clasico",
  name: "Barbería El Clásico",
  category: "Barbería",
  phone: "18095550142",
  accentColor: "#0F172A",
  logoUrl: null as string | null,
  openTime: "09:00",
  closeTime: "19:00",
  slotDurationMin: 30,
  currency: "RD$",
  address: "Av. Winston Churchill 42, Santo Domingo",
  adminPin: "1234",
  active: true,
};

const DEMO_SERVICES = [
  {
    id: "srv_corte_clasico",
    tenantId: DEMO_TENANT.id,
    name: "Corte clásico",
    price: 800,
    durationMin: 30,
    active: true,
  },
  {
    id: "srv_corte_barba",
    tenantId: DEMO_TENANT.id,
    name: "Corte + Barba",
    price: 1100,
    durationMin: 45,
    active: true,
  },
  {
    id: "srv_arreglo_barba",
    tenantId: DEMO_TENANT.id,
    name: "Arreglo de barba",
    price: 500,
    durationMin: 20,
    active: true,
  },
  {
    id: "srv_corte_escolar",
    tenantId: DEMO_TENANT.id,
    name: "Corte escolar",
    price: 600,
    durationMin: 30,
    active: true,
  },
];

const DEMO_STAFF = [
  {
    id: "stf_carlos_mendez",
    tenantId: DEMO_TENANT.id,
    name: "Carlos Méndez",
    active: true,
  },
  {
    id: "stf_luis_santana",
    tenantId: DEMO_TENANT.id,
    name: "Luis Santana",
    active: true,
  },
];

function getPastIsoDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function seed() {
  const today = getTodayIsoDate();
  const yesterday = getPastIsoDate(1);
  const twoDaysAgo = getPastIsoDate(2);
  const fourDaysAgo = getPastIsoDate(4);

  await db
    .insert(tenants)
    .values(DEMO_TENANT)
    .onConflictDoUpdate({
      target: tenants.id,
      set: {
        name: DEMO_TENANT.name,
        phone: DEMO_TENANT.phone,
        accentColor: DEMO_TENANT.accentColor,
        openTime: DEMO_TENANT.openTime,
        closeTime: DEMO_TENANT.closeTime,
        slotDurationMin: DEMO_TENANT.slotDurationMin,
        currency: DEMO_TENANT.currency,
        address: DEMO_TENANT.address,
      },
    });

  for (const service of DEMO_SERVICES) {
    await db
      .insert(services)
      .values(service)
      .onConflictDoNothing({ target: services.id });
  }

  for (const member of DEMO_STAFF) {
    await db
      .insert(staff)
      .values(member)
      .onConflictDoNothing({ target: staff.id });
  }

  const demoBookings = [
    {
      id: `bkg_demo_1_${today}`,
      tenantId: DEMO_TENANT.id,
      serviceId: "srv_corte_clasico",
      staffId: "stf_carlos_mendez",
      customerName: "Miguel Rosario",
      customerPhone: "809-555-0188",
      date: today,
      startTime: "10:00",
      endTime: "10:30",
      status: "confirmed" as const,
    },
    {
      id: `bkg_demo_2_${today}`,
      tenantId: DEMO_TENANT.id,
      serviceId: "srv_corte_barba",
      staffId: "stf_luis_santana",
      customerName: "Andrés Peña",
      customerPhone: "829-555-0194",
      date: today,
      startTime: "11:30",
      endTime: "12:15",
      status: "confirmed" as const,
    },
    {
      id: `bkg_demo_3_${today}`,
      tenantId: DEMO_TENANT.id,
      serviceId: "srv_arreglo_barba",
      staffId: "stf_carlos_mendez",
      customerName: "José Almonte",
      customerPhone: "849-555-0131",
      date: today,
      startTime: "15:00",
      endTime: "15:20",
      status: "confirmed" as const,
    },
    // Historial completado para demostrar métricas y reseñas verificadas
    {
      id: "bkg_hist_1",
      tenantId: DEMO_TENANT.id,
      serviceId: "srv_corte_barba",
      staffId: "stf_carlos_mendez",
      customerName: "Rafael Cabrera",
      customerPhone: "809-555-0144",
      date: yesterday,
      startTime: "11:00",
      endTime: "11:45",
      status: "completed" as const,
    },
    {
      id: "bkg_hist_2",
      tenantId: DEMO_TENANT.id,
      serviceId: "srv_corte_clasico",
      staffId: "stf_luis_santana",
      customerName: "Daniel Morales",
      customerPhone: "829-555-0172",
      date: yesterday,
      startTime: "16:00",
      endTime: "16:30",
      status: "completed" as const,
    },
    {
      id: "bkg_hist_3",
      tenantId: DEMO_TENANT.id,
      serviceId: "srv_corte_clasico",
      staffId: "stf_carlos_mendez",
      customerName: "Emmanuel Díaz",
      customerPhone: "849-555-0165",
      date: twoDaysAgo,
      startTime: "10:30",
      endTime: "11:00",
      status: "completed" as const,
    },
    {
      id: "bkg_hist_4",
      tenantId: DEMO_TENANT.id,
      serviceId: "srv_corte_barba",
      staffId: "stf_luis_santana",
      customerName: "Víctor Núñez",
      customerPhone: "809-555-0122",
      date: fourDaysAgo,
      startTime: "14:00",
      endTime: "14:45",
      status: "completed" as const,
    },
  ];

  for (const booking of demoBookings) {
    await db
      .insert(bookings)
      .values(booking)
      .onConflictDoNothing({ target: bookings.id });
  }

  const demoReviews = [
    {
      id: "rev_demo_1",
      tenantId: DEMO_TENANT.id,
      bookingId: "bkg_hist_1",
      staffId: "stf_carlos_mendez",
      customerName: "Rafael Cabrera",
      rating: 5,
      comment: "Puntuales y excelente terminación en la barba. Reservar tomó 15 segundos.",
      visible: true,
    },
    {
      id: "rev_demo_2",
      tenantId: DEMO_TENANT.id,
      bookingId: "bkg_hist_2",
      staffId: "stf_luis_santana",
      customerName: "Daniel Morales",
      rating: 5,
      comment: "Llegué a mi hora sin hacer fila. Muy buen trato.",
      visible: true,
    },
    {
      id: "rev_demo_3",
      tenantId: DEMO_TENANT.id,
      bookingId: "bkg_hist_3",
      staffId: "stf_carlos_mendez",
      customerName: "Emmanuel Díaz",
      rating: 4,
      comment: "Buen corte y local limpio, recomendado.",
      visible: true,
    },
  ];

  for (const review of demoReviews) {
    await db
      .insert(reviews)
      .values(review)
      .onConflictDoNothing({ target: reviews.id });
  }

  const [savedTenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, DEMO_TENANT.id))
    .limit(1);

  console.log(
    `Seed completado: ${savedTenant?.name} (/${savedTenant?.slug}) — ${DEMO_SERVICES.length} servicios, ${DEMO_STAFF.length} especialistas, ${demoBookings.length} citas y ${demoReviews.length} opiniones.`
  );
}

seed()
  .catch((error) => {
    console.error("Error ejecutando seed:", error);
    process.exitCode = 1;
  })
  .finally(() => {
    sqliteClient.close();
  });
