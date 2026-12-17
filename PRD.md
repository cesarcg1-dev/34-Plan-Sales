# PRD — Product Requirements Document (MVP v1.0)

**Proyecto:** CNC Sales Compass (Planificador de Prospección y Metas Pre-CRM)  
**Versión:** 1.0 (Inicial)  
**Fecha:** 2026-12-17  
**Tipo de usuario:** Usuario único (dueño / responsable comercial y de prospección)  

---

## 1. Problema y Oportunidad

Ya existe un **CRM** que gestiona el proceso comercial una vez que se logra hablar con el cliente. Sin embargo, el CRM no resuelve el problema previo a la venta:

1. **Desconexión entre meta financiera y actividad semanal:** Es difícil visualizar cuántas visitas en planta, mensajes, promociones o videos se necesitan *esta semana* para sostener la meta mensual y anual.
2. **Falta de visibilidad en la etapa de marketing / pre-venta:** Se requiere recordar y medir los pasos previos hasta lograr el contacto con la **persona responsable de las decisiones de compra** (Jefe de Mantenimiento, Gerente de Planta o Dueño).
3. **Incertidumbre sobre retorno por canal:** Sin medir el origen de los resultados, no es evidente qué canal genera **ventas más rápidas** (flujo de caja inmediato por reparaciones) y qué canal genera **ventas de mayor monto** (pólizas anuales recurrentes de mantenimiento CNC).

---

## 2. Objetivo del Producto (MVP)

Construir una aplicación web **mobile-first** de uso personal y captura mínima (< 5 minutos por la mañana) que:
- Traduzca la meta de ingresos (combinando **mantenimiento anual CNC recurrente** y **reparaciones únicas**) en metas semanales accionables por canal.
- Muestre el avance **Anual → Mensual → Semanal** con una jerarquía visual clara en el dashboard.
- Calcule **tasas de retorno mensuales** por actividad pre-venta.
- Identifique automáticamente qué áreas/canales producen **ventas más rápidas** y **ventas de mayor monto**, usando datos mínimos sin duplicar el CRM.

---

## 3. Contexto del Negocio y Matemática del Embudo

### 3.1 Líneas de ingreso a modelar
- **Recurrente (Pólizas anuales de mantenimiento CNC):** Referencia base ~\$10,000 por máquina/año (contrato de alto valor, ciclo de cierre más largo).
- **Servicios únicos (Reparaciones de equipos descompuestos):** Ticket promedio ~\$2,500, mínimo ~\$1,200 (ciclo de cierre rápido por urgencia).

### 3.2 Frontera exacta con el CRM
El embudo gestionado en esta app termina en el hito **"Contacto Calificado (Tomador de Decisión)"**:

```text
[Acción de Marketing / Prospección]
  (Visita, Mensaje, Promoción, Video/Redes, Web/Google)
        │
        ▼
[Respuesta / Interés]
        │
        ▼
[Contacto con Tomador de Decisión]  ──► Pasa al CRM (Cotización / Seguimiento)
        │
        ▼
[Registro Mínimo de Resultado (opcional, 4 toques)] ──► Retroalimenta velocidad y monto
```

### 3.3 Ingeniería inversa de la meta
El usuario configura en su plan:
- Meta anual y meta mensual de ingresos (con soporte para metas escalonadas por mes o trimestre, p. ej., rumbo a \$1,000,000/mes y 200 clientes).
- Proporción objetivo entre **Pólizas CNC** y **Reparaciones**.
- Tasas estimadas de conversión (inicialmente editables; luego calibradas con datos reales):
  - `% Visita → Contacto con Tomador de Decisión`
  - `% Contacto → Cierre en CRM`

Con esto, la app calcula automáticamente el **objetivo semanal de actividades** necesario para cumplir la meta.

---

## 4. Usuario y Rutina de Uso

- **Perfil:** Usuario único (el dueño/operador). El login existe únicamente por seguridad de los datos.
- **Momento de uso principal:** Cada mañana desde el teléfono celular (~3 a 5 minutos).
- **Flujo matutino ideal:**
  1. Abrir la app (PWA en pantalla de inicio).
  2. Si el día anterior no tiene registro, completar el **check-in exprés** en 30–60 segundos (botones `+1 / +5`).
  3. Revisar en el Dashboard: tarjetas de avance (Anual / Mensual / Semanal), recordatorio del día y estado por área.
  4. Cerrar la app y salir a ejecutar (o registrar en 15 segundos si ayer cerró un trato importante para medir canal/monto/velocidad).

