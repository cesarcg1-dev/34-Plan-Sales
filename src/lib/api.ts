import { pb } from './pb';
import { generateSteppedMonthlyTargets, getYesterdayStr } from './compass';
import type {
  AnnualPlan,
  AppSettings,
  ChannelOutcome,
  DailyActivityLog,
  MonthlyTarget,
} from '../types/compass';

export interface SetupStatus {
  needsSetup: boolean;
}

export interface BackupFileInfo {
  key: string;
  size: number;
  modified: string;
}

export interface BackupStatusResponse {
  cron: string;
  cronMaxKeep: number;
  backups: BackupFileInfo[];
}

export async function fetchSetupStatus(): Promise<SetupStatus> {
  const res = await fetch('/api/compass/setup-status');
  if (!res.ok) throw new Error('No se pudo verificar el estado inicial.');
  return res.json();
}

export async function registerOwnerAccount(params: {
  email: string;
  password: string;
  name: string;
}): Promise<void> {
  const res = await fetch('/api/compass/register-owner', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'No se pudo crear la cuenta.');
  }
  pb.authStore.save(data.token, data.record);
}

export async function loginWithPassword(email: string, password: string): Promise<void> {
  await pb.collection('users').authWithPassword(email.trim().toLowerCase(), password);
}

export function logout(): void {
  pb.authStore.clear();
}

export function getCurrentUserId(): string {
  const id = pb.authStore.record?.id;
  if (!id) throw new Error('Sesión no iniciada.');
  return id;
}

export async function fetchAllCompassData(year: number): Promise<{
  plan: AnnualPlan | null;
  monthlyTargets: MonthlyTarget[];
  logs: DailyActivityLog[];
  outcomes: ChannelOutcome[];
  settings: AppSettings | null;
}> {
  const ownerId = getCurrentUserId();

  const [plansRes, targetsRes, logsRes, outcomesRes, settingsRes] = await Promise.all([
    pb.collection('annual_plans').getFullList<AnnualPlan>({
      filter: `owner = "${ownerId}" && year = ${year}`,
    }),
    pb.collection('monthly_targets').getFullList<MonthlyTarget>({
      filter: `owner = "${ownerId}" && year_month ~ "${year}-"`,
      sort: 'year_month',
    }),
    pb.collection('daily_activity_logs').getFullList<DailyActivityLog>({
      filter: `owner = "${ownerId}" && log_date >= "${year - 1}-12-01"`,
      sort: '-log_date',
    }),
    pb.collection('channel_outcomes').getFullList<ChannelOutcome>({
      filter: `owner = "${ownerId}" && outcome_date >= "${year}-01-01"`,
      sort: '-outcome_date,-created',
    }),
    pb.collection('app_settings').getFullList<AppSettings>({
      filter: `owner = "${ownerId}"`,
    }),
  ]);

  return {
    plan: plansRes[0] ?? null,
    monthlyTargets: targetsRes,
    logs: logsRes,
    outcomes: outcomesRes,
    settings: settingsRes[0] ?? null,
  };
}

export async function ensureDefaultWorkspaceData(year: number): Promise<void> {
  const ownerId = getCurrentUserId();

  const existingSettings = await pb.collection('app_settings').getFullList<AppSettings>({
    filter: `owner = "${ownerId}"`,
  });
  if (existingSettings.length === 0) {
    await pb.collection('app_settings').create({
      owner: ownerId,
      currency_symbol: '$',
      active_promo_name: 'Diagnóstico CNC Express',
      last_manual_backup_at: '',
    });
  }

  const existingPlans = await pb.collection('annual_plans').getFullList<AnnualPlan>({
    filter: `owner = "${ownerId}" && year = ${year}`,
  });

  let plan = existingPlans[0];
  if (!plan) {
    plan = await pb.collection('annual_plans').create<AnnualPlan>({
      owner: ownerId,
      year,
      target_revenue: 6600000,
      target_clients: 200,
      avg_repair_ticket: 2500,
      avg_policy_value: 10000,
      recurring_mix_pct: 70,
      est_visit_to_dm_pct: 35,
      est_dm_to_close_pct: 25,
      weekly_target_visits: 15,
      weekly_target_messages: 40,
      weekly_target_videos: 3,
      weekly_target_dms: 8,
    });
  }

  const existingMonths = await pb.collection('monthly_targets').getFullList<MonthlyTarget>({
    filter: `owner = "${ownerId}" && year_month ~ "${year}-"`,
  });

  if (existingMonths.length === 0) {
    const stepped = generateSteppedMonthlyTargets({
      year,
      peakMonthlyRevenue: 1000000,
      avgPolicyValue: plan.avg_policy_value,
      avgRepairTicket: plan.avg_repair_ticket,
      recurringMixPct: plan.recurring_mix_pct,
      estDmToClosePct: plan.est_dm_to_close_pct,
    });
    for (const m of stepped) {
      await pb.collection('monthly_targets').create({
        owner: ownerId,
        plan: plan.id,
        ...m,
      });
    }
  }
}

export async function saveAnnualPlan(
  plan: Omit<AnnualPlan, 'id' | 'owner'> & { id?: string }
): Promise<AnnualPlan> {
  const ownerId = getCurrentUserId();
  if (plan.id) {
    return pb.collection('annual_plans').update<AnnualPlan>(plan.id, {
      ...plan,
      owner: ownerId,
    });
  }
  return pb.collection('annual_plans').create<AnnualPlan>({
    ...plan,
    owner: ownerId,
  });
}

