import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const BOOKING_STATUSES = [
  "confirmed",
  "cancelled",
  "completed",
  "blocked",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const tenants = sqliteTable("tenants", {
  id: text("id").primaryKey(),
  companyCode: text("company_code").notNull().default("EMP-001"),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull().default("Barbería"),
  phone: text("phone").notNull(),
  accentColor: text("accent_color").notNull().default("#0F172A"),
  logoUrl: text("logo_url"),
  openTime: text("open_time").notNull().default("09:00"),
  closeTime: text("close_time").notNull().default("19:00"),
  slotDurationMin: integer("slot_duration_min").notNull().default(30),
  currency: text("currency").notNull().default("RD$"),
  address: text("address"),
  adminPin: text("admin_pin").notNull().default("1234"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  termsAcceptedAt: text("terms_accepted_at"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});

export const services = sqliteTable(
  "services",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    price: integer("price").notNull(),
    durationMin: integer("duration_min").notNull(),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [index("services_tenant_idx").on(table.tenantId)]
);

export const staff = sqliteTable(
  "staff",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [index("staff_tenant_idx").on(table.tenantId)]
);

export const bookings = sqliteTable(
  "bookings",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    serviceId: text("service_id").references(() => services.id, {
      onDelete: "set null",
    }),
    staffId: text("staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    date: text("date").notNull(), // YYYY-MM-DD
    startTime: text("start_time").notNull(), // HH:mm (24h)
    endTime: text("end_time").notNull(), // HH:mm (24h)
    status: text("status", { enum: BOOKING_STATUSES })
      .notNull()
      .default("confirmed"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("bookings_tenant_date_idx").on(table.tenantId, table.date),
    index("bookings_tenant_slot_idx").on(
      table.tenantId,
      table.date,
      table.startTime
    ),
  ]
);

export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("push_subscriptions_tenant_idx").on(table.tenantId)]
);

export const reviews = sqliteTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bookingId: text("booking_id")
      .notNull()
      .unique()
      .references(() => bookings.id, { onDelete: "cascade" }),
    staffId: text("staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    customerName: text("customer_name").notNull(),
    rating: integer("rating").notNull(), // 1..5
    comment: text("comment"),
    visible: integer("visible", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("reviews_tenant_idx").on(table.tenantId)]
);

export type Tenant = typeof tenants.$inferSelect;
export type NewTenant = typeof tenants.$inferInsert;
export type Service = typeof services.$inferSelect;
export type StaffMember = typeof staff.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type Review = typeof reviews.$inferSelect;
