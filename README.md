# CNC Sales Compass — Planificador de Prospección y Metas

Web App **Mobile-First (PWA)** personal diseñada para abrirse en el celular en **menos de 5 minutos cada mañana** y responder dos preguntas clave antes de entrar al CRM:

1. **¿Qué tengo que hacer esta semana** (visitas, mensajes, videos, promociones, web) para alcanzar mi meta mensual y anual?
2. **¿Qué canal me está trayendo ventas más rápidas y ventas de mayor monto?**

---

## Qué es (y qué NO es) este proyecto

- **SÍ es:** El motor de **pre-venta y marketing** (hasta lograr el contacto con la persona responsable de las decisiones de compra) conectado a la matemática inversa de tu meta de ingresos (pólizas anuales de mantenimiento CNC + reparaciones únicas).
- **NO es un CRM:** Los datos de clientes, cotizaciones, seguimiento comercial detallado y facturación viven en tu CRM actual. Aquí solo se registran **conteos diarios rápidos** y **resultados agregados en 4 toques**.

---

## Documentación inicial del proyecto

| Documento | Propósito |
| :--- | :--- |
| [PRD.md](./PRD.md) | Requisitos de producto del MVP, lógica matemática del embudo, KPIs, tasas de retorno y criterios de aceptación. |
| [MVP_SCOPE.md](./MVP_SCOPE.md) | Alcance estricto de la versión 1.0 (qué entra, qué queda fuera y estructura de pantallas móviles). |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Arquitectura técnica con PocketBase (SQLite local persistente + respaldos semanales automáticos) y frontend PWA. |
| [ROADMAP.md](./ROADMAP.md) | Plan de ejecución por fases desde el setup inicial hasta mejoras futuras. |
| [AGENTS.md](./AGENTS.md) | Reglas y contexto para desarrolladores y agentes de IA que construyan o mantengan el código. |

---

## Stack propuesto para el MVP

- **Backend, Auth y Base de Datos:** [PocketBase](https://pocketbase.io/) (binario único con SQLite embebido, autenticación de usuario único y respaldos `.zip` automáticos semanales).
- **Frontend:** Web App Mobile-First instalable como PWA (React/Vite + Tailwind CSS o equivalente ligero).
- **Despliegue personal:** Ejecutable en PC local / mini-PC (con acceso vía red local o Tailscale) o en un VPS económico para abrirlo desde el celular en visitas de campo.

---

## Cómo iniciar la aplicación

1. **Levantar PocketBase (sirve API + PWA compilada en `pb_public/`):**
   ```powershell
   .\start.ps1
   ```
   O directamente:
   ```powershell
   .\pocketbase.exe serve --http="0.0.0.0:8090"
   ```
2. **Abrir en navegador o celular:**
   - En esta PC: `http://127.0.0.1:8090`
   - Desde tu celular (misma red Wi-Fi o Tailscale): `http://<IP-de-esta-PC>:8090`
   - Al abrir por primera vez, la app te pedirá crear tu **cuenta única de dueño** (después el registro público queda bloqueado).
3. **Desarrollo y pruebas (opcional):**
   ```powershell
   npm test       # Pruebas unitarias de embudo y KPIs (Vitest)
   npm run build  # Compila el frontend PWA dentro de pb_public/
   npm run dev    # Servidor Vite en modo desarrollo (proxy hacia :8090)
   ```
