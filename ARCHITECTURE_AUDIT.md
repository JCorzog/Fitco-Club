# Orza (`Fitco-Club`) — Auditoría de Arquitectura y Esquema Supabase

> **Rama:** `feat/monetization`  
> **Alcance:** Auditoría de solo lectura del código actual (sin modificaciones a la aplicación).  
> **Stack:** Next.js `14.2.25` (App Router), React `18.3.1`, Tailwind CSS `3.4.14`, `@supabase/supabase-js` `^2.45.0`, `lucide-react` `^0.460.0`.

---

## 1. Resumen Arquitectónico

- **Renderizado y acceso a datos:** Todas las páginas son Client Components (`'use client'`) y consultan directamente a Supabase desde el navegador mediante `lib/supabase.js` usando `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Backend / API:** Actualmente **no existen** Route Handlers (`app/api/*`), Server Actions ni `middleware.js`. Toda la seguridad de escritura/lectura descansa en **Row Level Security (RLS)** y **triggers** de PostgreSQL en Supabase.
- **Storage:** Actualmente no se utiliza `supabase.storage`; las imágenes (`image_url`, `logo_url`) son URLs externas o fallbacks de Unsplash / Google Favicons.
- **Rutas actuales:**
  - `app/page.js` (`/`) — Directorio/explorador principal con buscador, cercanía GPS, filtro de zona, membresía + nivel y filtros avanzados.
  - `app/studio/[slug]/page.js` (`/studio/[slug]`) — Ficha del estudio, check-in Passport (<= 200m), Top 4, recompensas mensuales por check-in, reglas de membresías, reseñas y CTA de reclamar perfil.
  - `app/passport/page.js` (`/passport`) — Bitácora de visitas agrupada por estudio y por fecha.
  - `app/top4/page.js` (`/top4`) — Curación de Top 4 y generador Canvas 9:16 para Instagram Stories.
  - `app/perfil/page.js` (`/perfil`) — Auth (login/registro/reset), tarjeta de miembro, preferencias, cortesías de embajador, simulador `demo_user` y accesos a `/admin` y `/mi-estudio`.
  - `app/mi-estudio/page.js` (`/mi-estudio`) — Portal de dueños de estudios (`owner_id`): métricas del mes, recompensas por check-in y texto `style_vibe`.
  - `app/admin/page.js` (`/admin`) — Panel Maestro RBAC (`admin_1`, `admin_2`, `auditor`): métricas reales vs demo, moderación de reseñas, asignación de dueños (directa o doble firma), roles, códigos de embajador y bitácora.
  - `app/reset-password/page.js` (`/reset-password`) — Restablecimiento de contraseña vía `supabase.auth.updateUser`.

---

## 2. Esquema Actual de Supabase (Inferido del Código)

### 2.1 `studios`
Tabla principal del catálogo de estudios.

| Columna | Tipo inferido | Uso en el código |
| --- | --- | --- |
| `id` | `uuid` (PK) | Referenciado por `reviews`, `passport_entries`, `reward_redemptions`, `ambassador_vouchers`, `profiles.top4`. |
| `slug` | `text` (unique) | Routing dinámico `/studio/[slug]`. |
| `name` | `text` | Nombre del estudio. |
| `zone` | `text` | Colonia/zona en CDMX para filtro y tarjetas. |
| `lat` / `lng` | `double precision` (nullable) | Distancia en `/` ("Cerca de mí") y validación GPS <= 200m en `/studio/[slug]`. |
| `avg_rating` | `numeric` | Ordenamiento por defecto en `/` y badge de calificación (actualizado vía trigger de BD, nunca desde cliente). |
| `intensity_level` | `integer` (1–5) | Filtro de exigencia mínima y badge en tarjetas/ficha. |
| `price_from` | `numeric` / `integer` | Mostrado como `"Desde $X"` en `/` y `/studio/[slug]`. |
| `disciplines` | `text[]` | Chips de disciplinas, búsqueda y fallback de imagen. |
| `classes` | `text[]` | Lista de clases disponibles, búsqueda y fallback de imagen. |
| `amenities` | `text[]` | Chips de amenidades y filtro avanzado en `/`. |
| `pet_friendly` | `boolean` | Filtro avanzado en `/` y badge en `/studio/[slug]`. |
| `image_url` | `text` (nullable) | Imagen principal de portada. |
| `logo_url` | `text` (nullable) | Logo del estudio (fallback a favicon de `website_url` o iniciales). |
| `website_url` | `text` (nullable) | Link `"Visitar sitio oficial"` y favicon automático. |
| `style_vibe` | `text` (nullable) | Sección `"El Vibe"`, editable por el dueño en `/mi-estudio`. |
| `wellhub_tier` | `text` | Valores usados: `'No'`, `'Gold'`, `'Gold+'`, `'Platinum'`, `'Diamond'`. |
| `wellhub_rules` | `text` (nullable) | Reglas específicas de Wellhub en la ficha. |
| `totalpass_tier` | `text` | Valores usados: `'No'`, `'TP2'`, `'TP3'`, `'TP4'`. |
| `totalpass_rules` | `text` (nullable) | Reglas específicas de TotalPass en la ficha. |
| `fitpass_accepted` | `boolean` | Indica si acepta Fitpass. |
| `fitpass_tier` | `text` (nullable) | Valores usados: `'Classic'`, `'Pro'`. |
| `fitpass_rules` | `text` (nullable) | Reglas específicas de Fitpass en la ficha. |
| `booking_window` | `text` (nullable) | Regla de ventana de reserva. |
| `cancellation_policy` | `text` (nullable) | Política de cancelación. |
| `equipment_required` | `boolean` | Indica si requiere equipo especial. |
| `equipment_details` | `text` (nullable) | Detalle del equipo requerido. |
| `monthly_rewards` | `jsonb` | Arreglo `[{ checkins: number, reward: string }]`. Editable por el dueño en `/mi-estudio`. |
| `owner_id` | `uuid` (nullable, FK -> `profiles.id`) | Dueño asignado al estudio (gestionado desde `/admin`). |
| `is_demo` | `boolean` (nullable) | Excluye estudios ficticios del directorio público (`is_demo.is.null,is_demo.eq.false`) y del conteo real en `/passport`. |
| `plan_tier` | `text` (`'free' \| 'partner' \| 'featured'`) | Plan B2B del estudio (default `'free'`). Gestionado en `/admin` y mostrado en `/studio/[slug]` y `/mi-estudio`. |
| `plan_status` | `text` | Estado del plan (`'active'`, `'trialing'`, `'past_due'`, `'canceled'`, `'inactive'`). |
| `plan_expires_at` | `timestamptz` (nullable) | Fecha de expiración del plan B2B. |
| `featured_until` | `timestamptz` (nullable) | Vigencia de visibilidad destacada (`featured`). |
| `dropin_price` | `numeric(10,2)` (nullable) | Precio de clase suelta (drop-in). |
| `dropin_currency` | `text` (default `'MXN'`) | Moneda del precio de clase suelta. |
| `dropin_url` | `text` (nullable) | Enlace directo para reservar clase suelta. |
| `dropin_notes` | `text` (nullable) | Notas operativas de clase suelta (ej. incluye préstamo de tenis/guantes). |

### 2.2 `profiles`
Perfil extendido de `auth.users`.

| Columna | Tipo inferido | Uso en el código |
| --- | --- | --- |
| `id` | `uuid` (PK, FK -> `auth.users.id`) | Identificador del usuario autenticado. |
| `name` | `text` | Nombre o apodo (pre-llena autor de reseña y tarjeta Member Card). |
| `email` | `text` | Búsqueda de usuarios en `/admin`, asignación de `owner_id` y creación de vouchers. |
| `role` | `text` | Valores usados: `'user'`, `'studio_owner'`, `'ambassador'`, `'demo_user'`, `'demo_studio'`, `'auditor'`, `'admin_2'`, `'admin_1'` (y legado `'admin'`). |
| `membership` | `text` | Membresía principal elegida en `/perfil`: `'Wellhub'`, `'TotalPass'`, `'Fitpass'`, `'Directo / Varias'`. |
| `membership_tier` | `text` (nullable) | Nivel/plan específico de la membresía del usuario (ej. `'Gold+'`, `'Platinum'`, `'TP3'`, `'Pro'`). |
| `home_zone` | `text` | Zona principal en CDMX elegida en `/perfil`. |
| `top4` | `uuid[]` / `jsonb` | Arreglo con hasta 4 IDs de estudios favoritos sincronizado con `localStorage('fitco_top4')`. |
| `passport` | `uuid[]` / `jsonb` (legado) | Arreglo antiguo migrado silenciosamente a `passport_entries` y vaciado a `[]` en `/passport`. |
| `created_at` | `timestamptz` | Ordenamiento de usuarios recientes en `/admin`. |

### 2.3 `reviews`
Reseñas de la comunidad por estudio y coach.

| Columna | Tipo inferido | Uso en el código |
| --- | --- | --- |
| `id` | `uuid` (PK) | Identificador de la reseña. |
| `studio_id` | `uuid` (FK -> `studios.id`) | Relación con el estudio (`studios(name, slug)` en `/admin`). |
| `user_id` | `uuid` (FK -> `profiles.id`) | Autor autenticado que creó la reseña. |
| `rating` | `integer` (1–5) | Calificación general (sincronizada con `studio_rating` para compatibilidad con `studios.avg_rating`). |
| `studio_rating` | `integer` (1–5, nullable) | Calificación específica del estudio. |
| `coach_id` | `uuid` (nullable, FK -> `coaches.id`) | Referencia al coach reseñado (`coaches.primary_studio_id = studio_id`). |
| `coach_rating` | `integer` (1–5, nullable) | Calificación específica del coach. |
| `coach_name` | `text` (nullable) | Nombre del coach (compatibilidad histórica y opción de coach externo). |
| `vibe_tags` | `text[]` (nullable) | Etiquetas de ambiente/estilo de la clase. |
| `attended_date` | `date` (nullable) | Fecha en que asistió el miembro. |
| `author_name` | `text` | Nombre visible del autor. |
| `comment` | `text` | Comentario de la reseña (filtrado básico cliente contra groserías). |
| `created_at` | `timestamptz` | Orden descendente en `/studio/[slug]` y `/admin`. |

### 2.3.1 `coaches` (Ejecutada en Supabase)
Catálogo de coaches por estudio (usa `primary_studio_id` como FK a `studios.id`).

| Columna | Tipo | Uso en el código |
| --- | --- | --- |
| `id` | `uuid` (PK) | Identificador único del coach. |
| `primary_studio_id` | `uuid` (FK -> `studios.id`) | Estudio principal del coach (usado en RLS y consultas de `/studio/[slug]` y `/mi-estudio`). |
| `name` | `text` | Nombre del coach. |
| `instagram_handle` | `text` (nullable) | Handle de Instagram (con o sin `@`). |
| `vibes` | `text[]` (nullable) | Etiquetas de estilo/vibe del coach. |
| `avatar_url` | `text` (nullable) | Foto/avatar del coach. |
| `avg_rating` | `numeric` (nullable) | Calificación promedio del coach. |
| `disciplines` | `text[]` | Disciplinas que imparte. |
| `is_active` | `boolean` | Visibilidad pública (`true` visible en `/studio/[slug]`). |

### 2.3.2 `studio_promotions` y `promotion_claims` (Ejecutadas en Supabase)
- **`studio_promotions`**: `id`, `studio_id`, `type` (`'coupon' | 'promo' | 'first_class'`), `title`, `description`, `coupon_code`, `discount_label`, `terms`, `valid_from`, `valid_until`, `max_redemptions`, `is_active`, `created_at`.
- **`promotion_claims`**: `id`, `promotion_id`, `studio_id`, `user_id`, `claimed_at`, `redeemed_at`, `status` (`'claimed' | 'redeemed' | 'expired' | 'canceled'`), con `UNIQUE(promotion_id, user_id)`.

### 2.4 `passport_entries`
Bitácora de check-ins diarios por estudio.

| Columna | Tipo inferido | Uso en el código |
| --- | --- | --- |
| `id` | `uuid` (PK) | Permite eliminar un check-in individual en `/passport`. |
| `user_id` | `uuid` (FK -> `profiles.id`) | Usuario que realiza el check-in. |
| `studio_id` | `uuid` (FK -> `studios.id`) | Estudio visitado (join `studios(...)` en `/passport`). |
| `visited_date` | `date` / `text` (`YYYY-MM-DD`) | Fecha en zona horaria `America/Mexico_City`. |
| `is_demo` | `boolean` | Marca check-ins simulados (`true` para `demo_user`, `false` para reales). |

- **Constraint inferida:** `UNIQUE(user_id, studio_id, visited_date)` (evidenciado por `onConflict: 'user_id,studio_id,visited_date'` en `/passport` y manejo de error `23505` en `/studio/[slug]`).
- **Validación actual:** Distancia `<= 200 m` calculada en cliente con Haversine (`getDistanceInMeters`) en `app/studio/[slug]/page.js`.

### 2.5 `user_top4` (Hallazgo Importante)
> **Estado actual:** La tabla `user_top4` **NO se consulta ni se escribe en ningún archivo del repositorio actual**.

Actualmente, el Top 4 del usuario se almacena en:
1. `localStorage.getItem('fitco_top4')` (para soportar selección antes de iniciar sesión), y
2. La columna `profiles.top4` (array de hasta 4 `studio_id`), leída y actualizada en:
   - `app/studio/[slug]/page.js` (líneas 225, 235–240, 414–417)
   - `app/top4/page.js` (líneas 245, 250–260, 295)
   - `app/perfil/page.js` (líneas 99, 120–125)

Si existe una tabla `user_top4` creada en Supabase pero sin usar, o si se planea migrar a tabla relacional (`user_id`, `studio_id`, `position`), conviene definir si se depreca `user_top4` o se migra `profiles.top4` antes de añadir analítica B2B sobre estudios más guardados en Top 4.

### 2.6 `reward_redemptions`
Canjes de recompensas mensuales por acumulación de check-ins en un estudio.

| Columna | Tipo inferido | Uso en el código |
| --- | --- | --- |
| `id` | `uuid` (PK) | Conteo de canjes del mes en `/mi-estudio`. |
| `user_id` | `uuid` (FK -> `profiles.id`) | Usuario que canjea. |
| `studio_id` | `uuid` (FK -> `studios.id`) | Estudio donde aplica la recompensa. |
| `reward_month` | `text` (`YYYY-MM`) | Mes de vigencia en zona horaria CDMX. |
| `checkin_threshold` | `integer` | Umbral de check-ins cumplido (p. ej. `5`, `10`). |
| `reward_title` | `text` | Snapshot del texto de la recompensa al momento del canje. |

- **Constraint inferida:** `UNIQUE(user_id, studio_id, reward_month, checkin_threshold)` (manejo de `error.code === '23505'` en `app/studio/[slug]/page.js`).

### 2.7 Tablas Adicionales Detectadas en el Código
Además de las 6 tablas indicadas, el código usa otras 3 tablas operativas:

1. **`ambassador_vouchers`** (`app/perfil/page.js`, `app/admin/page.js`)
   - Columnas: `id`, `ambassador_id` (FK -> `profiles.id`), `studio_id` (nullable FK -> `studios.id`), `code` (`ORZA-EMB-XXXX`), `benefit_description`, `expires_at`, `is_redeemed`.
2. **`admin_approvals`** (`app/admin/page.js`)
   - Flujo de doble firma (50% + 50%) para acciones sensibles (`action_type: 'assign_studio_owner'`).
   - Columnas: `id`, `action_type`, `target_table`, `target_id`, `payload` (jsonb), `requested_by`, `approved_by`, `status` (`pending` | `approved` | `rejected`), `created_at`, `resolved_at`.
3. **`audit_logs`** (`app/admin/page.js`)
   - Bitácora inmutable de auditoría poblada por triggers de BD (solo `SELECT` desde cliente).
   - Columnas: `id`, `action` (`CHANGE_ROLE`, `ASSIGN_STUDIO_OWNER`, `DELETE_REVIEW`), `actor_role`, `old_data` (jsonb), `new_data` (jsonb), `created_at`.

---

## 3. Mapa Completo de Consultas Supabase por Archivo

| Archivo | Tabla / Auth | Operación | Detalle |
| --- | --- | --- | --- |
| `app/page.js` | `studios` | `SELECT *` | Filtra `is_demo IS NULL OR is_demo = false`, ordena por `avg_rating DESC` (L160–164). |
| `app/studio/[slug]/page.js` | `studios` | `SELECT *` | Por `slug` `.single()` (L207–211). |
| `app/studio/[slug]/page.js` | `profiles` | `SELECT top4, name, role` | Perfil del usuario en sesión (L224–228). |
| `app/studio/[slug]/page.js` | `profiles` | `UPDATE top4` | Agrega/quita estudio del Top 4 (L414–417). |
| `app/studio/[slug]/page.js` | `passport_entries` | `SELECT id, visited_date` | Check-ins del usuario en ese estudio (L173–177). |
| `app/studio/[slug]/page.js` | `passport_entries` | `INSERT` | Inserta `{ user_id, studio_id, visited_date, is_demo }` tras validar GPS <= 200m (L276–281). |
| `app/studio/[slug]/page.js` | `reward_redemptions` | `SELECT checkin_threshold` | Canjes del usuario en el estudio y mes actual (L194–199). |
| `app/studio/[slug]/page.js` | `reward_redemptions` | `INSERT` | Registra canje mensual (L369–375). |
| `app/studio/[slug]/page.js` | `reviews` | `SELECT *` | Todas las reseñas del estudio ordenadas por `created_at DESC` (L255–259). |
| `app/studio/[slug]/page.js` | `reviews` | `INSERT` | Inserta `{ studio_id, user_id, rating, author_name, coach_name, comment }` (L454–461). |
| `app/passport/page.js` | `studios` | `SELECT id (count)` | Total de estudios reales (L44–47). |
| `app/passport/page.js` | `profiles` | `SELECT passport, role` / `UPDATE passport` | Lee rol y migra `profiles.passport` legado a `passport_entries` (L70–92). |
| `app/passport/page.js` | `passport_entries` | `UPSERT` / `SELECT` / `DELETE` | Migración legado, historial con join a `studios` y borrado individual por `id` (L85–120, L177–180). |
| `app/top4/page.js` | `profiles` | `SELECT top4` / `UPDATE top4` | Sincroniza `localStorage` con `profiles.top4` (L244–260, L295). |
| `app/top4/page.js` | `studios` | `SELECT *` | `.in('id', saved)` para renderizar y exportar tarjeta (L272). |
| `app/perfil/page.js` | `auth` | `getSession`, `signUp`, `signInWithPassword`, `resetPasswordForEmail`, `signOut` | Flujo completo de autenticación (L89, L192, L232, L260, L296). |
| `app/perfil/page.js` | `profiles` | `SELECT *` / `UPDATE` | Lee perfil y guarda `name`, `membership`, `home_zone` (L98–102, L280–287). |
| `app/perfil/page.js` | `passport_entries` | `SELECT studio_id` / `INSERT` | Cuenta estudios únicos visitados y simula check-in `is_demo: true` para `demo_user` (L103–106, L314–318). |
| `app/perfil/page.js` | `studios` | `SELECT id (count)` / `SELECT id, name, zone` | Verifica si es dueño (`owner_id`) y lista estudios para `demo_user` (L107–110, L152–156). |
| `app/perfil/page.js` | `ambassador_vouchers` | `SELECT *, studios(name)` | Cortesías asignadas a `ambassador` o `admin_1` (L141–145). |
| `app/mi-estudio/page.js` | `studios` | `SELECT` / `UPDATE` | Carga estudios por `owner_id` y actualiza `monthly_rewards` y `style_vibe` (L117–121, L197–204). |
| `app/mi-estudio/page.js` | `passport_entries` | `SELECT user_id, visited_date` | Métricas mensuales del estudio (L64–67). |
| `app/mi-estudio/page.js` | `reward_redemptions` | `SELECT id, reward_month` | Canjes del mes actual del estudio (L68–72). |
| `app/admin/page.js` | `profiles` | `SELECT` / `UPDATE role` | Conteo, lista reciente, búsqueda `ilike`, lookup de dueños/embajadores, cambio de rol (L116–189, L247–322, L440–444). |
| `app/admin/page.js` | `passport_entries` | `SELECT id (count)` | Conteo filtrado por `is_demo` (`real` / `demo` / `all`) (L91–98). |
| `app/admin/page.js` | `reviews` | `SELECT *, studios(name, slug)` / `DELETE` | Moderación de reseñas (solo `admin_1` puede borrar) (L147–150, L229). |
| `app/admin/page.js` | `studios` | `SELECT` / `UPDATE owner_id` | Listado y asignación/desvinculación de dueños (L151–154, L361–397). |
| `app/admin/page.js` | `admin_approvals` | `SELECT` / `INSERT` / `UPDATE` | Doble firma 50% + 50% (L155–159, L331–344, L411–418). |
| `app/admin/page.js` | `ambassador_vouchers` | `SELECT` / `INSERT` | Emisión y seguimiento de cortesías (L160–164, L456–466). |
| `app/admin/page.js` | `audit_logs` | `SELECT *` | Lectura de bitácora inmutable (L165–169, L216–220). |
| `app/reset-password/page.js` | `auth` | `updateUser({ password })` | Cambio de contraseña desde enlace de recuperación (L30). |

---

## 4. Hallazgos Técnicos y Riesgos Actuales a Resolver

1. **Validación geográfica de check-ins solo en cliente:** `app/studio/[slug]/page.js` calcula los `<= 200m` en el navegador y hace `INSERT` directo a `passport_entries`. Además, si `studio.lat` o `studio.lng` es `null`, permite el check-in sin geolocalización. Recomendación: mover el check-in real a una función RPC de Postgres (`perform_checkin(p_studio_id, p_lat, p_lng)`) que valide `<= 200m`, zona horaria CDMX y unicidad en servidor.
2. **Métricas de `/mi-estudio` no excluyen `is_demo`:** En `app/mi-estudio/page.js` (L64–67) se consulta `passport_entries` sin filtrar `.or('is_demo.is.null,is_demo.eq.false')`, lo que podría inflar métricas de dueños reales con check-ins simulados.
3. **Filtro de planes Wellhub/TotalPass/Fitpass usa coincidencia exacta y no jerárquica:** En `app/page.js` (L270–285), si un usuario selecciona `Wellhub -> Platinum`, solo ve estudios con `wellhub_tier === 'Platinum'`, ocultando estudios `Gold` y `Gold+` a los que también tiene acceso. Tampoco se conecta con la membresía guardada en `profiles`.
4. **Nivel de membresía del usuario incompleto en `/perfil`:** `profiles.membership` solo guarda la app (`Wellhub`, `TotalPass`, `Fitpass`, `Directo / Varias`) pero no el tier específico (p. ej. `Gold+`, `TP3`, `Pro`).
5. **Coaches sin normalizar:** `reviews.coach_name` es texto libre sin catálogo ni filtro; esto fragmenta reseñas del mismo coach por variaciones de ortografía (ej. `"Sofi"`, `"Sofía G."`).
6. **Conteo de estudios hardcodeado en `/perfil`:** `app/perfil/page.js` (L716) muestra `/ 208` fijo en lugar de consultar el total dinámico de estudios reales como ya hace `app/passport/page.js`.
7. **Acceso `demo_studio` en `/mi-estudio`:** `app/perfil/page.js` muestra el acceso a `/mi-estudio` si `role === 'demo_studio'`, pero `app/mi-estudio/page.js` bloquea la vista si no existe un estudio con `owner_id = user.id`.

---

## 5. Impacto para Monetización y Nuevas Funcionalidades

Resumen de qué **tablas** y **archivos** deben modificarse o crearse para implementar las 5 iniciativas solicitadas:

| Iniciativa | Tablas a modificar / crear en Supabase | Pantallas principales (`studio/[slug]`, `perfil`, `admin`) | Pantallas complementarias |
| --- | --- | --- | --- |
| **1. Planes B2B (`free`, `partner`, `featured`)** | **`studios`**: agregar `plan_tier` (`'free' \| 'partner' \| 'featured'`, default `'free'`), `plan_status` (`'active' \| 'past_due' \| 'canceled'`), `plan_expires_at`, `featured_until`, `stripe_customer_id` / `stripe_subscription_id` (opcional si se integra billing).<br>**`audit_logs`**: registrar acción `CHANGE_STUDIO_PLAN`. | - **`app/studio/[slug]/page.js`**: badge de estudio verificado/aliado (`partner`/`featured`), ocultar bloque `"Reclamar perfil"` cuando ya tiene `owner_id` o plan pagado, habilitar bloques premium (galería, promociones/cupones, link destacado).<br>- **`app/perfil/page.js`**: mostrar estado del plan del estudio en la tarjeta de acceso a `/mi-estudio`.<br>- **`app/admin/page.js`**: en pestaña `Estudios`, selector para asignar/cambiar `plan_tier` (`free`/`partner`/`featured`), fecha de vigencia y soporte de doble firma (`admin_approvals`) para `admin_2`. | - **`app/page.js`**: ordenar/priorizar `featured` arriba o con badge `"Destacado"` sin romper relevancia.<br>- **`app/mi-estudio/page.js`**: gating de funciones según plan (`free` vs `partner` vs `featured`) y edición de datos operativos + fotos. |
| **2. Precio y link de clase suelta (Drop-in)** | **`studios`**: agregar `dropin_price` (numeric/int, o estandarizar relación con `price_from`), `dropin_currency` (default `'MXN'`), `dropin_url` (text), `dropin_notes` (text, ej. incluye renta de zapatos/guantes). | - **`app/studio/[slug]/page.js`**: tarjeta/CTA dedicado `"Clase suelta desde $X MXN"` con botón `"Reservar clase suelta"` hacia `dropin_url` (con fallback a `website_url` y `price_from`).<br>- **`app/admin/page.js`**: permitir revisión/edición rápida o validación de datos drop-in en pestaña `Estudios`. | - **`app/page.js`**: mostrar precio drop-in claro en la tarjeta y filtro opcional de precio máximo.<br>- **`app/mi-estudio/page.js`**: campos para que el dueño edite `dropin_price`, `dropin_url` y `dropin_notes`. |
| **3. Filtro de planes Wellhub / TotalPass / Fitpass** | **`profiles`**: agregar `membership_tier` (text nullable, ej. `'Gold+'`, `'TP3'`, `'Pro'`).<br>**`studios`**: mantener `wellhub_tier`, `totalpass_tier`, `fitpass_accepted`, `fitpass_tier` (recomendable normalizar con `CHECK` constraints o tabla de catálogo de tiers y orden numérico para comparación jerárquica `<=`). | - **`app/perfil/page.js`**: debajo de `"Membresía principal"`, agregar selector de **plan/nivel específico** (`Gold`, `Gold+`, `Platinum`, `Diamond` / `TP2`, `TP3`, `TP4` / `Classic`, `Pro`) y guardarlo en `profiles.membership_tier`.<br>- **`app/studio/[slug]/page.js`**: resaltar visualmente si el estudio **entra en el plan guardado del usuario** (ej. `"Incluido en tu Wellhub Platinum"`).<br>- **`app/admin/page.js`**: permitir actualizar/verificar tiers de membresía por estudio. | - **`app/page.js`**: pre-cargar o activar chip `"Mi plan"` usando `profiles.membership` + `membership_tier`, y cambiar el filtro de igualdad exacta (`===`) a **lógica inclusiva jerárquica** (ej. `Platinum` incluye `Gold`, `Gold+` y `Platinum`).<br>- **`app/mi-estudio/page.js`**: permitir al dueño actualizar tiers y reglas operativas de membresías. |
| **4. Reseñas por coach** | **Nueva tabla `coaches`** (`id`, `studio_id`, `name`, `slug`, `disciplines`, `photo_url`, `is_active`, `created_at`).<br>**`reviews`**: agregar `coach_id` (nullable FK -> `coaches.id`) manteniendo `coach_name` como fallback/compatibilidad histórica. | - **`app/studio/[slug]/page.js`**: mostrar selector/pills de coaches del estudio para filtrar reseñas por coach, promedio/conteo por coach y en el formulario de nueva reseña ofrecer dropdown de coaches registrados + opción `"Otro coach"`.<br>- **`app/perfil/page.js`**: opcionalmente mostrar historial de reseñas propias del usuario (incluyendo coach).<br>- **`app/admin/page.js`**: en pestaña `Reseñas`, mostrar/filtrar por coach y permitir moderación exclusiva de `admin_1` (respetando que `owner_id` nunca modera reseñas). | - **`app/mi-estudio/page.js`**: permitir al dueño administrar el roster de `coaches` de su estudio (alta/edición/desactivación), **sin** permiso de editar o borrar `reviews`. |
| **5. Promociones y cupones** | **Nueva tabla `studio_promotions`** (`id`, `studio_id`, `type`: `'coupon' \| 'promo' \| 'first_class'`, `title`, `description`, `coupon_code`, `discount_label`, `terms`, `valid_from`, `valid_until`, `max_redemptions`, `is_active`, `created_at`).<br>**Nueva tabla `promotion_claims`** (`id`, `promotion_id`, `studio_id`, `user_id`, `claimed_at`, `redeemed_at`, `status`) para trazabilidad y límites de uso (manteniendo `monthly_rewards` + `reward_redemptions` para lealtad por check-ins, o unificándolas a futuro). | - **`app/studio/[slug]/page.js`**: sección `"Promociones y cupones activos"` con botón para revelar/copiar cupón o reclamar oferta (requiriendo sesión para cupones trackeables), separada visualmente de `"Recompensas del mes"` por check-in.<br>- **`app/perfil/page.js`**: sección `"Mis cupones y promociones"` (junto o unificada visualmente con `ambassador_vouchers` cuando aplique) para consultar códigos guardados y vigentes.<br>- **`app/admin/page.js`**: supervisión global de promociones activas, métricas de canjes y capacidad de pausar promociones abusivas. | - **`app/page.js`**: badge `"Promo activa"` en tarjeta del estudio y filtro `"Con promociones"`.<br>- **`app/mi-estudio/page.js`**: CRUD de promociones y cupones del estudio (sujeto a `plan_tier`, ej. `partner`/`featured`). |
