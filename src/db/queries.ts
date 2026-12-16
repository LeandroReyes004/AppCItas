import { and, asc, desc, eq, gte } from "drizzle-orm";
import { db } from "./index";
import { bookings, reviews, services, staff, tenants } from "./schema";
import { getTodayIsoDate } from "@/lib/format";

function getIsoDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function listTenants(onlyActive = false) {
  if (onlyActive) {
    return db
      .select()
      .from(tenants)
      .where(eq(tenants.active, true))
      .orderBy(asc(tenants.name));
  }
  return db.select().from(tenants).orderBy(desc(tenants.createdAt));
}

export async function getTenantBySlug(slug: string) {
  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.slug, slug))
    .limit(1);

  return tenant ?? null;
}

export type PublicReviewItem = {
  id: string;
  customerName: string;
  rating: number;
  comment: string | null;
  staffName: string | null;
  createdAt: string;
};

export type RatingSummary = {
  average: number;
  count: number;
};

export async function getTenantPublicData(slug: string) {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) return null;

  const [activeServices, activeStaff, visibleReviews] = await Promise.all([
    db
      .select()
      .from(services)
      .where(and(eq(services.tenantId, tenant.id), eq(services.active, true)))
      .orderBy(asc(services.price)),
    db
      .select()
      .from(staff)
      .where(and(eq(staff.tenantId, tenant.id), eq(staff.active, true)))
      .orderBy(asc(staff.name)),
    db
      .select()
      .from(reviews)
      .where(and(eq(reviews.tenantId, tenant.id), eq(reviews.visible, true)))
      .orderBy(desc(reviews.createdAt)),
  ]);

  const staffMap = new Map(activeStaff.map((m) => [m.id, m.name]));
  const count = visibleReviews.length;
  const average =
    count > 0
      ? Number(
          (
            visibleReviews.reduce((acc, r) => acc + r.rating, 0) / count
          ).toFixed(1)
        )
      : 0;

  const publicReviews: PublicReviewItem[] = visibleReviews
    .slice(0, 6)
    .map((r) => ({
      id: r.id,
      customerName: r.customerName,
      rating: r.rating,
      comment: r.comment,
      staffName: r.staffId ? (staffMap.get(r.staffId) ?? null) : null,
      createdAt: r.createdAt,
    }));

  return {
    tenant,
    services: activeServices,
    staff: activeStaff,
    ratingSummary: { average, count } as RatingSummary,
    reviews: publicReviews,
  };
}

export type PerformanceReport = {
  days: number;
  completedCount: number;
  confirmedCount: number;
  cancelledCount: number;
  attendanceRate: number;
  completedRevenue: number;
  projectedRevenue: number;
  ratingSummary: RatingSummary;
  topServices: {
    serviceId: string;
    name: string;
    count: number;
    revenue: number;
  }[];
  staffStats: {
    staffId: string;
    name: string;
    completedCount: number;
    revenue: number;
    avgRating: number;
    reviewCount: number;
  }[];
  reviews: {
    id: string;
    bookingId: string;
    customerName: string;
    rating: number;
    comment: string | null;
    visible: boolean;
    staffName: string | null;
    serviceName: string | null;
    createdAt: string;
  }[];
};

