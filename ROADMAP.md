# ROADMAP — Plan de Ejecución del Proyecto

## Fase 0: Definición y Setup Inicial (Completada)
- [x] Descubrimiento de modelo de negocio (Pólizas CNC + Reparaciones únicas, frontera con CRM).
- [x] Documentación base (`PRD.md`, `MVP_SCOPE.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `AGENTS.md`).
- [x] Confirmar supuestos abiertos (moneda MXN, metas mensuales escalonadas, PocketBase local + `pb_public/` listo para Tailscale/VPS).
- [x] Inicializar repositorio, PocketBase local y proyecto frontend Vite + React + Tailwind + PWA.

---

## Fase 1: MVP Core — "Brújula Matutina de 5 Minutos" (Completada)
**Objetivo:** Poder abrir la app en el celular cada mañana, registrar ayer en 60 segundos y ver la meta semanal/mensual/anual.

- **1.1 Backend PocketBase:**
  - [x] Crear colecciones (`annual_plans`, `monthly_targets`, `daily_activity_logs`, `channel_outcomes`, `app_settings`) y reglas de seguridad de usuario único.
  - [x] Configurar respaldo automático semanal (`0 3 * * 0`, retención 12 backups).
  - [x] Opción de carga de datos de ejemplo desde Config para probar fórmulas.
- **1.2 Auth & Shell Mobile-First (PWA):**
  - [x] Login persistente + Bottom Navigation de 4 pestañas (*Hoy, Retorno, Plan, Config*).
  - [x] Manifiesto PWA e íconos para instalar en celular.
- **1.3 Dashboard ("Hoy"):**
  - [x] Recordatorio inteligente de déficit semanal.
  - [x] Tarjeta Pequeña (Anual) + Tarjeta Mediana (Mensual) + Tarjeta Grande (Semanal por canal).
- **1.4 Captura Mínima:**
  - [x] Modal de **Check-in exprés** (`-1 / +1 / +5`) para actividad del día anterior/actual.
  - [x] Modal de **Registrar resultado en 4 toques** (Canal, Tipo, Monto, Velocidad).

---

## Fase 2: Motor de Retorno, Áreas y Planificador (Completada)
**Objetivo:** Responder con datos reales qué canal da ventas más rápidas vs. de mayor monto y ajustar metas.

- **2.1 Pestaña "Retorno":**
  - [x] Selector de mes y cálculo seguro de Tasas de Retorno mensuales.
  - [x] Rankings automáticos: ⚡ *Canal más rápido* y 💰 *Canal de mayor monto*.
  - [x] Semáforo por área (Visitas, Mensajes, Promociones, Redes/Videos, Web/Google).
- **2.2 Pestaña "Plan":**
  - [x] Calculadora de ingeniería inversa (Meta → Pólizas vs. Reparaciones → Contactos necesarios → Acciones semanales).
  - [x] Editor de metas mensuales escalonadas.
- **2.3 Pestaña "Config" & QA:**
  - [x] Gestión de promoción activa.
  - [x] Descarga manual de backup `.zip` y verificación de backup automático semanal.
  - [ ] Pruebas en pantalla móvil real y datos reales de 1 semana.

---

## Fase 3: Post-MVP (Solo si el uso diario demuestra valor)
- **3.1** Comparativa histórica mes contra mes (tendencia de conversión).
- **3.2** Modo offline básico para registrar visitas en parques industriales sin señal y sincronizar después.
- **3.3** Etiquetas de campañas/zonas industriales específicas para visitas en campo.
- **3.4** Conexión opcional vía Webhook/CSV con el CRM para traer cierres automáticamente sin captura manual de resultados.
