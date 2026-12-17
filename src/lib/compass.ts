import type {
  AnnualPlan,
  AnnualProgress,
  AreaStatus,
  ChannelId,
  ChannelOutcome,
  ChannelSummary,
  DailyActivityLog,
  MonthlyProgress,
  MonthlyTarget,
  ReturnRates,
  ReversePlanResult,
  SemaphoreStatus,
  SpeedBucket,
  WeeklyProgress,
} from '../types/compass';

export const CHANNEL_LABELS: Record<ChannelId, string> = {
  visitas: 'Visitas en planta',
  mensajes: 'Mensajes / Llamadas',
  promociones: 'Promociones',
  redes_videos: 'Redes / Videos',
  web_google: 'Web / Google',
  referido: 'Referido',
};

export const SPEED_BUCKET_LABELS: Record<SpeedBucket, { label: string; short: string; days: number }> = {
  '0_1d': { label: 'Mismo día (0–1d)', short: '0–1d', days: 1 },
  '2_7d': { label: '2–7 días', short: '2–7d', days: 4 },
  '8_30d': { label: '8–30 días', short: '8–30d', days: 18 },
  '30plus_d': { label: '+30 días', short: '+30d', days: 45 },
};

export const MONTH_NAMES_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

/**
 * Safe division: never returns NaN or Infinity.
 */
export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  const result = numerator / denominator;
  return Number.isFinite(result) ? result : null;
}

export function safePct(numerator: number, denominator: number): number | null {
  const ratio = safeDivide(numerator, denominator);
  return ratio === null ? null : ratio * 100;
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayStr(now = new Date()): string {
  return formatLocalDate(now);
}

export function getYesterdayStr(now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return formatLocalDate(d);
}

export function getYearMonthStr(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function formatYearMonthEs(yearMonth: string): string {
  const [y, m] = yearMonth.split('-');
  const idx = Number(m) - 1;
  if (!y || Number.isNaN(idx) || idx < 0 || idx > 11) return yearMonth;
  return `${MONTH_NAMES_ES[idx]} ${y}`;
}

/**
 * Returns Monday..Sunday bounds (YYYY-MM-DD) for the week containing `referenceDate`.
 */
export function getWeekBounds(referenceDate = new Date()): { weekStart: string; weekEnd: string } {
  const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const day = d.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    weekStart: formatLocalDate(monday),
    weekEnd: formatLocalDate(sunday),
  };
}

export function formatCurrency(amount: number | null | undefined, symbol = '$'): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—';
  return `${symbol}${Math.round(amount).toLocaleString('es-MX')}`;
}

export function formatPct(pct: number | null | undefined, decimals = 1): string {
  if (pct === null || pct === undefined || !Number.isFinite(pct)) return '—';
  return `${pct.toFixed(decimals)}%`;
}

export function formatNumber(val: number | null | undefined, decimals = 1): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return Number.isInteger(val) ? String(val) : val.toFixed(decimals);
}

export function computeWeeklyProgress(
  logs: DailyActivityLog[],
  referenceDate = new Date()
): WeeklyProgress {
  const { weekStart, weekEnd } = getWeekBounds(referenceDate);
  const weekLogs = logs.filter((l) => l.log_date >= weekStart && l.log_date <= weekEnd);

  return weekLogs.reduce<WeeklyProgress>(
    (acc, log) => ({
      weekStart: acc.weekStart,
      weekEnd: acc.weekEnd,
      visits: acc.visits + (log.visits_count || 0),
      visitsDm: acc.visitsDm + (log.visits_dm_count || 0),
      messagesSent: acc.messagesSent + (log.messages_sent || 0),
      messagesReplies: acc.messagesReplies + (log.messages_replies || 0),
      promosLeads: acc.promosLeads + (log.promos_leads || 0),
      videosPublished: acc.videosPublished + (log.videos_published || 0),
      videosReplies: acc.videosReplies + (log.videos_replies || 0),
      webLeads: acc.webLeads + (log.web_leads || 0),
      totalDms: acc.totalDms + (log.total_dm_passed_crm || 0),
    }),
    {
      weekStart,
      weekEnd,
      visits: 0,
      visitsDm: 0,
      messagesSent: 0,
      messagesReplies: 0,
      promosLeads: 0,
      videosPublished: 0,
      videosReplies: 0,
      webLeads: 0,
      totalDms: 0,
    }
  );
}

