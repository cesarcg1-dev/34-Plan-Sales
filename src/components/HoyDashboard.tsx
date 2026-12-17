import {
  AlertCircle,
  CheckCircle2,
  ClipboardPlus,
  DollarSign,
  Factory,
  Globe,
  Megaphone,
  MessageSquare,
  Target,
  UserCheck,
  Video,
} from 'lucide-react';
import {
  computeAnnualProgress,
  computeMonthlyProgress,
  computeSmartWeeklyReminder,
  computeWeeklyProgress,
  formatCurrency,
  formatPct,
  formatYearMonthEs,
  getYearMonthStr,
  safePct,
} from '../lib/compass';
import type {
  AnnualPlan,
  AppSettings,
  ChannelOutcome,
  DailyActivityLog,
  MonthlyTarget,
} from '../types/compass';

interface HoyDashboardProps {
  year: number;
  plan: AnnualPlan | null;
  monthlyTargets: MonthlyTarget[];
  logs: DailyActivityLog[];
  outcomes: ChannelOutcome[];
  settings: AppSettings | null;
  onOpenCheckin: () => void;
  onOpenOutcome: () => void;
}

function ProgressBar({
  pct,
  barClass = 'bg-amber-500',
  heightClass = 'h-2',
}: {
  pct: number;
  barClass?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className={`w-full bg-slate-200 rounded-full overflow-hidden ${heightClass}`}>
      <div
        className={`${heightClass} ${barClass} rounded-full transition-all duration-300`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function HoyDashboard({
  year,
  plan,
  monthlyTargets,
  logs,
  outcomes,
  settings,
  onOpenCheckin,
  onOpenOutcome,
}: HoyDashboardProps) {
  const currency = settings?.currency_symbol || '$';
  const currentYm = getYearMonthStr();
  const currentMonthTarget =
    monthlyTargets.find((m) => m.year_month === currentYm) ?? null;

  const weekly = computeWeeklyProgress(logs);
  const monthly = computeMonthlyProgress(
    currentYm,
    logs,
    outcomes,
    currentMonthTarget,
    plan
  );
  const annual = computeAnnualProgress(year, outcomes, plan);
  const reminder = computeSmartWeeklyReminder(weekly, plan);

  const weeklyDoneAll =
    plan !== null &&
    weekly.visits >= plan.weekly_target_visits &&
    weekly.messagesSent >= plan.weekly_target_messages &&
    weekly.videosPublished >= plan.weekly_target_videos &&
    weekly.totalDms >= plan.weekly_target_dms;

  const monthRevPct = safePct(monthly.revenue, monthly.targetRevenue) ?? 0;

  const weeklyRows = [
    {
      label: 'Visitas en planta',
      actual: weekly.visits,
      target: plan?.weekly_target_visits ?? 0,
      icon: Factory,
      color: 'bg-sky-500',
      sub: `${weekly.visitsDm} tomadores de decisión`,
    },
    {
      label: 'Mensajes / Llamadas',
      actual: weekly.messagesSent,
      target: plan?.weekly_target_messages ?? 0,
      icon: MessageSquare,
      color: 'bg-indigo-500',
      sub: `${weekly.messagesReplies} respuestas`,
    },
    {
      label: 'Videos / Redes',
      actual: weekly.videosPublished,
      target: plan?.weekly_target_videos ?? 0,
      icon: Video,
      color: 'bg-violet-500',
      sub: `${weekly.videosReplies} respuestas o DMs`,
    },
    {
      label: 'Tomadores de Decisión (CRM)',
      actual: weekly.totalDms,
      target: plan?.weekly_target_dms ?? 0,
      icon: UserCheck,
      color: 'bg-emerald-500',
      sub: 'Hito de entrega al CRM',
    },
  ];

  return (
    <div className="space-y-3 pb-4">
      {/* 1. Recordatorio inteligente superior */}
      <div
        className={`rounded-2xl px-4 py-3 border flex items-start gap-2.5 ${
          weeklyDoneAll
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-amber-50 border-amber-200 text-amber-950'
        }`}
      >
        {weeklyDoneAll ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        )}
        <p className="text-sm font-medium leading-snug">{reminder}</p>
      </div>

      {/* 2. Tarjeta Pequeña — Meta Anual */}
      <section className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Meta Anual {year}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-600 tabular-nums">
            {annual.policiesOrClientsCount} / {annual.targetClients} clientes
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <div className="text-sm font-bold text-slate-900 tabular-nums">
            {formatCurrency(annual.revenue, currency)}{' '}
            <span className="text-xs font-normal text-slate-500">
              / {formatCurrency(annual.targetRevenue, currency)}
            </span>
          </div>
          <span className="text-xs font-bold text-slate-700 tabular-nums">
            {formatPct(safePct(annual.revenue, annual.targetRevenue), 0)}
          </span>
        </div>
        <div className="mt-1.5">
          <ProgressBar pct={annual.progressPct} barClass="bg-slate-800" heightClass="h-1.5" />
        </div>
      </section>

      {/* 3. Tarjeta Mediana — Meta Mensual */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Meta Mensual · {formatYearMonthEs(currentYm)}
          </h2>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 tabular-nums">
            {monthly.totalDms} / {monthly.targetDms} contactos
          </span>
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-2">
          <div className="text-lg font-extrabold text-slate-900 tabular-nums">
            {formatCurrency(monthly.revenue, currency)}
            <span className="text-xs font-medium text-slate-500 ml-1.5">
              / {formatCurrency(monthly.targetRevenue, currency)}
            </span>
          </div>
          <span className="text-sm font-bold text-amber-600 tabular-nums">
            {formatPct(safePct(monthly.revenue, monthly.targetRevenue), 0)}
          </span>
        </div>

        <div className="mt-2">
          <ProgressBar pct={monthRevPct} barClass="bg-amber-500" heightClass="h-2" />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
            <div className="text-slate-500 font-medium">Pólizas CNC (Recurrente)</div>
            <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
              {formatCurrency(monthly.recurringRevenue, currency)} · {monthly.policiesCount}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-2">
            <div className="text-slate-500 font-medium">Reparaciones (Único)</div>
            <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
              {formatCurrency(monthly.repairRevenue, currency)} · {monthly.repairsCount}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Tarjeta Grande (Protagonista) — Meta Semanal */}
      <section className="rounded-2xl bg-slate-900 text-white border border-slate-800 p-4 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Foco de la Semana (Lun–Dom)
            </span>
            <h2 className="text-base font-bold text-white mt-0.5">
              Meta Semanal por Canal
            </h2>
          </div>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {weekly.weekStart.slice(5)} al {weekly.weekEnd.slice(5)}
          </span>
        </div>

        <div className="mt-4 space-y-3.5">
          {weeklyRows.map((row) => {
            const Icon = row.icon;
            const pct = safePct(row.actual, row.target) ?? 0;
            const done = row.target > 0 && row.actual >= row.target;
            return (
              <div key={row.label}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <div className="flex items-center gap-2 font-semibold text-slate-100">
                    <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{row.label}</span>
                  </div>
                  <span
                    className={`font-bold tabular-nums ${
                      done ? 'text-emerald-400' : 'text-white'
                    }`}
                  >
                    {row.actual} / {row.target || '—'}
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      done ? 'bg-emerald-500' : row.color
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{row.sub}</div>
              </div>
            );
          })}
        </div>

        {/* Inbound channels compact summary (Promociones & Web/Google) */}
        <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-slate-800/70 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 font-medium">
              <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Promociones</span>
            </div>
            <div className="text-sm font-bold text-white mt-0.5 tabular-nums">
              {weekly.promosLeads} consultas
            </div>
            {settings?.active_promo_name && (
              <div className="text-[10px] text-amber-300/90 truncate">
                {settings.active_promo_name}
              </div>
            )}
          </div>
          <div className="rounded-xl bg-slate-800/70 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 font-medium">
              <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Web / Google</span>
            </div>
            <div className="text-sm font-bold text-white mt-0.5 tabular-nums">
              {weekly.webLeads} consultas
            </div>
            <div className="text-[10px] text-slate-400">Tráfico entrante</div>
          </div>
        </div>
      </section>

      {/* 5. Accesos directos fijos / visibles (CTAs) */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={onOpenCheckin}
          className="min-h-[48px] rounded-2xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-bold text-xs px-3 py-2.5 flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
        >
          <ClipboardPlus className="w-4 h-4 shrink-0" />
          <span>Registrar ayer</span>
        </button>
        <button
          type="button"
          onClick={onOpenOutcome}
          className="min-h-[48px] rounded-2xl bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white border border-slate-700 font-bold text-xs px-3 py-2.5 flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
        >
          <DollarSign className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Registrar resultado</span>
        </button>
      </div>
    </div>
  );
}
