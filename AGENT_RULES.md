# Orza (`Fitco-Club`) — Reglas de Negocio y Lineamientos para Agentes

Este documento define las **reglas inviolables de negocio, seguridad y arquitectura** que cualquier agente o desarrollador debe respetar al modificar el repositorio o el esquema de Supabase.

---

## 1. Reglas de Negocio Críticas (Inviolables)

### 1.1 Integridad e Independencia de las Reseñas (`reviews`)
- **Los dueños de estudios (`studios.owner_id`) pueden editar únicamente información propia de su estudio**: datos operativos (horarios, ventana de reserva, política de cancelación, equipo, amenidades, reglas de membresías, precio/link de clase suelta, `style_vibe`, roster de coaches), fotos/logo y promociones/cupones/recompensas mensuales.
- **Los dueños de estudios NUNCA pueden editar, ocultar, censurar ni eliminar reseñas (`reviews`)**, ni de su estudio ni de terceros.
- Esta restricción debe cumplirse en **dos capas obligatorias**:
  1. **UI / Frontend:** Nunca exponer botones, acciones o formularios de edición/borrado de reseñas en `/mi-estudio` ni para `owner_id` / `studio_owner` en `/studio/[slug]`.
  2. **Base de datos (Supabase RLS):** Las políticas RLS sobre `reviews` deben negar explícitamente `UPDATE` y `DELETE` a dueños de estudios (`owner_id`). Solo `admin_1` (administrador principal) puede eliminar reseñas por moderación de abuso/lenguaje ofensivo, y toda eliminación debe quedar registrada en `audit_logs` (`DELETE_REVIEW`).
- Si en el futuro se habilita una respuesta pública del dueño a una reseña, deberá modelarse como un campo/tabla separada de respuesta oficial, sin alterar nunca el `rating`, `comment`, `coach_name` ni la visibilidad de la reseña original.

### 1.2 Validación y Límites de Check-ins (`passport_entries`)
- **Validación geográfica obligatoria (`<= 200 m`):** Todo check-in real en `passport_entries` debe validar que el usuario se encuentra a una distancia menor o igual a **200 metros** de las coordenadas (`lat`, `lng`) del estudio.
  - Al evolucionar la arquitectura, esta validación debe reforzarse en servidor (función RPC de PostgreSQL o API Route autenticada) para no depender únicamente de la validación en cliente.
- **Máximo 1 check-in por día por estudio:** Un mismo usuario solo puede registrar **1 visita diaria por estudio**, evaluada siempre en zona horaria de Ciudad de México (`America/Mexico_City`, formato `YYYY-MM-DD`).
  - Debe mantenerse la restricción única en base de datos `UNIQUE(user_id, studio_id, visited_date)` (error `23505`).
- **Aislamiento de datos Demo (`is_demo`):**
  - Los check-ins de cuentas `demo_user` siempre deben marcarse con `is_demo = true`.
  - Los cálculos de métricas de negocio, recompensas reales y paneles de estudios (`/mi-estudio`) deben filtrar `is_demo = false` (o `is_demo IS NULL`) por defecto, salvo vistas explícitas de auditoría en `/admin`.

---

## 2. Reglas de Roles, Permisos y Gobernanza (RBAC)

- **Roles vigentes en `profiles.role`:**
  - `user`: miembro estándar (explorar, check-in, Top 4, escribir reseñas, canjear recompensas/cupones).
  - `studio_owner` (y/o usuario asignado en `studios.owner_id`): administra únicamente sus estudios en `/mi-estudio`. Sin permisos de moderación sobre `reviews`.
  - `ambassador`: usuario con acceso a cortesías en `ambassador_vouchers`.
  - `demo_user` / `demo_studio`: cuentas de demostración comercial cuyos datos no deben contaminar métricas reales.
  - `auditor`: acceso estrictamente **solo lectura** en `/admin` (incluyendo filtro Reales vs Fake/Demo y bitácora `audit_logs`).
  - `admin_2`: puede proponer cambios sensibles mediante el flujo de **doble firma (50% + 50%)** en `admin_approvals`, pero no puede cambiar roles directamente ni borrar reseñas.
  - `admin_1` (y legado `admin`): administración total, asignación directa o aprobación de doble firma, cambio de roles y moderación de reseñas.
- **Trazabilidad obligatoria:** Toda acción administrativa crítica (cambio de rol, asignación/desvinculación de `owner_id`, cambio de plan B2B de un estudio, eliminación de reseña) debe quedar auditada en `audit_logs` vía triggers o lógica server-side inmutable.

---

## 3. Reglas de Monetización y Producto

- **Planes B2B (`free`, `partner`, `featured`):**
  - El plan pagado (`partner` / `featured`) otorga visibilidad destacada, herramientas de conversión (drop-in, promociones/cupones, galería, métricas avanzadas), **jamás** altera `avg_rating` ni compra inmunidad frente a reseñas negativas.
  - Cualquier distinción visual de estudios `featured` en el directorio debe ser transparente para el usuario (ej. etiqueta `"Destacado"` / `"Aliado"`).
- **Transparencia de precios y membresías:**
  - Los filtros de planes (`Wellhub`, `TotalPass`, `Fitpass`) deben reflejar fielmente la jerarquía de planes (un plan superior incluye acceso a niveles inferiores de la misma membresía) sin ocultar información de reglas o restricciones del estudio.

---

## 4. Reglas Técnicas y de Flujo de Trabajo

1. **Git:** No trabajar directamente sobre `main`. Todos los cambios de monetización y nuevas funcionalidades deben desarrollarse en `feat/monetization` (o sub-ramas derivadas) con commits atómicos y revisables.
2. **Seguridad en Supabase:**
   - Nunca exponer `SUPABASE_SERVICE_ROLE_KEY` en archivos cliente (`app/**/page.js`, `lib/supabase.js`).
   - Toda tabla o columna nueva (ej. `coaches`, `studio_promotions`, `promotion_claims`, `studios.plan_tier`) debe entregarse acompañada de su migración SQL y políticas RLS explícitas.
3. **Consistencia UI / Branding:** Mantener la estética editorial móvil (`max-w-md`, paleta `cream #FAF8F5`, `navy #102132`, `sky #9EC1DF`, `coral #E66C5A`, tipografías `Cormorant Garamond` + `Plus Jakarta Sans`).
4. **Compatibilidad hacia atrás:** No eliminar columnas activas o legadas (`profiles.top4`, `reviews.coach_name`, `studios.price_from`, `studios.monthly_rewards`) sin un plan explícito de migración de datos.