export function computeSmartWeeklyReminder(
  weekly: WeeklyProgress,
  plan: Pick<
    AnnualPlan,
    'weekly_target_visits' | 'weekly_target_messages' | 'weekly_target_videos' | 'weekly_target_dms'
  > | null
): string {
  if (!plan) {
    return 'Configura tus metas semanales en la pestaña Plan para activar tu brújula de ritmo.';
  }

  const deficits: string[] = [];
  const remVisits = Math.max(0, (plan.weekly_target_visits || 0) - weekly.visits);
  const remMessages = Math.max(0, (plan.weekly_target_messages || 0) - weekly.messagesSent);
  const remVideos = Math.max(0, (plan.weekly_target_videos || 0) - weekly.videosPublished);
  const remDms = Math.max(0, (plan.weekly_target_dms || 0) - weekly.totalDms);

  if (remVisits > 0) deficits.push(`${remVisits} ${remVisits === 1 ? 'visita' : 'visitas'}`);
  if (remMessages > 0) deficits.push(`${remMessages} ${remMessages === 1 ? 'mensaje' : 'mensajes'}`);
  if (remVideos > 0) deficits.push(`${remVideos} ${remVideos === 1 ? 'video' : 'videos'}`);

  if (deficits.length === 0 && remDms === 0) {
    return 'Meta semanal cubierta en todas tus actividades. ¡Buen ritmo de prospección!';
  }

  if (deficits.length === 0 && remDms > 0) {
    return `Buen volumen esta semana; te ${remDms === 1 ? 'falta' : 'faltan'} ${remDms} ${
      remDms === 1 ? 'contacto con tomador de decisión' : 'contactos con tomadores de decisión'
    } antes del domingo.`;
  }

  const joined =
    deficits.length === 1
      ? deficits[0]
      : deficits.length === 2
        ? `${deficits[0]} y ${deficits[1]}`
        : `${deficits[0]}, ${deficits[1]} y ${deficits[2]}`;

  if (remDms > 0) {
    return `Te faltan ${joined} antes del domingo para buscar ${remDms} ${
      remDms === 1 ? 'contacto' : 'contactos'
    } más esta semana.`;
  }
  return `Te faltan ${joined} antes del domingo para completar tu ritmo semanal.`;
}

export function computeMonthlyProgress(
  yearMonth: string,
  logs: DailyActivityLog[],
  outcomes: ChannelOutcome[],
  monthlyTarget: MonthlyTarget | null,
  plan: AnnualPlan | null
): MonthlyProgress {
  const monthLogs = logs.filter((l) => l.log_date.startsWith(yearMonth));
  const monthOutcomes = outcomes.filter((o) => o.outcome_date.startsWith(yearMonth));

  let recurringRevenue = 0;
  let repairRevenue = 0;
  let policiesCount = 0;
  let repairsCount = 0;

  for (const item of monthOutcomes) {
    const amount = item.amount || 0;
    if (item.service_type === 'poliza_cnc') {
      recurringRevenue += amount;
      policiesCount += Math.max(1, item.machines_count || 1);
    } else {
      repairRevenue += amount;
      repairsCount += 1;
    }
  }

  const totalDms = monthLogs.reduce((sum, l) => sum + (l.total_dm_passed_crm || 0), 0);
  const fallbackMonthlyRev = plan ? Math.round((plan.target_revenue || 0) / 12) : 0;
  const fallbackMonthlyDms = plan ? Math.round((plan.weekly_target_dms || 0) * 4.33) : 0;

  return {
    yearMonth,
    revenue: recurringRevenue + repairRevenue,
    recurringRevenue,
    repairRevenue,
    policiesCount,
    repairsCount,
    totalDms,
    targetRevenue: monthlyTarget?.target_revenue ?? fallbackMonthlyRev,
    targetDms: monthlyTarget?.target_dms ?? fallbackMonthlyDms,
    targetPolicies: monthlyTarget?.target_policies ?? 0,
    targetRepairs: monthlyTarget?.target_repairs ?? 0,
  };
}

