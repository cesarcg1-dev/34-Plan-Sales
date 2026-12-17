import { useEffect, useMemo, useState } from 'react';
import { Calculator, Check, Sparkles } from 'lucide-react';
import { saveAnnualPlan, upsertMonthlyTargets } from '../lib/api';
import {
  calculateReversePlan,
  formatCurrency,
  formatYearMonthEs,
  generateSteppedMonthlyTargets,
  MONTH_NAMES_ES,
} from '../lib/compass';
import type { AnnualPlan, AppSettings, MonthlyTarget } from '../types/compass';

interface PlanViewProps {
  year: number;
  plan: AnnualPlan | null;
  monthlyTargets: MonthlyTarget[];
  settings: AppSettings | null;
  onSaved: () => Promise<void>;
}

interface EditableMonth {
  id?: string;
  year_month: string;
  target_revenue: number;
  target_dms: number;
  target_policies: number;
  target_repairs: number;
}

export function PlanView({
  year,
  plan,
  monthlyTargets,
  settings,
  onSaved,
}: PlanViewProps) {
  const currency = settings?.currency_symbol || '$';

  const [targetRevenue, setTargetRevenue] = useState(plan?.target_revenue ?? 6600000);
  const [targetClients, setTargetClients] = useState(plan?.target_clients ?? 200);
  const [avgRepairTicket, setAvgRepairTicket] = useState(plan?.avg_repair_ticket ?? 2500);
  const [avgPolicyValue, setAvgPolicyValue] = useState(plan?.avg_policy_value ?? 10000);
  const [recurringMixPct, setRecurringMixPct] = useState(plan?.recurring_mix_pct ?? 70);
  const [estVisitToDmPct, setEstVisitToDmPct] = useState(plan?.est_visit_to_dm_pct ?? 35);
  const [estDmToClosePct, setEstDmToClosePct] = useState(plan?.est_dm_to_close_pct ?? 25);

  const [weeklyVisits, setWeeklyVisits] = useState(plan?.weekly_target_visits ?? 15);
  const [weeklyMessages, setWeeklyMessages] = useState(plan?.weekly_target_messages ?? 40);
  const [weeklyVideos, setWeeklyVideos] = useState(plan?.weekly_target_videos ?? 3);
  const [weeklyDms, setWeeklyDms] = useState(plan?.weekly_target_dms ?? 8);

  const [simMonthlyRevenue, setSimMonthlyRevenue] = useState(1000000);
  const [peakMonthly, setPeakMonthly] = useState(1000000);
  const [months, setMonths] = useState<EditableMonth[]>([]);

  const [savingPlan, setSavingPlan] = useState(false);
  const [savingMonths, setSavingMonths] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!plan) return;
    setTargetRevenue(plan.target_revenue);
    setTargetClients(plan.target_clients);
    setAvgRepairTicket(plan.avg_repair_ticket);
    setAvgPolicyValue(plan.avg_policy_value);
    setRecurringMixPct(plan.recurring_mix_pct);
    setEstVisitToDmPct(plan.est_visit_to_dm_pct);
    setEstDmToClosePct(plan.est_dm_to_close_pct);
    setWeeklyVisits(plan.weekly_target_visits);
    setWeeklyMessages(plan.weekly_target_messages);
    setWeeklyVideos(plan.weekly_target_videos);
    setWeeklyDms(plan.weekly_target_dms);
  }, [plan]);

  useEffect(() => {
    const built: EditableMonth[] = MONTH_NAMES_ES.map((_, idx) => {
      const ym = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const existing = monthlyTargets.find((m) => m.year_month === ym);
      return {
        id: existing?.id,
        year_month: ym,
        target_revenue: existing?.target_revenue ?? Math.round(targetRevenue / 12),
        target_dms: existing?.target_dms ?? 0,
        target_policies: existing?.target_policies ?? 0,
        target_repairs: existing?.target_repairs ?? 0,
      };
    });
    setMonths(built);
  }, [year, monthlyTargets, targetRevenue]);

  const simResult = useMemo(
    () =>
      calculateReversePlan({
        monthlyRevenueTarget: simMonthlyRevenue,
        avgPolicyValue,
        avgRepairTicket,
        recurringMixPct,
        estVisitToDmPct,
        estDmToClosePct,
      }),
    [
      simMonthlyRevenue,
      avgPolicyValue,
      avgRepairTicket,
      recurringMixPct,
      estVisitToDmPct,
      estDmToClosePct,
    ]
  );

  function applySuggestedWeekly() {
    setWeeklyVisits(simResult.suggestedWeeklyVisits);
    setWeeklyMessages(simResult.suggestedWeeklyMessages);
    setWeeklyVideos(simResult.suggestedWeeklyVideos);
    setWeeklyDms(simResult.dmsPerWeek);
    setFeedback('Metas semanales actualizadas con el simulador. Presiona "Guardar plan".');
  }

  function handleGenerateStepped() {
    const stepped = generateSteppedMonthlyTargets({
      year,
      peakMonthlyRevenue: peakMonthly,
      avgPolicyValue,
      avgRepairTicket,
      recurringMixPct,
      estDmToClosePct,
    });
    setMonths((prev) =>
      stepped.map((s) => {
        const existing = prev.find((p) => p.year_month === s.year_month);
        return {
          id: existing?.id,
          ...s,
        };
      })
    );
    const totalAnnual = stepped.reduce((sum, s) => sum + s.target_revenue, 0);
    setTargetRevenue(totalAnnual);
    setFeedback('Escalonado aplicado en la tabla mensual. Guarda plan y meses para confirmar.');
  }

  function handleGenerateUniform() {
    const monthlyRev = Math.round(targetRevenue / 12);
    const revPlan = calculateReversePlan({
      monthlyRevenueTarget: monthlyRev,
      avgPolicyValue,
      avgRepairTicket,
      recurringMixPct,
      estVisitToDmPct,
      estDmToClosePct,
    });
    setMonths((prev) =>
      prev.map((m) => ({
        ...m,
        target_revenue: monthlyRev,
        target_dms: revPlan.dmsPerMonth,
        target_policies: revPlan.policiesPerMonth,
        target_repairs: revPlan.repairsPerMonth,
      }))
    );
    setFeedback('Reparto uniforme aplicado. Presiona "Guardar meses".');
  }

  async function handleSavePlan() {
    setSavingPlan(true);
    setFeedback(null);
    try {
      await saveAnnualPlan({
        id: plan?.id,
        year,
        target_revenue: targetRevenue,
        target_clients: targetClients,
        avg_repair_ticket: avgRepairTicket,
        avg_policy_value: avgPolicyValue,
        recurring_mix_pct: recurringMixPct,
        est_visit_to_dm_pct: estVisitToDmPct,
        est_dm_to_close_pct: estDmToClosePct,
        weekly_target_visits: weeklyVisits,
        weekly_target_messages: weeklyMessages,
        weekly_target_videos: weeklyVideos,
        weekly_target_dms: weeklyDms,
      });
      await onSaved();
      setFeedback('Plan anual y metas semanales guardadas.');
    } finally {
      setSavingPlan(false);
    }
  }

  async function handleSaveMonths() {
    setSavingMonths(true);
    setFeedback(null);
    try {
      const savedPlan =
        plan ??
        (await saveAnnualPlan({
          year,
          target_revenue: targetRevenue,
          target_clients: targetClients,
          avg_repair_ticket: avgRepairTicket,
          avg_policy_value: avgPolicyValue,
          recurring_mix_pct: recurringMixPct,
          est_visit_to_dm_pct: estVisitToDmPct,
          est_dm_to_close_pct: estDmToClosePct,
          weekly_target_visits: weeklyVisits,
          weekly_target_messages: weeklyMessages,
          weekly_target_videos: weeklyVideos,
          weekly_target_dms: weeklyDms,
        }));
      await upsertMonthlyTargets(savedPlan.id, months);
      await onSaved();
      setFeedback('Metas mensuales guardadas correctamente.');
    } finally {
      setSavingMonths(false);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
          {feedback}
        </div>
      )}

      {/* 1. Simulador en Vivo */}
      <section className="rounded-2xl bg-slate-900 text-white p-4 space-y-3 shadow-md">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-bold">Simulador de Ingeniería Inversa</h2>
        </div>

        <label className="block">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>Simular meta mensual ({currency})</span>
            <strong className="text-amber-400 tabular-nums">
              {formatCurrency(simMonthlyRevenue, currency)}
            </strong>
          </div>
          <input
            type="range"
            min={100000}
            max={1200000}
            step={50000}
            value={simMonthlyRevenue}
            onChange={(e) => setSimMonthlyRevenue(Number(e.target.value))}
            className="w-full mt-2 accent-amber-500 cursor-pointer"
          />
        </label>

        <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 text-xs space-y-1.5">
          <div className="text-slate-300">
            Necesitas{' '}
            <strong className="text-white">
              {simResult.policiesPerMonth} pólizas + {simResult.repairsPerMonth} reparaciones
            </strong>{' '}
            ({simResult.closesPerMonth} cierres/mes)
          </div>
          <div className="text-amber-300 font-semibold">
            → {simResult.dmsPerMonth} tomadores de decisión/mes ({simResult.dmsPerWeek}/semana)
          </div>
          <div className="text-slate-300 pt-1">
            Ritmo sugerido:{' '}
            <strong className="text-white">
              {simResult.suggestedWeeklyVisits} visitas · {simResult.suggestedWeeklyMessages}{' '}
              mensajes · {simResult.suggestedWeeklyVideos} videos / semana
            </strong>
          </div>
        </div>

        <button
          type="button"
          onClick={applySuggestedWeekly}
          className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Aplicar metas semanales sugeridas</span>
        </button>
      </section>

      {/* 2. Metas Anuales, Supuestos y Semanales */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Plan Anual {year} y Parámetros
        </h2>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <label className="block">
            <span className="text-slate-600 font-medium">Meta anual ({currency})</span>
            <input
              type="number"
              value={targetRevenue}
              onChange={(e) => setTargetRevenue(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-slate-600 font-medium">Meta clientes/pólizas</span>
            <input
              type="number"
              value={targetClients}
              onChange={(e) => setTargetClients(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-slate-600 font-medium">Póliza anual/máq ({currency})</span>
            <input
              type="number"
              value={avgPolicyValue}
              onChange={(e) => setAvgPolicyValue(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-slate-600 font-medium">Ticket reparación ({currency})</span>
            <input
              type="number"
              value={avgRepairTicket}
              onChange={(e) => setAvgRepairTicket(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-slate-600 font-medium">Mezcla pólizas (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={recurringMixPct}
              onChange={(e) => setRecurringMixPct(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
            />
          </label>
          <label className="block">
            <span className="text-slate-600 font-medium">% Contacto → Cierre</span>
            <input
              type="number"
              min={1}
              max={100}
              value={estDmToClosePct}
              onChange={(e) => setEstDmToClosePct(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
            />
          </label>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <div className="text-xs font-bold text-slate-700 mb-2">
            Metas Semanales Activas (Tarjeta Grande)
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="block">
              <span className="text-slate-600">Visitas / semana</span>
              <input
                type="number"
                value={weeklyVisits}
                onChange={(e) => setWeeklyVisits(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-slate-600">Mensajes / semana</span>
              <input
                type="number"
                value={weeklyMessages}
                onChange={(e) => setWeeklyMessages(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-slate-600">Videos / semana</span>
              <input
                type="number"
                value={weeklyVideos}
                onChange={(e) => setWeeklyVideos(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
              />
            </label>
            <label className="block">
              <span className="text-slate-600">Tomadores decisión / sem</span>
              <input
                type="number"
                value={weeklyDms}
                onChange={(e) => setWeeklyDms(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          disabled={savingPlan}
          onClick={handleSavePlan}
          className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{savingPlan ? 'Guardando...' : 'Guardar plan anual y semanal'}</span>
        </button>
      </section>

      {/* 3. Metas Mensuales Escalonadas */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Metas Mensuales Escalonadas ({year})
        </h2>

        <div className="flex items-end gap-2">
          <label className="flex-1 text-xs">
            <span className="text-slate-600">Tope mensual objetivo ({currency})</span>
            <input
              type="number"
              step={50000}
              value={peakMonthly}
              onChange={(e) => setPeakMonthly(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold tabular-nums"
            />
          </label>
          <button
            type="button"
            onClick={handleGenerateStepped}
            className="min-h-[44px] px-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
          >
            Escalonar
          </button>
          <button
            type="button"
            onClick={handleGenerateUniform}
            className="min-h-[44px] px-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs shrink-0 cursor-pointer"
          >
            Uniforme
          </button>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {months.map((m, idx) => (
            <div
              key={m.year_month}
              className="grid grid-cols-12 gap-2 items-center rounded-xl bg-slate-50 border border-slate-200/70 px-2.5 py-2 text-xs"
            >
              <div className="col-span-3 font-bold text-slate-800">
                {formatYearMonthEs(m.year_month)}
              </div>
              <div className="col-span-5">
                <input
                  type="number"
                  step={5000}
                  value={m.target_revenue}
                  onChange={(e) => {
                    const rev = Number(e.target.value);
                    const calc = calculateReversePlan({
                      monthlyRevenueTarget: rev,
                      avgPolicyValue,
                      avgRepairTicket,
                      recurringMixPct,
                      estVisitToDmPct,
                      estDmToClosePct,
                    });
                    setMonths((prev) =>
                      prev.map((row, rIdx) =>
                        rIdx === idx
                          ? {
                              ...row,
                              target_revenue: rev,
                              target_dms: calc.dmsPerMonth,
                              target_policies: calc.policiesPerMonth,
                              target_repairs: calc.repairsPerMonth,
                            }
                          : row
                      )
                    );
                  }}
                  className="w-full min-h-[38px] px-2 rounded-lg border border-slate-200 bg-white font-bold tabular-nums"
                  aria-label={`Meta de ingresos ${m.year_month}`}
                />
              </div>
              <div className="col-span-4 text-right text-[11px] text-slate-500 tabular-nums">
                {m.target_dms} contactos
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={savingMonths}
          onClick={handleSaveMonths}
          className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{savingMonths ? 'Guardando...' : 'Guardar metas mensuales'}</span>
        </button>
      </section>
    </div>
  );
}
