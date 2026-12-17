# Reservas — Plataforma Multi-Tenant de Citas (PWA)

Aplicación web progresiva (**PWA**) multi-tenant para reservas y citas de negocios locales (barberías, salones de belleza, clínicas dentales, consultorios, spas, detailing y profesionales independientes), optimizada para **iPhone (iOS Safari)**, **Android** y **PC**.

---

## Qué incluye actualmente (V1 → V2.1)

### 1. Experiencia del cliente final (Cero fricción)
- **Sin cuentas ni contraseñas:** cada negocio tiene su enlace único (`/[slug]`, ej. `/barberia-el-clasico`) con su **logo**, **color de marca**, horario y calificación promedio en estrellas.
- **Reserva en 3 pasos (15 segundos):**
  1. Selección de servicio (precio en `RD$` y duración) y especialista (o *"Cualquiera disponible"*).
  2. Selector de fecha (próximos 14 días) + cuadrícula dinámica de horas libres calculadas en vivo restando citas ocupadas y bloqueos manuales.
  3. Solo **Nombre** y **Teléfono (WhatsApp)**, con validación transaccional en backend para evitar dobles reservas (`409 Conflict`).
- **Post-confirmación:** descarga directa de archivo **`.ics`** compatible con Apple Calendar y Google Calendar, más botón **Enviar comprobante por WhatsApp** (`wa.me`).
- **Opiniones verificadas con estrellas (`/[slug]/opinar/[bookingId]`):** solo clientes con cita real pueden calificar de 1 a 5 estrellas y dejar comentario opcional.

### 2. Panel del dueño (`/[slug]/admin`) — Móvil + PC
- **Diseño adaptable:**
  - **Celular:** barra de navegación inferior fija con 3 pestañas (**Agenda**, **Servicios**, **Ajustes**).
  - **PC:** barra lateral fija + vista amplia de **dos paneles**.
- **Agenda diaria interactiva:** navegar fechas, ver citas del día, abrir WhatsApp directo al cliente, marcar **Completar**, **Cancelar**, **Reabrir**, enviar enlace **Pedir opinión** y usar **Bloquear hora** (bloqueo inmediato que oculta el horario en `/[slug]`).
- **Rendimiento y opiniones (7 y 30 días):** ingresos cobrados y proyectados, citas completadas, tasa de asistencia, servicios más solicitados, rendimiento por especialista y control para mostrar/ocultar reseñas en la página pública.
- **Gestión de catálogo y equipo:** CRUD completo de servicios (crear, editar, activar/ocultar, eliminar) y gestión de especialistas.
- **Ajustes y apariencia:** edición de datos, horario, logo, color de acento, PIN, avisos PWA (`sw.js`) y cambio entre **Modo claro** (por defecto) y **Modo oscuro**.

### 3. Registro de empresas y Panel Maestro
- **Portada e inicio de sesión (`/` e `/ingresar`):** pantalla de bienvenida comercial + login directo por **ID de empresa (`EMP-001`)**, enlace (`slug`) o WhatsApp + PIN.
- **Alta de nuevas empresas (`/registro`):** genera automáticamente un **ID de empresa** (`EMP-002`, `EMP-003`…), permite subir **logo** (optimizado a WebP 256×256 en el navegador), elegir **color de marca** con vista previa en vivo, precarga servicios iniciales según rubro y exige aceptación de Términos y Privacidad.
- **Panel Maestro (`/superadmin`):** vista privada del operador de la plataforma para ver todas las empresas registradas, métricas globales, últimas reservas por cliente, **pausar/reactivar** cuentas o eliminar cuentas de prueba.

### 4. Seguridad y marco legal (V2.1)
- **Sesiones firmadas en cookies `HttpOnly` (`HMAC-SHA256`):**
  - `reservas_owner_session` (30 días, aislada por `tenantId`).
  - `reservas_superadmin_session` (14 días).
- **Protección real en servidor:** todas las páginas privadas (`/[slug]/admin`, `/superadmin`) y todas las rutas API privadas validan la cookie en el servidor (cero fuga de datos o PINs en el HTML inicial).
- **Límite de intentos (*rate limit*):** protege los endpoints de login y PIN contra fuerza bruta (`429 Too Many Requests`).
- **Páginas legales y cookies:** `/terminos`, `/privacidad`, `/cookies` + aviso discreto de cookies esenciales + registro de `terms_accepted_at` en base de datos.

### 5. Soporte nativo PWA (iOS y Android)
- `manifest.webmanifest` (`display: standalone`, `orientation: portrait`), íconos `192×192`, `512×512` y `apple-touch-icon` (`180×180`).
- Service Worker (`/sw.js`) para notificaciones push y banner discreto de instalación para Safari en iOS (`IosInstallPrompt`).

---

## Stack tecnológico

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Estilos:** Tailwind CSS v4 (paleta minimalista `#FAFAFA` / `#FFFFFF` / `#09090B` + modo oscuro en zinc)
- **Base de datos:** SQLite local / **Turso (libSQL)** en la nube con **Drizzle ORM** y `@libsql/client`
- **Íconos:** `lucide-react`

