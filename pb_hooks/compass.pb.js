/// <reference path="../pb_data/types.d.ts" />

/**
 * Checks whether initial owner setup is needed (0 users in database).
 */
routerAdd("GET", "/api/compass/setup-status", (e) => {
  const totalUsers = $app.countRecords("users");
  return e.json(200, { needsSetup: totalUsers === 0 });
});

/**
 * Creates the single owner account ONLY when 0 users exist.
 */
routerAdd("POST", "/api/compass/register-owner", (e) => {
  const totalUsers = $app.countRecords("users");
  if (totalUsers > 0) {
    return e.json(403, { message: "La cuenta de usuario único ya fue configurada." });
  }

  const body = e.requestInfo().body || {};
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const name = String(body.name || "Dueño").trim();

  if (!email || !email.includes("@")) {
    return e.json(400, { message: "Ingresa un correo electrónico válido." });
  }
  if (password.length < 8) {
    return e.json(400, { message: "La contraseña debe tener al menos 8 caracteres." });
  }

  const usersCol = $app.findCollectionByNameOrId("users");
  const record = new Record(usersCol);
  record.set("email", email);
  record.set("name", name);
  record.set("password", password);
  record.set("verified", true);
  $app.save(record);

  return $apis.recordAuthResponse(e, record, "password");
});

/**
 * Lists backup schedule status and existing .zip backup files for authenticated user.
 */
routerAdd("GET", "/api/compass/backups", (e) => {
  const backupsCfg = $app.settings().backups;
  const fsys = $app.newBackupsFilesystem();
  const items = [];

  try {
    const objects = fsys.list("");
    for (const obj of objects) {
      if (!obj || !obj.key || !obj.key.endsWith(".zip")) continue;
      items.push({
        key: obj.key,
        size: obj.size,
        modified: obj.modTime ? obj.modTime.string() : "",
      });
    }
    items.sort((a, b) => (a.key < b.key ? 1 : -1));
  } finally {
    fsys.close();
  }

  return e.json(200, {
    cron: backupsCfg.cron || "",
    cronMaxKeep: backupsCfg.cronMaxKeep || 12,
    backups: items,
  });
}, $apis.requireAuth());

/**
 * Generates an on-demand .zip backup of pb_data for the authenticated single user.
 */
routerAdd("POST", "/api/compass/backups/create", (e) => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp =
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    "_" +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds());
  const filename = `cnc_compass_backup_${stamp}.zip`;

  $app.createBackup(new Context(), filename);

  return e.json(200, {
    key: filename,
    createdAt: now.toISOString(),
  });
}, $apis.requireAuth());

/**
 * Streams a .zip backup file to the authenticated user.
 */
routerAdd("GET", "/api/compass/backups/download", (e) => {
  const rawKey = String((e.requestInfo().query && e.requestInfo().query["key"]) || "");
  const key = rawKey.replace(/[^a-zA-Z0-9._-]/g, "");
  if (!key || !key.endsWith(".zip") || key !== rawKey) {
    return e.json(400, { message: "Nombre de respaldo inválido." });
  }

  const fsys = $app.newBackupsFilesystem();
  try {
    if (!fsys.exists(key)) {
      return e.json(404, { message: "Archivo de respaldo no encontrado." });
    }
    const reader = fsys.getReader(key);
    try {
      e.response.header().set("Content-Disposition", `attachment; filename="${key}"`);
      return e.stream(200, "application/zip", reader);
    } finally {
      reader.close();
    }
  } finally {
    fsys.close();
  }
}, $apis.requireAuth());