export async function getTenantPerformance(
  tenantId: string,
  days = 30
): Promise<PerformanceReport> {
  const safeDays = days === 7 ? 7 : 30;
  const cutoffDate = getIsoDateDaysAgo(safeDays - 1);

  const [allServices, allStaff, periodBookings, allReviews] = await Promise.all([
    db.select().from(services).where(eq(services.tenantId, tenantId)),
    db.select().from(staff).where(eq(staff.tenantId, tenantId)),
    db
      .select()
      .from(bookings)
      .where(
        and(eq(bookings.tenantId, tenantId), gte(bookings.date, cutoffDate))
      ),
    db
      .select()
      .from(reviews)
      .where(eq(reviews.tenantId, tenantId))
      .orderBy(desc(reviews.createdAt)),
  ]);

  const serviceMap = new Map(allServices.map((s) => [s.id, s]));
  const staffMap = new Map(allStaff.map((m) => [m.id, m]));
  const bookingMap = new Map(periodBookings.map((b) => [b.id, b]));

  const nonBlocked = periodBookings.filter((b) => b.status !== "blocked");
  const completed = nonBlocked.filter((b) => b.status === "completed");
  const confirmed = nonBlocked.filter((b) => b.status === "confirmed");
  const cancelled = nonBlocked.filter((b) => b.status === "cancelled");

  const resolvedTotal = completed.length + cancelled.length;
  const attendanceRate =
    resolvedTotal > 0
      ? Math.round((completed.length / resolvedTotal) * 100)
      : 100;

  let completedRevenue = 0;
  let projectedRevenue = 0;

  const serviceAgg = new Map<
    string,
    { serviceId: string; name: string; count: number; revenue: number }
  >();

  for (const b of nonBlocked) {
    if (b.status === "cancelled") continue;
    const srv = b.serviceId ? serviceMap.get(b.serviceId) : undefined;
    const price = srv?.price ?? 0;

    projectedRevenue += price;
    if (b.status === "completed") {
      completedRevenue += price;
    }

    if (srv) {
      const current = serviceAgg.get(srv.id) ?? {
        serviceId: srv.id,
        name: srv.name,
        count: 0,
        revenue: 0,
      };
      current.count += 1;
      current.revenue += price;
      serviceAgg.set(srv.id, current);
    }
  }

  const topServices = [...serviceAgg.values()]
    .sort((a, b) => b.count - a.count || b.revenue - a.revenue)
    .slice(0, 5);

  const staffStats = allStaff
    .map((member) => {
      const memberCompleted = completed.filter((b) => b.staffId === member.id);
      const memberRevenue = memberCompleted.reduce((sum, b) => {
        const srv = b.serviceId ? serviceMap.get(b.serviceId) : undefined;
        return sum + (srv?.price ?? 0);
      }, 0);
      const memberReviews = allReviews.filter((r) => r.staffId === member.id);
      const avgRating =
        memberReviews.length > 0
          ? Number(
              (
                memberReviews.reduce((acc, r) => acc + r.rating, 0) /
                memberReviews.length
              ).toFixed(1)
            )
          : 0;

      return {
        staffId: member.id,
        name: member.name,
        completedCount: memberCompleted.length,
        revenue: memberRevenue,
        avgRating,
        reviewCount: memberReviews.length,
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.completedCount - a.completedCount);

  const reviewCount = allReviews.length;
  const avgAll =
    reviewCount > 0
      ? Number(
          (
            allReviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount
          ).toFixed(1)
        )
      : 0;

  return {
    days: safeDays,
    completedCount: completed.length,
    confirmedCount: confirmed.length,
    cancelledCount: cancelled.length,
    attendanceRate,
    completedRevenue,
    projectedRevenue,
    ratingSummary: {
      average: avgAll,
      count: reviewCount,
    },
    topServices,
    staffStats,
    reviews: allReviews.map((r) => {
      const b = bookingMap.get(r.bookingId);
      const srv = b?.serviceId ? serviceMap.get(b.serviceId) : undefined;
      return {
        id: r.id,
        bookingId: r.bookingId,
        customerName: r.customerName,
        rating: r.rating,
        comment: r.comment,
        visible: r.visible,
        staffName: r.staffId ? (staffMap.get(r.staffId)?.name ?? null) : null,
        serviceName: srv?.name ?? null,
        createdAt: r.createdAt,
      };
    }),
  };
}

export async function getTenantAdminSnapshot(slug: string, date: string) {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) return null;

  const [allServices, allStaff, dayBookings, performance] = await Promise.all([
    db
      .select()
      .from(services)
      .where(eq(services.tenantId, tenant.id))
      .orderBy(asc(services.name)),
    db
      .select()
      .from(staff)
      .where(eq(staff.tenantId, tenant.id))
      .orderBy(asc(staff.name)),
    db
      .select()
      .from(bookings)
      .where(and(eq(bookings.tenantId, tenant.id), eq(bookings.date, date)))
      .orderBy(asc(bookings.startTime)),
    getTenantPerformance(tenant.id, 30),
  ]);

  return {
    tenant,
    services: allServices,
    staff: allStaff,
    bookings: dayBookings,
    performance,
  };
}

export async function getReviewContext(slug: string, bookingId: string) {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) return null;

  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenant.id)))
    .limit(1);

  if (!booking || booking.status === "blocked") return null;

  const [serviceRows, staffRows, existingReviewRows] = await Promise.all([
    booking.serviceId
      ? db
          .select()
          .from(services)
          .where(eq(services.id, booking.serviceId))
          .limit(1)
      : Promise.resolve([]),
    booking.staffId
      ? db
          .select()
          .from(staff)
          .where(eq(staff.id, booking.staffId))
          .limit(1)
      : Promise.resolve([]),
    db
      .select()
      .from(reviews)
      .where(eq(reviews.bookingId, booking.id))
      .limit(1),
  ]);

  return {
    tenant,
    booking,
    serviceName: serviceRows[0]?.name ?? "Servicio",
    staffName: staffRows[0]?.name ?? null,
    existingReview: existingReviewRows[0] ?? null,
  };
}