export function computeAnnualProgress(
  year: number,
  outcomes: ChannelOutcome[],
  plan: AnnualPlan | null
): AnnualProgress {
  const yearPrefix = `${year}-`;
  const yearOutcomes = outcomes.filter((o) => o.outcome_date.startsWith(yearPrefix));

  const revenue = yearOutcomes.reduce((sum, o) => sum + (o.amount || 0), 0);
  const policiesOrClientsCount = yearOutcomes.reduce((sum, o) => {
    if (o.service_type === 'poliza_cnc') {
      return sum + Math.max(1, o.machines_count || 1);
    }
    return sum + 1;
  }, 0);

  const targetRevenue = plan?.target_revenue ?? 0;
  const targetClients = plan?.target_clients ?? 200;
  const rawPct = safePct(revenue, targetRevenue);
  const progressPct = rawPct === null ? 0 : Math.min(100, rawPct);

  return {
    year,
    revenue,
    targetRevenue,
    progressPct,
    policiesOrClientsCount,
    targetClients,
  };
}

export function computeReturnRates(
  logs: DailyActivityLog[],
  outcomes: ChannelOutcome[]
): ReturnRates {
  const visits = logs.reduce((s, l) => s + (l.visits_count || 0), 0);
  const visitsDm = logs.reduce((s, l) => s + (l.visits_dm_count || 0), 0);
  const videosPub = logs.reduce((s, l) => s + (l.videos_published || 0), 0);
  const videosRep = logs.reduce((s, l) => s + (l.videos_replies || 0), 0);
  const msgSent = logs.reduce((s, l) => s + (l.messages_sent || 0), 0);
  const msgRep = logs.reduce((s, l) => s + (l.messages_replies || 0), 0);
  const totalDms = logs.reduce((s, l) => s + (l.total_dm_passed_crm || 0), 0);

  const outcomesCount = outcomes.length;
  const totalRevenue = outcomes.reduce((s, o) => s + (o.amount || 0), 0);

  return {
    visitToDmPct: safePct(visitsDm, visits),
    videoToReplyAvg: safeDivide(videosRep, videosPub),
    messageReplyPct: safePct(msgRep, msgSent),
    dmToClosePct: safePct(outcomesCount, totalDms),
    avgTicket: safeDivide(totalRevenue, outcomesCount),
  };
}

export function computeChannelSummaries(outcomes: ChannelOutcome[]): {
  summaries: ChannelSummary[];
  fastestChannel: ChannelSummary | null;
  highestAmountChannel: ChannelSummary | null;
} {
  const channels: ChannelId[] = [
    'visitas',
    'mensajes',
    'promociones',
    'redes_videos',
    'web_google',
    'referido',
  ];

  const summaries: ChannelSummary[] = channels.map((ch) => {
    const items = outcomes.filter((o) => o.channel === ch);
    const totalRevenue = items.reduce((s, o) => s + (o.amount || 0), 0);
    const totalDays = items.reduce((s, o) => s + (o.estimated_days || 0), 0);
    return {
      channel: ch,
      label: CHANNEL_LABELS[ch],
      outcomesCount: items.length,
      totalRevenue,
      avgTicket: safeDivide(totalRevenue, items.length),
      avgDays: safeDivide(totalDays, items.length),
    };
  });

  const activeChannels = summaries.filter((s) => s.outcomesCount > 0);

  const fastestChannel =
    activeChannels.length === 0
      ? null
      : [...activeChannels].sort((a, b) => {
          const daysA = a.avgDays ?? Number.POSITIVE_INFINITY;
          const daysB = b.avgDays ?? Number.POSITIVE_INFINITY;
          if (daysA !== daysB) return daysA - daysB;
          return b.outcomesCount - a.outcomesCount;
        })[0];

  const highestAmountChannel =
    activeChannels.length === 0
      ? null
      : [...activeChannels].sort((a, b) => {
          if (b.totalRevenue !== a.totalRevenue) return b.totalRevenue - a.totalRevenue;
          return (b.avgTicket ?? 0) - (a.avgTicket ?? 0);
        })[0];

  return { summaries, fastestChannel, highestAmountChannel };
}