---

## 5. Requisitos Funcionales (MVP)

### RF-01: Autenticación de usuario único
- Login seguro con correo/usuario y contraseña administrado por PocketBase.
- Sesión persistente razonable en el celular para no pedir contraseña cada mañana, manteniendo protección ante accesos externos.

### RF-02: Dashboard Principal (Lectura en 5 minutos)
Debe mostrar de arriba hacia abajo (o en orden de lectura móvil claro):
1. **Recordatorio Inteligente de Acción:** 1 mensaje corto calculado automáticamente según el déficit de la semana actual (ej. *"Te faltan 6 visitas y 10 mensajes antes del viernes para cubrir tu meta semanal de contactos"*).
2. **Las 3 Tarjetas de Progreso con tamaño proporcional explícito:**
   - **Tarjeta Pequeña — Meta Anual:** Monto acumulado vs. objetivo anual, % de avance y contador de clientes/pólizas objetivo (ej. `X / 200`).
   - **Tarjeta Mediana — Meta Mensual:** Ingreso del mes vs. meta mensual, contactos con tomadores de decisión logrados vs. meta, y desglose Recurrente vs. Único.
   - **Tarjeta Grande (Protagonista) — Meta Semanal:** Avance de la semana en curso (lunes a domingo) desglosado por actividad clave (Visitas, Mensajes, Videos/Redes, Promociones, Web/Google, Contactos con Tomador de Decisión). **No se requiere desglose diario en esta vista.**
3. **Acceso directo fijo (CTA):** Botón visible `"Registrar actividad de ayer"` y `"Registrar resultado rápido"`.

### RF-03: Registro Matutino Exprés (Datos Mínimos)
- Formulario optimizado para pulgar en celular con fecha por defecto = *ayer* (editable a *hoy* u otra fecha).
- Contadores rápidos (`-1`, `+1`, `+5`) sin campos obligatorios de nombres de clientes ni notas largas:
  - **Visitas:** Plantas/talleres visitados, Tomadores de decisión contactados.
  - **Mensajes (WA / LinkedIn / Llamadas):** Mensajes enviados, Seguimientos, Respuestas recibidas.
  - **Promociones:** Leads/consultas generadas por promoción activa (etiquetada con el nombre de la promo vigente).
  - **Redes Sociales / Videos:** Videos/piezas publicadas, Respuestas o DMs recibidos.
  - **Web / Google:** Consultas/clics de contacto recibidos.
- Guardado en 1 toque.

### RF-04: Registro de Resultados (Puente mínimo para medir Velocidad y Monto)
Para responder *"¿qué canal me da ventas más rápidas y de mayor monto?"* sin copiar el CRM, el usuario puede registrar un resultado en **4 campos rápidos**:
1. **Canal de origen:** Visitas | Mensajes | Promociones | Redes/Videos | Web/Google | Referido.
2. **Tipo de servicio:** Póliza Anual CNC | Reparación Única.
3. **Monto (\$):** Valor del cierre (o monto estimado si es póliza anual).
4. **Velocidad (tiempo desde 1er contacto hasta cierre):** Mismo día (0–1d) | 2–7 días | 8–30 días | +30 días.
- Campo opcional: `# de máquinas` (útil para pólizas CNC) y etiqueta de promoción si aplica.

### RF-05: Tasas de Retorno Mensuales y Análisis por Área
Vista dedicada (o sección debajo del fold en Dashboard) con selector de mes:
- **Tasas de Retorno Mensuales calculadas automáticamente:**
  - *Visitas → Tomador de Decisión (%)*
  - *Videos publicados → Respuestas promedio*
  - *Mensajes enviados → Tasa de respuesta (%)*
  - *Contactos Totales → Cierres registrados (%)* y *Ticket promedio real (\$)*
- **Comparativa de Canales ("Ganadores del Mes y Acumulado"):**
  - Ranking **Ventas Más Rápidas:** Canal con menor promedio de días a cierre.
  - Ranking **Mayor Monto:** Canal con mayor ticket promedio y mayor volumen en \$.
- **Puntos a revisar por Área / Canal:** Vista resumida por cada área (Visitas, Mensajes, Promociones, Redes, Web) mostrando actividad semanal/mensual vs. meta y un indicador visual simple (Verde = en ritmo, Amarillo = atención, Rojo = rezagado).

