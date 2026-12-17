# AGENTS.md — Guía para Agentes y Desarrolladores

Este archivo define las reglas obligatorias para cualquier agente de IA o desarrollador que trabaje en este repositorio.

---

## 1. Propósito del Proyecto y Regla de Oro

**CNC Sales Compass** es una aplicación **personal (usuario único), mobile-first**, enfocada exclusivamente en **prospección, marketing pre-venta y metas semanales/mensuales/anuales** hasta lograr el contacto con el **tomador de decisiones**.

### Regla de Oro: NO construir un CRM
- **PROHIBIDO** agregar tablas de clientes, teléfonos, correos, direcciones, historiales de cotizaciones o pipelines de ventas post-contacto. Todo eso ya vive en el CRM externo del usuario.
- Toda captura en esta app debe ser **agregada y mínima** (conteos diarios por canal y resultados en 4 toques para medir **velocidad** y **monto**).

---

## 2. Jerarquía Visual Obligatoria del Dashboard

Al implementar la vista principal (`Hoy`), respeta estrictamente el diseño solicitado:
1. **Recordatorio inteligente superior:** 1 frase clara sobre qué falta esta semana para alcanzar la meta.
2. **Tarjeta Pequeña:** Meta **Anual** y su avance.
3. **Tarjeta Mediana:** Meta **Mensual** y su avance.
4. **Tarjeta Grande (Protagonista):** Meta **Semanal** y su avance por actividad/canal.
- **NO** saturar el dashboard con tablas diarias; la unidad operativa de visualización es **Semanal**, y la captura rápida es sobre el día anterior/actual.

---

## 3. Reglas Técnicas y de Datos

- **Backend:** PocketBase (SQLite embebido). No introducir PostgreSQL, Redis ni microservicios innecesarios.
- **Seguridad:** Todas las colecciones de negocio deben exigir autenticación (`@request.auth.id != "" && owner = @request.auth.id`).
- **Backups:** Mantener documentada e intacta la configuración de respaldo semanal automático en `.zip` dentro de PocketBase.
- **Cálculos seguros:** Toda división en tasas de retorno o promedios (`visits_dm_count / visits_count`, `amount / count`, etc.) debe manejar denominador `0` devolviendo `0` o `null` (mostrando `—` en UI, nunca `NaN` o `Infinity`).
- **Mobile-First:** Diseñar y probar primero en viewport `375x812`. Botones de captura rápida (`+1`, `+5`) deben tener área táctil cómoda (`>= 44px`).

---

## 4. Idioma y Estilo de Código

- **UI y textos visibles:** Español claro, directo y orientado a acción comercial industrial/CNC (sin anglicismos innecesarios ni jerga técnica).
- **Código (variables, tipos, archivos):** Inglés consistente con las convenciones del stack (`daily_activity_logs`, `channel_outcomes`, etc.).
- Mantener funciones de cálculo de embudo y KPIs en módulos puros y testeables separados de los componentes UI.

---

## 5. Flujo de Trabajo Esperado para Cambios

1. Leer [PRD.md](./PRD.md) y [MVP_SCOPE.md](./MVP_SCOPE.md) antes de agregar cualquier feature.
2. Si una nueva idea cae en "Fuera de alcance" del MVP, no implementarla sin confirmación explícita del usuario.
3. Al agregar cambios de esquema en PocketBase, actualizar también [ARCHITECTURE.md](./ARCHITECTURE.md) y las migraciones/instrucciones de setup.
