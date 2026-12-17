# Inicia CNC Sales Compass (PocketBase + PWA en pb_public/)
Write-Host "Iniciando CNC Sales Compass en http://127.0.0.1:8090 ..." -ForegroundColor Cyan
Write-Host "Para acceder desde tu celular en red local o Tailscale, usa la IP de esta PC en el puerto 8090." -ForegroundColor Yellow
.\pocketbase.exe serve --http="0.0.0.0:8090"
