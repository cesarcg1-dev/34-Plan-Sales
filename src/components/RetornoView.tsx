import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, DollarSign, Trash2, Zap } from 'lucide-react';
import { deleteChannelOutcome } from '../lib/api';
import {
  CHANNEL_LABELS,
  computeAreaStatuses,
  computeChannelSummaries,
  computeReturnRates,
  computeWeeklyProgress,
  formatCurrency,
  formatNumber,
  formatPct,
  formatYearMonthEs,
  getYearMonthStr,
  MONTH_NAMES_ES,
  SPEED_BUCKET_LABELS,
} from '../lib/compass';
import type {
  AnnualPlan,
  AppSettings,
  ChannelOutcome,
  DailyActivityLog,
  SemaphoreStatus,
} from '../types/compass';

interface RetornoViewProps {
  year: number;
  plan: AnnualPlan | null;
  logs: DailyActivityLog[];
  outcomes: ChannelOutcome[];
  settings: AppSettings | null;
  onRefresh: () => Promise<void>;
}

const SEMAPHORE_STYLES: Record<SemaphoreStatus, { dot: string; badge: string; text: string }> = {
  green: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    text: 'En ritmo',
  },
  yellow: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    text: 'Atención',
  },
  red: {
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    text: 'Rezagado',
  },
};