export type SuperAdminTenantRow = {
  tenant: typeof tenants.$inferSelect;
  servicesCount: number;
  staffCount: number;
  totalBookings: number;
  todayBookings: number;
  avgRating: number;
  reviewCount: number;
  recentCustomers: {
    id: string;
    customerName: string;
    customerPhone: string;
    date: string;
    startTime: string;
    status: string;
  }[];
};

export async function getSuperAdminOverview() {
  const today = getTodayIsoDate();
  const [allTenants, allServices, allStaff, allBookings, allReviews] =
    await Promise.all([
      db.select().from(tenants).orderBy(desc(tenants.createdAt)),
      db.select().from(services),
      db.select().from(staff),
      db.select().from(bookings).orderBy(desc(bookings.createdAt)),
      db.select().from(reviews),
    ]);

  const rows: SuperAdminTenantRow[] = allTenants.map((tenant) => {
    const tenantServices = allServices.filter((s) => s.tenantId === tenant.id);
    const tenantStaff = allStaff.filter((m) => m.tenantId === tenant.id);
    const tenantBookings = allBookings.filter(
      (b) => b.tenantId === tenant.id && b.status !== "blocked"
    );
    const todayBookings = tenantBookings.filter(
      (b) => b.date === today && b.status !== "cancelled"
    );
    const tenantReviews = allReviews.filter((r) => r.tenantId === tenant.id);
    const avgRating =
      tenantReviews.length > 0
        ? Number(
            (
              tenantReviews.reduce((acc, r) => acc + r.rating, 0) /
              tenantReviews.length
            ).toFixed(1)
          )
        : 0;

    return {
      tenant,
      servicesCount: tenantServices.filter((s) => s.active).length,
      staffCount: tenantStaff.filter((m) => m.active).length,
      totalBookings: tenantBookings.length,
      todayBookings: todayBookings.length,
      avgRating,
      reviewCount: tenantReviews.length,
      recentCustomers: tenantBookings.slice(0, 8).map((b) => ({
        id: b.id,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        date: b.date,
        startTime: b.startTime,
        status: b.status,
      })),
    };
  });

  const nonBlockedBookings = allBookings.filter((b) => b.status !== "blocked");

  return {
    today,
    stats: {
      totalTenants: allTenants.length,
      activeTenants: allTenants.filter((t) => t.active).length,
      totalBookings: nonBlockedBookings.length,
      todayBookings: nonBlockedBookings.filter(
        (b) => b.date === today && b.status !== "cancelled"
      ).length,
    },
    rows,
  };
}
