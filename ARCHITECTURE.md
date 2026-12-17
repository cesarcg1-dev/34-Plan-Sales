# ARCHITECTURE — Arquitectura Técnica y Modelo de Datos

## 1. Visión General

La aplicación sigue una arquitectura simple de **2 piezas ligeras** (o **1 solo servidor** sirviendo el build estático desde PocketBase):

```text
[Celular (PWA Mobile-First)]
        │  HTTPS / Red local / Tailscale
        ▼
[PocketBase (Binario único)]
  ├── Static Frontend (`pb_public/`)  <-- React + Vite + Tailwind (build PWA)
  ├── REST / Realtime API
  ├── Auth (Usuario único)
  ├── SQLite DB (`pb_data/data.db`)   <-- Persistencia local
  └── Cron Backups (`pb_data/backups/*.zip`) <-- Respaldo semanal automático
```

> **Ventaja clave:** Al compilar el frontend dentro de `pb_public/`, **solo ejecutas un proceso (`pocketbase serve`)** y toda tu app + base de datos + respaldos quedan en una sola carpeta portable.

---

## 2. Stack Tecnológico Recomendado

- **Backend & Base de Datos:** PocketBase v0.23+ (SQLite embebido en modo WAL, auth nativo, cron de backups nativo).
- **Frontend:** React + TypeScript + Vite + Tailwind CSS + `vite-plugin-pwa` (instalable en celular).
- **Cliente SDK:** `pocketbase` (SDK oficial JS/TS).
- **Iconografía:** `lucide-react` (ligera y limpia para móvil).

---

## 3. Modelo de Datos (Colecciones PocketBase)

Todas las colecciones de negocio tendrán **reglas de API restringidas al usuario autenticado** (`@request.auth.id != "" && owner = @request.auth.id`).

### 3.1 `users` (Auth Collection nativa)
- Uso exclusivo para el usuario único (`owner`) con seguridad por contraseña y sesión persistente.

### 3.2 `annual_plans` (Planificación anual y supuestos)
| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `owner` | relation (`users`) | Dueño del registro |
| `year` | number | Año del plan (ej. `2026`, `2027`) |
| `target_revenue` | number | Meta anual de ingresos |
| `target_clients` | number | Meta de clientes/pólizas al cierre del año (ej. `200`) |
| `avg_repair_ticket` | number | Ticket promedio reparación (ej. `2500`, mín `1200`) |
| `avg_policy_value` | number | Valor anual póliza por máquina CNC (ej. `10000`) |
| `recurring_mix_pct` | number | % objetivo de ingresos desde pólizas recurrentes (0–100) |
| `est_visit_to_dm_pct` | number | Tasa estimada: Visita → Tomador de Decisión (%) |
| `est_dm_to_close_pct` | number | Tasa estimada: Contacto en CRM → Cierre (%) |
| `weekly_target_visits` | number | Meta semanal calculada o ajustada de visitas |
| `weekly_target_messages` | number | Meta semanal de mensajes |
| `weekly_target_videos` | number | Meta semanal de videos/publicaciones |
| `weekly_target_dms` | number | Meta semanal de tomadores de decisión contactados |

### 3.3 `monthly_targets` (Metas mensuales escalonadas)
Permite empezar realista en los primeros meses e ir escalando hacia \$1,000,000/mes.
| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `owner` | relation (`users`) | Dueño |
| `plan` | relation (`annual_plans`) | Plan anual padre |
| `year_month` | text | Formato `YYYY-MM` (único por usuario) |
| `target_revenue` | number | Meta de ingresos de ese mes |
| `target_dms` | number | Meta de tomadores de decisión contactados ese mes |
| `target_policies` | number | Meta de pólizas nuevas/renovadas |
| `target_repairs` | number | Meta de reparaciones únicas |

### 3.4 `daily_activity_logs` (Check-in matutino de datos mínimos)
Un registro por fecha (`YYYY-MM-DD`). Permite usar botones `+1 / +5` sin duplicar filas.
| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `owner` | relation (`users`) | Dueño |
| `log_date` | text | Fecha `YYYY-MM-DD` (única por usuario) |
| `visits_count` | number | Plantas/talleres visitados |
| `visits_dm_count` | number | Tomadores de decisión contactados por visita |
| `messages_sent` | number | Mensajes/llamadas enviadas |
| `messages_replies` | number | Respuestas obtenidas |
| `promos_leads` | number | Consultas llegadas por promoción activa |
| `promo_tag` | text | Nombre corto de la promo activa ese día |
| `videos_published` | number | Videos/piezas publicadas |
| `videos_replies` | number | DMs/comentarios con intención desde videos |
| `web_leads` | number | Consultas recibidas vía Web / Google |
| `total_dm_passed_crm` | number | Total de tomadores de decisión enviados al CRM |

### 3.5 `channel_outcomes` (Registro en 4 toques de resultados/cierres)
Solo registra el resumen mínimo para medir **velocidad** y **monto** por canal, **sin datos personales de clientes**.
| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `owner` | relation (`users`) | Dueño |
| `outcome_date` | text | Fecha `YYYY-MM-DD` |
| `channel` | select | `visitas` \| `mensajes` \| `promociones` \| `redes_videos` \| `web_google` \| `referido` |
| `service_type` | select | `poliza_cnc` \| `reparacion_unica` |
| `amount` | number | Monto del resultado (\$) |
| `machines_count` | number | Opcional (útil en pólizas CNC, default `1`) |
| `speed_bucket` | select | `0_1d` \| `2_7d` \| `8_30d` \| `30plus_d` |
| `estimated_days` | number | Valor numérico mapeado (`1`, `4`, `18`, `45`) para promediar velocidad |
| `promo_tag` | text | Opcional si provino de una promoción |

### 3.6 `app_settings` (Preferencias operativas)
| Campo | Tipo | Descripción |
| :--- | :--- | :--- |
| `owner` | relation (`users`) | Dueño |
| `currency_symbol` | text | Default `$` |
| `active_promo_name` | text | Promoción vigente mostrada por defecto en el check-in |
| `last_manual_backup_at` | date | Última descarga manual registrada |

---

## 4. Estrategia de Persistencia y Respaldo Semanal Automático

PocketBase incluye soporte nativo para respaldos en `.zip` desde su panel de administración (`_/` → *Settings → Backups*):
- **Programación (Cron):** `0 3 * * 0` (todos los domingos a las 03:00 AM).
- **Retención:** Mantener los últimos `12` respaldos (3 meses de historial semanal).
- **Ubicación:** `pb_data/backups/` (respaldando tanto `data.db` como la configuración).
- **Recomendación adicional:** Sincronizar la carpeta `pb_data/backups/` hacia una carpeta respaldada (ej. Google Drive / OneDrive local o disco externo) para proteger contra falla física del equipo.

---

## 5. Opciones de Acceso desde el Celular

1. **Opción A — Localhost / PC en casa + Tailscale (Costo \$0):**
   - PocketBase corre en tu PC/laptop o mini-PC en casa/taller.
   - Instalas **Tailscale** en la PC y en tu celular: abres la PWA desde cualquier parte (incluso en visitas de campo) por URL privada cifrada sin exponer puertos al internet público.
2. **Opción B — VPS ligero (~\$5 USD/mes):**
   - PocketBase corre 24/7 con HTTPS automático (`pocketbase serve --http="0.0.0.0:80"` o con Caddy/Nginx) accesible desde cualquier red móvil sin depender de tener tu PC encendida.