export async function upsertMonthlyTargets(
  planId: string,
  targets: Array<{
    id?: string;
    year_month: string;
    target_revenue: number;
    target_dms: number;
    target_policies: number;
    target_repairs: number;
  }>
): Promise<void> {
  const ownerId = getCurrentUserId();
  for (const t of targets) {
    if (t.id) {
      await pb.collection('monthly_targets').update(t.id, {
        plan: planId,
        target_revenue: t.target_revenue,
        target_dms: t.target_dms,
        target_policies: t.target_policies,
        target_repairs: t.target_repairs,
      });
    } else {
      await pb.collection('monthly_targets').create({
        owner: ownerId,
        plan: planId,
        year_month: t.year_month,
        target_revenue: t.target_revenue,
        target_dms: t.target_dms,
        target_policies: t.target_policies,
        target_repairs: t.target_repairs,
      });
    }
  }
}

export async function upsertDailyActivityLog(
  payload: Omit<DailyActivityLog, 'id' | 'owner'> & { id?: string }
): Promise<DailyActivityLog> {
  const ownerId = getCurrentUserId();
  if (payload.id) {
    return pb.collection('daily_activity_logs').update<DailyActivityLog>(payload.id, {
      ...payload,
      owner: ownerId,
    });
  }
  // Check if a record already exists for that log_date
  const existing = await pb.collection('daily_activity_logs').getFullList<DailyActivityLog>({
    filter: `owner = "${ownerId}" && log_date = "${payload.log_date}"`,
  });
  if (existing[0]) {
    return pb.collection('daily_activity_logs').update<DailyActivityLog>(existing[0].id, {
      ...payload,
      owner: ownerId,
    });
  }
  return pb.collection('daily_activity_logs').create<DailyActivityLog>({
    ...payload,
    owner: ownerId,
  });
}

export async function createChannelOutcome(
  payload: Omit<ChannelOutcome, 'id' | 'owner'>
): Promise<ChannelOutcome> {
  const ownerId = getCurrentUserId();
  return pb.collection('channel_outcomes').create<ChannelOutcome>({
    ...payload,
    owner: ownerId,
  });
}

export async function deleteChannelOutcome(id: string): Promise<void> {
  await pb.collection('channel_outcomes').delete(id);
}

export async function saveAppSettings(
  settings: Omit<AppSettings, 'id' | 'owner'> & { id?: string }
): Promise<AppSettings> {
  const ownerId = getCurrentUserId();
  if (settings.id) {
    return pb.collection('app_settings').update<AppSettings>(settings.id, {
      ...settings,
      owner: ownerId,
    });
  }
  return pb.collection('app_settings').create<AppSettings>({
    ...settings,
    owner: ownerId,
  });
}

export async function fetchBackupsStatus(): Promise<BackupStatusResponse> {
  const res = await fetch('/api/compass/backups', {
    headers: {
      Authorization: pb.authStore.token,
    },
  });
  if (!res.ok) throw new Error('No se pudo consultar el estado de respaldos.');
  return res.json();
}

export async function createAndDownloadBackup(settingsId?: string): Promise<string> {
  const createRes = await fetch('/api/compass/backups/create', {
    method: 'POST',
    headers: {
      Authorization: pb.authStore.token,
    },
  });
  if (!createRes.ok) {
    throw new Error('No se pudo generar el respaldo .zip.');
  }
  const { key, createdAt } = (await createRes.json()) as { key: string; createdAt: string };

  const dlRes = await fetch(`/api/compass/backups/download?key=${encodeURIComponent(key)}`, {
    headers: {
      Authorization: pb.authStore.token,
    },
  });
  if (!dlRes.ok) {
    throw new Error('El respaldo se creó pero falló la descarga.');
  }
  const blob = await dlRes.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = key;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  if (settingsId) {
    await pb.collection('app_settings').update(settingsId, {
      last_manual_backup_at: createdAt,
    });
  }
  return key;
}

export async function downloadExistingBackup(key: string): Promise<void> {
  const dlRes = await fetch(`/api/compass/backups/download?key=${encodeURIComponent(key)}`, {
    headers: {
      Authorization: pb.authStore.token,
    },
  });
  if (!dlRes.ok) throw new Error('No se pudo descargar el archivo.');
  const blob = await dlRes.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = key;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Seeds realistic sample days and outcomes for testing the dashboard and return rates.
 */
export async function seedSampleCompassData(year: number): Promise<void> {
  const now = new Date();
  const dayOffsets = [0, 1, 2];
  const dates = dayOffsets.map((offset) => {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  });

  await upsertDailyActivityLog({
    log_date: dates[2],
    visits_count: 5,
    visits_dm_count: 2,
    messages_sent: 14,
    messages_replies: 4,
    promos_leads: 1,
    promo_tag: 'Diagnóstico CNC Express',
    videos_published: 1,
    videos_replies: 3,
    web_leads: 1,
    total_dm_passed_crm: 3,
  });

  await upsertDailyActivityLog({
    log_date: dates[1],
    visits_count: 4,
    visits_dm_count: 2,
    messages_sent: 12,
    messages_replies: 3,
    promos_leads: 1,
    promo_tag: 'Diagnóstico CNC Express',
    videos_published: 1,
    videos_replies: 4,
    web_leads: 2,
    total_dm_passed_crm: 3,
  });

  const yesterday = getYesterdayStr(now);
  await createChannelOutcome({
    outcome_date: yesterday,
    channel: 'web_google',
    service_type: 'reparacion_unica',
    amount: 2800,
    machines_count: 1,
    speed_bucket: '0_1d',
    estimated_days: 1,
    promo_tag: '',
  });

  await createChannelOutcome({
    outcome_date: dates[0],
    channel: 'visitas',
    service_type: 'poliza_cnc',
    amount: 30000,
    machines_count: 3,
    speed_bucket: '8_30d',
    estimated_days: 18,
    promo_tag: '',
  });

  await ensureDefaultWorkspaceData(year);
}
