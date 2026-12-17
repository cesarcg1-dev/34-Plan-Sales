export type ChannelId =
  | 'visitas'
  | 'mensajes'
  | 'promociones'
  | 'redes_videos'
  | 'web_google'
  | 'referido';

export type ServiceType = 'poliza_cnc' | 'reparacion_unica';

export type SpeedBucket = '0_1d' | '2_7d' | '8_30d' | '30plus_d';

export interface AnnualPlan {
  id: string;
  owner: string;
  year: number;
  target_revenue: number;
  target_clients: number;
  avg_repair_ticket: number;
  avg_policy_value: number;
  recurring_mix_pct: number;
  est_visit_to_dm_pct: number;
  est_dm_to_close_pct: number;
  weekly_target_visits: number;
  weekly_target_messages: number;
  weekly_target_videos: number;
  weekly_target_dms: number;
}

export interface MonthlyTarget {
  id: string;
  owner: string;
  plan: string;
  year_month: string; // YYYY-MM
  target_revenue: number;
  target_dms: number;
  target_policies: number;
  target_repairs: number;
}

export interface DailyActivityLog {
  id: string;
  owner: string;
  log_date: string; // YYYY-MM-DD
  visits_count: number;
  visits_dm_count: number;
  messages_sent: number;
  messages_replies: number;
  promos_leads: number;
  promo_tag: string;
  videos_published: number;
  videos_replies: number;
  web_leads: number;
  total_dm_passed_crm: number;
}

export interface ChannelOutcome {
  id: string;
  owner: string;
  outcome_date: string; // YYYY-MM-DD
  channel: ChannelId;
  service_type: ServiceType;
  amount: number;
  machines_count: number;
  speed_bucket: SpeedBucket;
  estimated_days: number;
  promo_tag: string;
}

export interface AppSettings {
  id: string;
  owner: string;
  currency_symbol: string;
  active_promo_name: string;
  last_manual_backup_at: string;
}

export interface WeeklyProgress {
  weekStart: string;
  weekEnd: string;
  visits: number;
  visitsDm: number;
  messagesSent: number;
  messagesReplies: number;
  promosLeads: number;
  videosPublished: number;
  videosReplies: number;
  webLeads: number;
  totalDms: number;
}

export interface MonthlyProgress {
  yearMonth: string;
  revenue: number;
  recurringRevenue: number;
  repairRevenue: number;
  policiesCount: number;
  repairsCount: number;
  totalDms: number;
  targetRevenue: number;
  targetDms: number;
  targetPolicies: number;
  targetRepairs: number;
}

export interface AnnualProgress {
  year: number;
  revenue: number;
  targetRevenue: number;
  progressPct: number;
  policiesOrClientsCount: number;
  targetClients: number;
}

export interface ReturnRates {
  visitToDmPct: number | null;
  videoToReplyAvg: number | null;
  messageReplyPct: number | null;
  dmToClosePct: number | null;
  avgTicket: number | null;
}

export interface ChannelSummary {
  channel: ChannelId;
  label: string;
  outcomesCount: number;
  totalRevenue: number;
  avgTicket: number | null;
  avgDays: number | null;
}

export type SemaphoreStatus = 'green' | 'yellow' | 'red';

export interface AreaStatus {
  area: 'visitas' | 'mensajes' | 'promociones' | 'redes_videos' | 'web_google';
  label: string;
  actualMonthly: number;
  targetMonthly: number | null;
  actualWeekly: number;
  targetWeekly: number | null;
  status: SemaphoreStatus;
  hint: string;
}

export interface ReversePlanResult {
  policiesPerMonth: number;
  repairsPerMonth: number;
  closesPerMonth: number;
  dmsPerMonth: number;
  dmsPerWeek: number;
  suggestedWeeklyVisits: number;
  suggestedWeeklyMessages: number;
  suggestedWeeklyVideos: number;
}
