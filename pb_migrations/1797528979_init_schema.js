/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const ownerRule = "@request.auth.id != '' && owner = @request.auth.id";

  // Lock down open public registration; first-run setup is handled safely via /api/compass/register-owner when 0 users exist.
  users.createRule = null;
  app.save(users);

  // 1. annual_plans
  const annualPlans = new Collection({
    type: "base",
    name: "annual_plans",
    listRule: ownerRule,
    viewRule: ownerRule,
    createRule: ownerRule,
    updateRule: ownerRule,
    deleteRule: ownerRule,
    fields: [
      {
        name: "owner",
        type: "relation",
        collectionId: users.id,
        maxSelect: 1,
        required: true,
        cascadeDelete: true,
      },
      { name: "year", type: "number", required: true, onlyInt: true },
      { name: "target_revenue", type: "number" },
      { name: "target_clients", type: "number", onlyInt: true },
      { name: "avg_repair_ticket", type: "number" },
      { name: "avg_policy_value", type: "number" },
      { name: "recurring_mix_pct", type: "number" },
      { name: "est_visit_to_dm_pct", type: "number" },
      { name: "est_dm_to_close_pct", type: "number" },
      { name: "weekly_target_visits", type: "number", onlyInt: true },
      { name: "weekly_target_messages", type: "number", onlyInt: true },
      { name: "weekly_target_videos", type: "number", onlyInt: true },
      { name: "weekly_target_dms", type: "number", onlyInt: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_annual_plans_owner_year ON annual_plans (owner, year)",
    ],
  });
  app.save(annualPlans);

  // 2. monthly_targets
  const monthlyTargets = new Collection({
    type: "base",
    name: "monthly_targets",
    listRule: ownerRule,
    viewRule: ownerRule,
    createRule: ownerRule,
    updateRule: ownerRule,
    deleteRule: ownerRule,
    fields: [
      {
        name: "owner",
        type: "relation",
        collectionId: users.id,
        maxSelect: 1,
        required: true,
        cascadeDelete: true,
      },
      {
        name: "plan",
        type: "relation",
        collectionId: annualPlans.id,
        maxSelect: 1,
        required: false,
        cascadeDelete: true,
      },
      { name: "year_month", type: "text", required: true },
      { name: "target_revenue", type: "number" },
      { name: "target_dms", type: "number", onlyInt: true },
      { name: "target_policies", type: "number", onlyInt: true },
      { name: "target_repairs", type: "number", onlyInt: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_monthly_targets_owner_ym ON monthly_targets (owner, year_month)",
    ],
  });
  app.save(monthlyTargets);

  // 3. daily_activity_logs
  const dailyActivityLogs = new Collection({
    type: "base",
    name: "daily_activity_logs",
    listRule: ownerRule,
    viewRule: ownerRule,
    createRule: ownerRule,
    updateRule: ownerRule,
    deleteRule: ownerRule,
    fields: [
      {
        name: "owner",
        type: "relation",
        collectionId: users.id,
        maxSelect: 1,
        required: true,
        cascadeDelete: true,
      },
      { name: "log_date", type: "text", required: true },
      { name: "visits_count", type: "number", onlyInt: true },
      { name: "visits_dm_count", type: "number", onlyInt: true },
      { name: "messages_sent", type: "number", onlyInt: true },
      { name: "messages_replies", type: "number", onlyInt: true },
      { name: "promos_leads", type: "number", onlyInt: true },
      { name: "promo_tag", type: "text" },
      { name: "videos_published", type: "number", onlyInt: true },
      { name: "videos_replies", type: "number", onlyInt: true },
      { name: "web_leads", type: "number", onlyInt: true },
      { name: "total_dm_passed_crm", type: "number", onlyInt: true },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_daily_logs_owner_date ON daily_activity_logs (owner, log_date)",
    ],
  });
  app.save(dailyActivityLogs);

  // 4. channel_outcomes
  const channelOutcomes = new Collection({
    type: "base",
    name: "channel_outcomes",
    listRule: ownerRule,
    viewRule: ownerRule,
    createRule: ownerRule,
    updateRule: ownerRule,
    deleteRule: ownerRule,
    fields: [
      {
        name: "owner",
        type: "relation",
        collectionId: users.id,
        maxSelect: 1,
        required: true,
        cascadeDelete: true,
      },
      { name: "outcome_date", type: "text", required: true },
      {
        name: "channel",
        type: "select",
        required: true,
        maxSelect: 1,
        values: [
          "visitas",
          "mensajes",
          "promociones",
          "redes_videos",
          "web_google",
          "referido",
        ],
      },
      {
        name: "service_type",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["poliza_cnc", "reparacion_unica"],
      },
      { name: "amount", type: "number", required: true },
      { name: "machines_count", type: "number", onlyInt: true },
      {
        name: "speed_bucket",
        type: "select",
        required: true,
        maxSelect: 1,
        values: ["0_1d", "2_7d", "8_30d", "30plus_d"],
      },
      { name: "estimated_days", type: "number", required: true },
      { name: "promo_tag", type: "text" },
    ],
    indexes: [
      "CREATE INDEX idx_channel_outcomes_owner_date ON channel_outcomes (owner, outcome_date)",
    ],
  });
  app.save(channelOutcomes);

  // 5. app_settings
  const appSettings = new Collection({
    type: "base",
    name: "app_settings",
    listRule: ownerRule,
    viewRule: ownerRule,
    createRule: ownerRule,
    updateRule: ownerRule,
    deleteRule: ownerRule,
    fields: [
      {
        name: "owner",
        type: "relation",
        collectionId: users.id,
        maxSelect: 1,
        required: true,
        cascadeDelete: true,
      },
      { name: "currency_symbol", type: "text" },
      { name: "active_promo_name", type: "text" },
      { name: "last_manual_backup_at", type: "text" },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_app_settings_owner ON app_settings (owner)",
    ],
  });
  app.save(appSettings);

  // 6. Configure weekly automatic .zip backups (Sundays 03:00 AM, keep 12)
  const settings = app.settings();
  settings.meta.appName = "CNC Sales Compass";
  settings.backups.cron = "0 3 * * 0";
  settings.backups.cronMaxKeep = 12;
  app.save(settings);
}, (app) => {
  const names = [
    "app_settings",
    "channel_outcomes",
    "daily_activity_logs",
    "monthly_targets",
    "annual_plans",
  ];
  for (const name of names) {
    try {
      const col = app.findCollectionByNameOrId(name);
      app.delete(col);
    } catch (_) {}
  }

  try {
    const users = app.findCollectionByNameOrId("users");
    users.createRule = "";
    app.save(users);
  } catch (_) {}
});
