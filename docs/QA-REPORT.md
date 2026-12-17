# Reporte de QA y Rendimiento — Reservas PWA (V2.1)

**Fecha de ejecución:** 2026-12-16  
**Versión auditada:** `main` (V2.1 — Seguridad `HttpOnly`, aislamiento multi-tenant, rendimiento, opiniones y legales)  
**Entorno de prueba:** Next.js 15 (`next dev`) conectado en vivo a base de datos remota **Turso (`aws-us-east-1`)**

---

## 1. Resumen Ejecutivo

| Categoría | Resultado | Detalle |
| --- | --- | --- |
| **TypeScript (`npm run typecheck`)** | PASS | 0 errores de tipos |
| **ESLint (`npm run lint`)** | PASS | 0 errores ni advertencias |
| **Suite automatizada E2E (27 pruebas)** | **27 / 27 PASS** | 100% funcional, seguridad, aislamiento y flujo real de reserva |
| **Latencia media (rutas calientes vs. Turso remoto)** | **225 ms** | Medido desde local hacia `aws-us-east-1` (en Vercel `iad1` será aún menor) |
| **Hallazgos detectados y corregidos** | 1 corregido | Sincronización de columna `terms_accepted_at` en SQLite local |

---

## 2. Hallazgo real detectado y corregido durante el QA

- **Hallazgo:** Durante la primera corrida del QA, el proceso `next dev` iniciado antes de guardar `.env` con las credenciales de Turso seguía conectado al archivo local `data/booking.db`, el cual aún no tenía la nueva columna `terms_accepted_at` (que solo se había migrado en Turso remoto), provocando HTTP `500` en consultas sobre `tenants`.
- **Corrección aplicada:**
  1. Se ejecutó `src/db/migrate.ts` también sobre `data/booking.db` para mantener local y Turso 100% sincronizados.
  2. Se reinició el servidor para recargar `.env` con Turso remoto.
  3. Se volvió a ejecutar la suite completa de 27 pruebas con resultado **27/27 PASS**.

---

## 3. Resultados detallados de la Suite QA (Turso en vivo)

### A. Rutas públicas y activos PWA
| Prueba | Estado | Latencia (caliente) | Resultado |
| --- | --- | --- | --- |
| `GET /` (Bienvenida + Login + Directorio) | PASS | 781 ms | HTTP 200 |
| `GET /barberia-el-clasico` (Reservas + Estrellas) | PASS | 571 ms | HTTP 200 |
| `GET /registro` (Onboarding + Logo/Color) | PASS | 252 ms | HTTP 200 |
| `GET /ingresar` (Login dedicado) | PASS | 140 ms | HTTP 200 |
| `GET /terminos` | PASS | 128 ms | HTTP 200 |
| `GET /privacidad` | PASS | 333 ms | HTTP 200 |
| `GET /cookies` | PASS | 255 ms | HTTP 200 |
| `GET /manifest.webmanifest` | PASS | 47 ms | HTTP 200 |
| `GET /sw.js` (Service Worker) | PASS | 8 ms | HTTP 200 |
| `GET /negocio-que-no-existe-qa` | PASS | 183 ms | HTTP 404 |

### B. Seguridad, Cookies `HttpOnly` y Aislamiento Multi-Tenant
| Prueba | Estado | Latencia | Resultado |
| --- | --- | --- | --- |
| `GET /api/[slug]/bookings` sin sesión | PASS | 127 ms | Bloqueado `401` |
| `GET /api/[slug]/performance` sin sesión | PASS | 114 ms | Bloqueado `401` |
| `PATCH /api/[slug]/settings` sin sesión | PASS | 126 ms | Bloqueado `401` |
| `POST /api/[slug]/bookings` (`type: block`) sin sesión | PASS | 108 ms | Bloqueado `401` |
| `GET /api/superadmin/tenants` sin sesión | PASS | 47 ms | Bloqueado `401` |
| `GET /[slug]/admin` HTML sin sesión | PASS | 357 ms | Renderiza PIN gate, **0 fuga de teléfonos/citas** |
| `GET /superadmin` HTML sin sesión | PASS | 136 ms | Renderiza gate maestro, **0 fuga de empresas/PINs** |
| `POST /api/tenants` sin aceptar términos | PASS | 43 ms | Rechazado `400` |
| `POST /api/auth/login` con PIN inválido | PASS | 116 ms | Rechazado `401` |
| `POST /api/auth/login` con credenciales válidas (`EMP-001`) | PASS | 110 ms | Emite cookie firmada `HttpOnly; SameSite=Lax` |
| Lectura autenticada de `bookings` y `performance` | PASS | 459 ms | HTTP `200` / `200` |
| Escalación de privilegios (cookie dueño → `/api/superadmin/tenants`) | PASS | 31 ms | Bloqueado `401` |

### C. Flujo de Reserva End-to-End e Integridad
| Prueba | Estado | Latencia | Resultado |
| --- | --- | --- | --- |
| Cálculo dinámico de horarios (`GET availability`) | PASS | 257 ms | 20 turnos libres devueltos |
| Reserva pública sin cuenta (`POST bookings`) | PASS | 512 ms | Cita creada (`201`) |
| **Prevención de doble reserva** (mismo día/hora/especialista) | PASS | 378 ms | Bloqueado en transacción (`409 Conflict`) |
| Exportación de calendario (`GET .../ics`) | PASS | 254 ms | `text/calendar` RFC 5545 válido |
| Limpieza autenticada (`DELETE .../bookings/[id]`) | PASS | 195 ms | Registro de prueba eliminado (`200`) |

---

## 4. Evaluación de Rendimiento y Recomendaciones para Producción

1. **Rendimiento general:** Muy saludable. Con un promedio de **225 ms** en modo desarrollo consultando Turso remoto desde fuera de la región AWS, en **Vercel producción** (con SSR compilado y región `iad1` Washington D.C. junto a `aws-us-east-1` de Turso) las respuestas de API y páginas se ubicarán típicamente entre **40 ms y 150 ms**.
2. **Checklist antes de incorporar clientes de pago:**
   - Configurar una variable `SESSION_SECRET` fuerte (32+ caracteres aleatorios) en Vercel.
   - Mantener la región de funciones de Vercel en `iad1` (`us-east-1`) para latencia mínima con Turso.
   - Avanzar a **V2.2 (Correo + código OTP)** para autenticar dueños con email verificado y evitar registros automatizados en `/registro`.
   - En **V2.3**, añadir cuotas mensuales por empresa antes de habilitar el envío automático con WhatsApp Cloud API.
