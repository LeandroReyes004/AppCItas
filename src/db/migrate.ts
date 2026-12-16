import { sqliteClient } from "./index";

async function migrate() {
  await sqliteClient.execute(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY NOT NULL,
      company_code TEXT NOT NULL DEFAULT 'EMP-001',
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Barbería',
      phone TEXT NOT NULL,
      accent_color TEXT NOT NULL DEFAULT '#0F172A',
      logo_url TEXT,
      open_time TEXT NOT NULL DEFAULT '09:00',
      close_time TEXT NOT NULL DEFAULT '19:00',
      slot_duration_min INTEGER NOT NULL DEFAULT 30,
      currency TEXT NOT NULL DEFAULT 'RD$',
      address TEXT,
      admin_pin TEXT NOT NULL DEFAULT '1234',
      active INTEGER NOT NULL DEFAULT 1,
      terms_accepted_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Safe column additions for older local DBs
  const info = await sqliteClient.execute("PRAGMA table_info(tenants)");
  const existingCols = new Set(info.rows.map((row) => String(row.name)));

  if (!existingCols.has("company_code")) {
    await sqliteClient.execute(
      "ALTER TABLE tenants ADD COLUMN company_code TEXT NOT NULL DEFAULT 'EMP-001'"
    );
  }
  if (!existingCols.has("category")) {
    await sqliteClient.execute(
      "ALTER TABLE tenants ADD COLUMN category TEXT NOT NULL DEFAULT 'Barbería'"
    );
  }
  if (!existingCols.has("logo_url")) {
    await sqliteClient.execute("ALTER TABLE tenants ADD COLUMN logo_url TEXT");
  }
  if (!existingCols.has("active")) {
    await sqliteClient.execute(
      "ALTER TABLE tenants ADD COLUMN active INTEGER NOT NULL DEFAULT 1"
    );
  }
  if (!existingCols.has("terms_accepted_at")) {
    await sqliteClient.execute(
      "ALTER TABLE tenants ADD COLUMN terms_accepted_at TEXT"
    );
  }

  await sqliteClient.execute(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      duration_min INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    )
  `);
  await sqliteClient.execute(
    "CREATE INDEX IF NOT EXISTS services_tenant_idx ON services(tenant_id)"
  );

  await sqliteClient.execute(`
    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    )
  `);
  await sqliteClient.execute(
    "CREATE INDEX IF NOT EXISTS staff_tenant_idx ON staff(tenant_id)"
  );

  await sqliteClient.execute(`
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      service_id TEXT REFERENCES services(id) ON DELETE SET NULL,
      staff_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await sqliteClient.execute(
    "CREATE INDEX IF NOT EXISTS bookings_tenant_date_idx ON bookings(tenant_id, date)"
  );
  await sqliteClient.execute(
    "CREATE INDEX IF NOT EXISTS bookings_tenant_slot_idx ON bookings(tenant_id, date, start_time)"
  );

  await sqliteClient.execute(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await sqliteClient.execute(
    "CREATE INDEX IF NOT EXISTS push_subscriptions_tenant_idx ON push_subscriptions(tenant_id)"
  );

  await sqliteClient.execute(`
    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY NOT NULL,
      tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
      staff_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT,
      visible INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await sqliteClient.execute(
    "CREATE INDEX IF NOT EXISTS reviews_tenant_idx ON reviews(tenant_id)"
  );

  const dbTarget = (process.env.DATABASE_URL ?? "file:./data/booking.db").startsWith(
    "libsql://"
  )
    ? "Turso (remoto)"
    : "SQLite (local)";
  console.log(`Esquema verificado correctamente en ${dbTarget}.`);
}

migrate()
  .catch((error) => {
    console.error("Error en migración:", error);
    process.exitCode = 1;
  })
  .finally(() => {
    sqliteClient.close();
  });