### RF-06: Planificador y Simulador de Metas
Pantalla de configuración/planeación donde el usuario define:
- Meta anual (\$) y meta de clientes/pólizas (ej. 200).
- Metas mensuales (uniformes o **escalonadas mes a mes** para crecer progresivamente hacia 1,000,000/mes).
- Parámetros base: ticket promedio de reparación (\$2,500), valor promedio de póliza por máquina (\$10,000), mezcla esperada (% pólizas vs. reparaciones) y metas semanales por canal.
- Simulador en vivo: al mover las tasas o metas, muestra inmediatamente cuántas acciones semanales se requieren.

### RF-07: Persistencia y Respaldos Semanales Automáticos
- Todos los datos persisten en base de datos local (PocketBase / SQLite).
- Configuración de respaldo automático semanal (cada domingo en la madrugada) generando archivo `.zip` histórico con retención configurable (ej. últimas 12 semanas).
- Opción en UI (o panel admin) para descargar un respaldo manual en cualquier momento.

---

## 6. Requisitos No Funcionales

- **Mobile-First real:** Diseño pensado primero para pantallas de 360px–430px de ancho; botones táctiles de al menos 44px de alto.
- **Velocidad:** Carga inicial del dashboard < 2 segundos en red móvil/Wi-Fi local.
- **Instalable (PWA):** Manifest e ícono para agregar a la pantalla de inicio en Android/iOS.
- **Simplicidad operativa:** Un solo proceso de backend (PocketBase) sin dependencias de nube complejas ni costos de infraestructura obligatorios.
- **Privacidad y cero duplicidad:** No almacenar RFC, teléfonos de clientes, direcciones ni bitácoras comerciales detalladas que pertenecen al CRM.

---

## 7. Métricas de Éxito del MVP

1. **Adopción diaria:** El usuario logra abrir, revisar y registrar ayer en **< 5 minutos** al menos 5 días a la semana.
2. **Claridad semanal:** En 5 segundos al abrir el dashboard, queda claro qué actividad está atrasada esa semana.
3. **Cero fricción:** Cero necesidad de abrir el CRM para saber cómo va el ritmo de prospección.
4. **Visibilidad de retorno:** Al cabo de 30 días de uso, el sistema identifica con datos reales qué canal aporta los cierres más rápidos y cuáles los de mayor monto.

---

## 8. Criterios de Aceptación del MVP

- [ ] Usuario puede iniciar sesión de forma segura y mantener sesión en su celular.
- [ ] El dashboard muestra exactamente la jerarquía solicitada: Tarjeta Pequeña (Anual), Tarjeta Mediana (Mensual), Tarjeta Grande (Semanal).
- [ ] El registro matutino permite cargar conteos del día anterior en menos de 60 segundos usando botones rápidos.
- [ ] El registro de resultados en 4 campos alimenta correctamente los rankings de *Ventas más rápidas* y *Ventas de mayor monto*.
- [ ] Las tasas de retorno mensuales se calculan sin errores ante divisiones por cero (ej. cuando aún no hay visitas o videos en el mes).
- [ ] PocketBase persiste los datos tras reinicios y ejecuta respaldo automático semanal verificable.

---

## 9. Fuera de Alcance del MVP (Ver [MVP_SCOPE.md](./MVP_SCOPE.md))

- Gestión de contactos individuales, pipelines Kanban o historial de clientes (ya lo hace el CRM).
- Integración automática por API/Webhook con el CRM o redes sociales.
- Múltiples usuarios, roles de vendedores o comisiones.
- Envío automático de WhatsApps o correos desde la app.

---

## 10. Supuestos y Decisiones por Confirmar

Antes de iniciar la implementación del código, confirmar estos 3 puntos:
1. **Moneda y formato numérico:** Se asume MXN (`$`), modificable en configuración.
2. **Escalonamiento de la meta de 1,000,000/mes:** El planificador soportará metas mensuales editables individualmente para poder empezar con metas realistas e ir subiendo trimestre a trimestre hasta 1,000,000/mes.
3. **Modo de acceso desde celular:** Si PocketBase corre en una PC/laptop local, el acceso fuera de casa requiere una VPN privada simple como **Tailscale** o desplegar PocketBase en un VPS pequeño (~$5 USD/mes) con HTTPS.