function getRatioSemaphore(actual: number, target: number | null): SemaphoreStatus {
  if (target === null || target <= 0) {
    return actual >= 2 ? 'green' : actual >= 1 ? 'yellow' : 'red';
  }
  const ratio = actual / target;
  if (ratio >= 0.8) return 'green';
  if (ratio >= 0.45) return 'yellow';
  return 'red';
}

export function computeAreaStatuses(
  monthLogs: DailyActivityLog[],
  weekly: WeeklyProgress,
  plan: AnnualPlan | null,
  activePromoName: string
): AreaStatus[] {
  const mVisits = monthLogs.reduce((s, l) => s + (l.visits_count || 0), 0);
  const mMessages = monthLogs.reduce((s, l) => s + (l.messages_sent || 0), 0);
  const mVideos = monthLogs.reduce((s, l) => s + (l.videos_published || 0), 0);
  const mPromos = monthLogs.reduce((s, l) => s + (l.promos_leads || 0), 0);
  const mWeb = monthLogs.reduce((s, l) => s + (l.web_leads || 0), 0);

  const tVisitsW = plan?.weekly_target_visits ?? null;
  const tMessagesW = plan?.weekly_target_messages ?? null;
  const tVideosW = plan?.weekly_target_videos ?? null;

  const tVisitsM = tVisitsW ? Math.round(tVisitsW * 4) : null;
  const tMessagesM = tMessagesW ? Math.round(tMessagesW * 4) : null;
  const tVideosM = tVideosW ? Math.round(tVideosW * 4) : null;

  return [
    {
      area: 'visitas',
      label: 'Visitas en planta',
      actualMonthly: mVisits,
      targetMonthly: tVisitsM,
      actualWeekly: weekly.visits,
      targetWeekly: tVisitsW,
      status: getRatioSemaphore(weekly.visits, tVisitsW),
      hint: tVisitsW ? `Semana: ${weekly.visits}/${tVisitsW} visitas` : `${mVisits} visitas en el mes`,
    },
    {
      area: 'mensajes',
      label: 'Mensajes y llamadas',
      actualMonthly: mMessages,
      targetMonthly: tMessagesM,
      actualWeekly: weekly.messagesSent,
      targetWeekly: tMessagesW,
      status: getRatioSemaphore(weekly.messagesSent, tMessagesW),
      hint: tMessagesW
        ? `Semana: ${weekly.messagesSent}/${tMessagesW} envíos`
        : `${mMessages} envíos en el mes`,
    },
    {
      area: 'promociones',
      label: 'Promociones',
      actualMonthly: mPromos,
      targetMonthly: null,
      actualWeekly: weekly.promosLeads,
      targetWeekly: null,
      status: getRatioSemaphore(mPromos, null),
      hint: activePromoName
        ? `Promo activa: "${activePromoName}" (${mPromos} consultas/mes)`
        : `${mPromos} consultas este mes`,
    },
    {
      area: 'redes_videos',
      label: 'Redes / Videos',
      actualMonthly: mVideos,
      targetMonthly: tVideosM,
      actualWeekly: weekly.videosPublished,
      targetWeekly: tVideosW,
      status: getRatioSemaphore(weekly.videosPublished, tVideosW),
      hint: tVideosW
        ? `Semana: ${weekly.videosPublished}/${tVideosW} piezas`
        : `${mVideos} piezas en el mes`,
    },
    {
      area: 'web_google',
      label: 'Web / Google',
      actualMonthly: mWeb,
      targetMonthly: null,
      actualWeekly: weekly.webLeads,
      targetWeekly: null,
      status: getRatioSemaphore(mWeb, null),
      hint: `${mWeb} consultas entrantes este mes`,
    },
  ];
}