export function RetornoView({
  year,
  plan,
  logs,
  outcomes,
  settings,
  onRefresh,
}: RetornoViewProps) {
  const currency = settings?.currency_symbol || '$';
  const defaultYm = getYearMonthStr();
  const [selectedYm, setSelectedYm] = useState(
    defaultYm.startsWith(`${year}-`) ? defaultYm : `${year}-01`
  );
  const [rankingScope, setRankingScope] = useState<'month' | 'year'>('month');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const monthOptions = useMemo(
    () =>
      MONTH_NAMES_ES.map((label, idx) => ({
        ym: `${year}-${String(idx + 1).padStart(2, '0')}`,
        label: `${label} ${year}`,
      })),
    [year]
  );

  const monthLogs = useMemo(
    () => logs.filter((l) => l.log_date.startsWith(selectedYm)),
    [logs, selectedYm]
  );

  const monthOutcomes = useMemo(
    () => outcomes.filter((o) => o.outcome_date.startsWith(selectedYm)),
    [outcomes, selectedYm]
  );

  const yearOutcomes = useMemo(
    () => outcomes.filter((o) => o.outcome_date.startsWith(`${year}-`)),
    [outcomes, year]
  );

  const rates = useMemo(
    () => computeReturnRates(monthLogs, monthOutcomes),
    [monthLogs, monthOutcomes]
  );

  const { summaries, fastestChannel, highestAmountChannel } = useMemo(
    () => computeChannelSummaries(rankingScope === 'month' ? monthOutcomes : yearOutcomes),
    [rankingScope, monthOutcomes, yearOutcomes]
  );

  const weekly = useMemo(() => computeWeeklyProgress(logs), [logs]);
  const areas = useMemo(
    () =>
      computeAreaStatuses(
        monthLogs,
        weekly,
        plan,
        settings?.active_promo_name || ''
      ),
    [monthLogs, weekly, plan, settings?.active_promo_name]
  );

  function shiftMonth(delta: number) {
    const idx = monthOptions.findIndex((m) => m.ym === selectedYm);
    if (idx < 0) return;
    const nextIdx = Math.min(11, Math.max(0, idx + delta));
    setSelectedYm(monthOptions[nextIdx].ym);
  }

  async function handleDeleteOutcome(id: string) {
    setDeletingId(id);
    try {
      await deleteChannelOutcome(id);
      await onRefresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      {/* Month selector */}
      <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl p-2 shadow-xs">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
          aria-label="Mes anterior"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <select
          value={selectedYm}
          onChange={(e) => setSelectedYm(e.target.value)}
          className="flex-1 min-h-[44px] text-center font-bold text-sm text-slate-900 bg-transparent focus:outline-none cursor-pointer"
          aria-label="Seleccionar mes"
        >
          {monthOptions.map((opt) => (
            <option key={opt.ym} value={opt.ym}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => shiftMonth(1)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
          aria-label="Mes siguiente"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Ganadores: Más rápido vs Mayor monto */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Ganadores por Canal
          </h2>
          <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setRankingScope('month')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                rankingScope === 'month' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {formatYearMonthEs(selectedYm)}
            </button>
            <button
              type="button"
              onClick={() => setRankingScope('year')}
              className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                rankingScope === 'year' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Acumulado {year}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <Zap className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Más rápido</span>
            </div>
            {fastestChannel ? (
              <>
                <div className="text-sm font-extrabold text-slate-900 mt-1.5 leading-tight">
                  {fastestChannel.label}
                </div>
                <div className="text-xs text-amber-900 mt-1 tabular-nums">
                  {formatNumber(fastestChannel.avgDays, 1)} días prom. ({fastestChannel.outcomesCount}{' '}
                  {fastestChannel.outcomesCount === 1 ? 'cierre' : 'cierres'})
                </div>
              </>
            ) : (
              <div className="text-xs text-amber-800/70 mt-2">
                — Sin cierres registrados
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <DollarSign className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Mayor monto</span>
            </div>
            {highestAmountChannel ? (
              <>
                <div className="text-sm font-extrabold text-slate-900 mt-1.5 leading-tight">
                  {highestAmountChannel.label}
                </div>
                <div className="text-xs text-emerald-900 mt-1 tabular-nums">
                  {formatCurrency(highestAmountChannel.totalRevenue, currency)} total · prom{' '}
                  {formatCurrency(highestAmountChannel.avgTicket, currency)}
                </div>
              </>
            ) : (
              <div className="text-xs text-emerald-800/70 mt-2">
                — Sin cierres registrados
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tasas de Retorno Mensuales */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Tasas de Retorno · {formatYearMonthEs(selectedYm)}
        </h2>
        <div className="divide-y divide-slate-100 text-xs">
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Visitas → Tomador de Decisión</span>
            <span className="font-extrabold text-slate-900 tabular-nums">
              {formatPct(rates.visitToDmPct)}
            </span>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Videos publicados → Respuestas prom.</span>
            <span className="font-extrabold text-slate-900 tabular-nums">
              {formatNumber(rates.videoToReplyAvg)}
            </span>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Mensajes enviados → Tasa de respuesta</span>
            <span className="font-extrabold text-slate-900 tabular-nums">
              {formatPct(rates.messageReplyPct)}
            </span>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Contactos Totales → Cierres registrados</span>
            <span className="font-extrabold text-slate-900 tabular-nums">
              {formatPct(rates.dmToClosePct)}
            </span>
          </div>
          <div className="py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Ticket promedio real</span>
            <span className="font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(rates.avgTicket, currency)}
            </span>
          </div>
        </div>
      </section>

      {/* Comparativa por Canal */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Comparativa por Canal ({rankingScope === 'month' ? formatYearMonthEs(selectedYm) : year})
        </h2>
        <div className="space-y-2">
          {summaries.map((s) => (
            <div
              key={s.channel}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs"
            >
              <div>
                <div className="font-bold text-slate-900">{s.label}</div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {s.outcomesCount} {s.outcomesCount === 1 ? 'cierre' : 'cierres'} · Vel. prom:{' '}
                  {s.avgDays !== null ? `${formatNumber(s.avgDays, 1)}d` : '—'}
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="font-extrabold text-slate-900">
                  {s.outcomesCount > 0 ? formatCurrency(s.totalRevenue, currency) : '—'}
                </div>
                <div className="text-[11px] text-slate-500">
                  Ticket: {formatCurrency(s.avgTicket, currency)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Semáforo por Área */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Puntos a Revisar por Área
        </h2>
        <div className="space-y-2">
          {areas.map((area) => {
            const st = SEMAPHORE_STYLES[area.status];
            return (
              <div
                key={area.area}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">{area.label}</div>
                  <div className="text-[11px] text-slate-500 truncate">{area.hint}</div>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${st.badge}`}
                >
                  <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                  {st.text}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Resultados recientes del mes (sin nombres de clientes) */}
      {monthOutcomes.length > 0 && (
        <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Resultados registrados en {formatYearMonthEs(selectedYm)}
          </h2>
          <div className="divide-y divide-slate-100">
            {monthOutcomes.map((item) => (
              <div
                key={item.id}
                className="py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900">
                    {CHANNEL_LABELS[item.channel]} ·{' '}
                    {item.service_type === 'poliza_cnc'
                      ? `Póliza (${item.machines_count || 1} máq)`
                      : 'Reparación'}
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {item.outcome_date} · {SPEED_BUCKET_LABELS[item.speed_bucket].short}
                    {item.promo_tag ? ` · ${item.promo_tag}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {formatCurrency(item.amount, currency)}
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === item.id}
                    onClick={() => handleDeleteOutcome(item.id)}
                    className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                    aria-label="Eliminar resultado"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
