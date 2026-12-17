# RUNBOOK — Cómo arrancar y detener CNC Sales Compass

## Requisitos

- Windows PowerShell (para `start.ps1`).
- `pocketbase.exe` en la raíz del proyecto (ya está en `pocketbase.exe`).
- Node.js y npm (solo para desarrollo: `npm run dev`, `npm test`, `npm run build`).

## Arranque

Desde la carpeta del proyecto:

```powershell
.\start.ps1
```

`start.ps1` ejecuta `.\pocketbase.exe serve --http="0.0.0.0:8090"`.

O directamente:

```powershell
.\pocketbase.exe serve --http="0.0.0.0:8090"
```

## Detención

- En la ventana de `start.ps1`, presionar `Ctrl+C`.
- O terminar el proceso `pocketbase.exe` desde el administrador de tareas.

## URLs

- En esta PC: `http://127.0.0.1:8090`
- Desde el celular (misma red Wi-Fi o Tailscale): `http://<IP-de-la-esta-PC>:8090`

## Datos y PWA

- La base de datos vive en `pb_data/` y la PWA compilada en `pb_public/`. Ambas ya están en la raíz del proyecto.
- Para regenerar la PWA desde el código: `npm run build` (compila dentro de `pb_public/`).
- Para desarrollo: `npm run dev` (Vite en el puerto 5173, con proxy hacia 8090).

## Primer arranque

Al abrir la app por primera vez, se te pedirá crear tu cuenta única de dueño. Después el registro público queda bloqueado.