export function calculateReversePlan(params: {
  monthlyRevenueTarget: number;
  avgPolicyValue: number;
  avgRepairTicket: number;
  recurringMixPct: number;
  estVisitToDmPct: number;
  estDmToClosePct: number;
}): ReversePlanResult {
  const monthlyRev = Math.max(0, params.monthlyRevenueTarget || 0);
  const mix = Math.min(100, Math.max(0, params.recurringMixPct || 0)) / 100;
  const policyVal = Math.max(1, params.avgPolicyValue || 10000);
  const repairVal = Math.max(1, params.avgRepairTicket || 2500);

  const recurringRev = monthlyRev * mix;
  const repairRev = monthlyRev - recurringRev;

  const policiesPerMonth = recurringRev > 0 ? Math.ceil(recurringRev / policyVal) : 0;
  const repairsPerMonth = repairRev > 0 ? Math.ceil(repairRev / repairVal) : 0;
  const closesPerMonth = policiesPerMonth + repairsPerMonth;

  const dmToCloseRate = Math.max(1, params.estDmToClosePct || 25) / 100;
  const visitToDmRate = Math.max(1, params.estVisitToDmPct || 35) / 100;

  const dmsPerMonth = closesPerMonth > 0 ? Math.ceil(closesPerMonth / dmToCloseRate) : 0;
  const dmsPerWeek = dmsPerMonth > 0 ? Math.ceil(dmsPerMonth / 4.33) : 0;

  // Assume ~60% of weekly DMs come from field visits and ~40% from messages/videos/inbound
  const visitDrivenDms = dmsPerWeek * 0.6;
  const msgDrivenDms = dmsPerWeek * 0.4;

  const suggestedWeeklyVisits =
    visitDrivenDms > 0 ? Math.ceil(visitDrivenDms / visitToDmRate) : 0;
  const suggestedWeeklyMessages = msgDrivenDms > 0 ? Math.ceil(msgDrivenDms * 8) : 0;
  const suggestedWeeklyVideos = dmsPerWeek > 0 ? Math.max(2, Math.ceil(dmsPerWeek / 4)) : 0;

  return {
    policiesPerMonth,
    repairsPerMonth,
    closesPerMonth,
    dmsPerMonth,
    dmsPerWeek,
    suggestedWeeklyVisits,
    suggestedWeeklyMessages,
    suggestedWeeklyVideos,
  };
}

/**
 * Generates 12 stepped monthly targets ramping toward a peak monthly target (e.g. $1,000,000/mes)
 * while respecting the annual plan assumptions.
 */
export function generateSteppedMonthlyTargets(params: {
  year: number;
  peakMonthlyRevenue: number;
  avgPolicyValue: number;
  avgRepairTicket: number;
  recurringMixPct: number;
  estDmToClosePct: number;
}): Array<{
  year_month: string;
  target_revenue: number;
  target_dms: number;
  target_policies: number;
  target_repairs: number;
}> {
  // Progressive quarterly ramp: Q1 25%, Q2 50%, Q3 75%, Q4 100% of peakMonthlyRevenue
  const weights = [0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95, 1.0];

  return weights.map((w, idx) => {
    const monthStr = String(idx + 1).padStart(2, '0');
    const targetRevenue = Math.round((params.peakMonthlyRevenue * w) / 1000) * 1000;
    const revPlan = calculateReversePlan({
      monthlyRevenueTarget: targetRevenue,
      avgPolicyValue: params.avgPolicyValue,
      avgRepairTicket: params.avgRepairTicket,
      recurringMixPct: params.recurringMixPct,
      estVisitToDmPct: 35,
      estDmToClosePct: params.estDmToClosePct,
    });

    return {
      year_month: `${params.year}-${monthStr}`,
      target_revenue: targetRevenue,
      target_dms: revPlan.dmsPerMonth,
      target_policies: revPlan.policiesPerMonth,
      target_repairs: revPlan.repairsPerMonth,
    };
  });
}
