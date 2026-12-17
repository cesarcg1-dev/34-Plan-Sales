# MVP_SCOPE — Alcance Estricto de la Versión 1.0

Este documento evita que el MVP crezca de más o termine duplicando el CRM que ya usas. Si una funcionalidad no ayuda a **planear metas**, **recordar el ritmo semanal** o **medir retorno por canal en < 5 min**, queda fuera de la v1.0.

---

## 1. Qué SÍ entra en el MVP v1.0

### Módulos incluidos
1. **Login único seguro:** Pantalla simple de usuario/contraseña.
2. **Dashboard de 5 minutos (Vista principal):**
   - Recordatorio inteligente del ritmo semanal.
   - Tarjeta Pequeña: **Meta Anual** + avance.
   - Tarjeta Mediana: **Meta Mensual** + avance (Pólizas vs. Reparaciones + Contactos).
   - Tarjeta Grande: **Meta Semanal** + barras por actividad/canal.
   - Botones de acción rápida: *"Registrar ayer"* y *"Registrar resultado"*.
3. **Check-in Rápido (Captura diaria mínima):**
   - Contadores táctiles (`+1 / +5`) por canal: Visitas, Mensajes, Promociones, Videos/Redes, Web/Google y Contactos con Tomador de Decisión logrados.
4. **Registro de Resultado en 4 toques:**
   - Canal de origen + Tipo (Póliza CNC / Reparación) + Monto + Tiempo de cierre (rango de días).
5. **Tablero de Retorno y Áreas (Analytics simple):**
   - Tasas de retorno mensuales (Visitas→Contacto, Videos→Respuestas, Mensajes→Respuestas, Contacto→Cierre, Ticket promedio).
   - Tarjetas comparativas: **Canal más rápido** vs. **Canal de mayor monto**.
   - Semáforo de puntos a revisar por área (Visitas, Mensajes, Promociones, Redes, Web).
6. **Planificador de Meta:**
   - Formulario simple para definir meta anual, metas mensuales (con opción escalonada), valor de póliza/reparación y objetivos semanales sugeridos.
7. **Persistencia + Backups semanales:**
   - PocketBase local con backup `.zip` semanal automático + botón de descarga manual.

---

## 2. Qué NO entra en el MVP v1.0 (Anti-Scope)

- ❌ Fichas de clientes, teléfonos, correos, direcciones o notas de seguimiento (eso vive en el **CRM**).
- ❌ Pipeline de etapas de venta post-contacto (cotización enviada, negociación, orden de compra).
- ❌ Integraciones API automáticas con CRM, Meta/TikTok/YouTube, Google Analytics o WhatsApp Business.
- ❌ Notificaciones push nativas complejas o bots de WhatsApp (en MVP, el hábito es abrir la PWA cada mañana; las alertas son dentro del dashboard).
- ❌ Multi-usuario, permisos por vendedor o cálculo de comisiones.
- ❌ Gráficas complejas o reportes PDF exportables en v1.0.

---

## 3. Mapa de Pantallas Móviles (4 vistas totales)

La navegación inferior en el celular (Bottom Tab Bar) tendrá solo **4 pestañas**:

```text
┌─────────────────────────────────────────┐
│  [1. Hoy]   [2. Retorno]   [3. Plan]   [4. Config]  │
└─────────────────────────────────────────┘
```

1. **Hoy (Dashboard):**
   - Banner: Recordatorio de acción semanal.
   - Tarjeta Pequeña (Anual) → Tarjeta Mediana (Mensual) → Tarjeta Grande (Semanal por canal).
   - Botón flotante / fijo: **+ Registrar actividad** y **+ Registrar cierre**.
2. **Retorno (Tasas y Áreas):**
   - Selector de mes (`Dic 2026`, `Nov 2026`, etc.).
   - Ganadores: ⚡ *Más rápido* y 💰 *Mayor monto*.
   - Lista de Tasas de Retorno mensuales.
   - Estado por Área (Visitas, Mensajes, Promociones, Redes, Web) con promo activa visible.
3. **Plan (Calculadora de Metas):**
   - Metas financieras anuales/mensuales.
   - Supuestos (ticket promedio, valor póliza CNC, tasas esperadas).
   - Resultado calculado: *"Necesitas X contactos/mes → Y acciones/semana"*.
4. **Config (Seguridad y Respaldos):**
   - Nombre de promoción activa (para etiquetar rápido).
   - Estado del último respaldo automático semanal + botón *"Descargar backup ahora"*.
   - Cerrar sesión.

---

## 4. Criterio de "Hecho" para liberar el MVP

El MVP está listo para uso diario real cuando puedas completar este ciclo en tu celular sin errores:
1. Configurar tu meta anual y semanal en **Plan**.
2. Cargar las actividades de 3 días distintos en menos de 60 segundos cada uno.
3. Registrar 2 resultados de prueba (1 reparación rápida de web y 1 póliza anual de visita).
4. Ver cómo **Hoy** actualiza las 3 tarjetas (Pequeña/Mediana/Grande) y **Retorno** distingue correctamente cuál canal fue más rápido y cuál dejó mayor monto.
5. Verificar la generación del respaldo `.zip` en PocketBase.