---

## Esquema de base de datos (Multi-Tenant)

Todas las tablas operativas se aíslan mediante `tenant_id` (con eliminación en cascada e índices compuestos):

| Tabla | Propósito |
| --- | --- |
| `tenants` | Empresas registradas (`id`, `company_code`, `slug`, `name`, `category`, `phone`, `accent_color`, `logo_url`, `open_time`, `close_time`, `slot_duration_min`, `admin_pin`, `active`, `terms_accepted_at`). |
| `services` | Catálogo de servicios por empresa (`price`, `duration_min`, `active`). |
| `staff` | Especialistas/barberos por empresa (`name`, `active`). |
| `bookings` | Citas confirmadas, completadas, canceladas y bloqueos manuales (`date`, `start_time`, `end_time`, `status`). |
| `reviews` | Opiniones verificadas ligadas 1 a 1 con una cita real (`booking_id` único, `rating` 1–5, `comment`, `visible`). |
| `push_subscriptions` | Suscripciones Web Push por empresa (`endpoint`, `p256dh`, `auth`). |

---

## Mapa de rutas y APIs

### Páginas
- `/` — Bienvenida, inicio de sesión directo y directorio activo
- `/ingresar` — Inicio de sesión dedicado para dueños / admin
- `/registro` — Registro de nueva empresa con logo, color y vista previa
- `/[slug]` — Página pública de reservas del negocio
- `/[slug]/admin` — Panel privado del dueño (protegido por cookie `HttpOnly`)
- `/[slug]/opinar/[bookingId]` — Formulario de estrellas y comentario verificado
- `/superadmin` — Panel Maestro del operador (protegido por cookie `HttpOnly`)
- `/terminos`, `/privacidad`, `/cookies` — Documentación legal

### APIs
| Endpoint | Métodos | Acceso |
| --- | --- | --- |
| `/api/auth/login`, `/api/auth/owner-pin`, `/api/auth/superadmin`, `/api/auth/logout` | `POST` | Público (con rate limit) |
| `/api/tenants` | `POST` | Público (exige `acceptedTerms: true`) |
| `/api/[slug]/availability` | `GET` | Público |
| `/api/[slug]/bookings` | `POST` (reserva) / `GET` & `POST block` | Reserva pública · Lectura y bloqueo: **Dueño** |
| `/api/[slug]/bookings/[bookingId]` | `PATCH`, `DELETE` | **Dueño** |
| `/api/[slug]/bookings/[bookingId]/ics` | `GET` | Público |
| `/api/[slug]/services` y `/[serviceId]` | `POST`, `PATCH`, `DELETE` | **Dueño** |
| `/api/[slug]/staff` y `/[staffId]` | `POST`, `PATCH`, `DELETE` | **Dueño** |
| `/api/[slug]/settings` | `PATCH` | **Dueño** |
| `/api/[slug]/performance` | `GET` | **Dueño** |
| `/api/[slug]/reviews` | `POST` | Público (validado por `bookingId`) |
| `/api/[slug]/reviews/[reviewId]` | `PATCH` | **Dueño** |
| `/api/[slug]/push-subscriptions` | `POST` | **Dueño** |
| `/api/superadmin/tenants` y `/[tenantId]` | `GET`, `PATCH`, `DELETE` | **Super Admin** |

---

## Instalación local y despliegue (Vercel + Turso)

### Variables de entorno (`.env`)
```env
# Desarrollo local (SQLite en archivo)
DATABASE_URL="file:./data/booking.db"

# Producción (Turso)
# DATABASE_URL="libsql://tu-base-tuusuario.turso.io"
# DATABASE_AUTH_TOKEN="tu_token_de_turso"

SUPERADMIN_PIN="tu_pin_maestro"
SESSION_SECRET="cadena-secreta-larga-y-aleatoria"
```

### Comandos principales
```bash
npm install
npm run db:setup      # Crea/migra tablas (local o Turso) y carga negocio demo
npm run dev           # Servidor de desarrollo en http://localhost:3000
npm run typecheck     # Verificación estricta de TypeScript
npm run lint          # Verificación ESLint
npm run build         # Compilado de producción
```

### Despliegue en Vercel con subdominio
1. Conectar este repositorio en **Vercel**.
2. Configurar `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `SUPERADMIN_PIN` y `SESSION_SECRET` en *Environment Variables*.
3. Ejecutar `npm run db:setup` contra Turso para inicializar el esquema.
4. En *Settings → Domains*, agregar tu subdominio (ej. `citas.tudominio.com`) y crear el registro `CNAME` en tu proveedor DNS.

---

## Roadmap siguiente
- **V2.2 — Autenticación por correo + código OTP (6 dígitos):** registro y login sin contraseñas vía Resend para verificar emails reales y frenar spam.
- **V2.3 — WhatsApp Cloud API oficial + cuotas mensuales:** notificaciones automáticas de nueva cita y recordatorios gestionados por cuota desde `/superadmin`.

Ver también el informe técnico de pruebas en [docs/QA-REPORT.md](docs/QA-REPORT.md).
