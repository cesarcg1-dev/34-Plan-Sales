import { useCallback, useEffect, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Compass, RefreshCw, Settings, Sliders, TrendingUp, LogOut } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CheckinModal } from './components/CheckinModal';
import { ConfigView } from './components/ConfigView';
import { HoyDashboard } from './components/HoyDashboard';
import { OutcomeModal } from './components/OutcomeModal';
import { PlanView } from './components/PlanView';
import { RetornoView } from './components/RetornoView';
import {
  ensureDefaultWorkspaceData,
  fetchAllCompassData,
  fetchSetupStatus,
  logout,
} from './lib/api';
import { pb } from './lib/pb';
import type {
  AnnualPlan,
  AppSettings,
  ChannelOutcome,
  DailyActivityLog,
  MonthlyTarget,
} from './types/compass';

type TabId = 'hoy' | 'retorno' | 'plan' | 'config';

const TABS: Array<{ id: TabId; label: string; icon: typeof Compass }> = [
  { id: 'hoy', label: 'Hoy', icon: Compass },
  { id: 'retorno', label: 'Retorno', icon: TrendingUp },
  { id: 'plan', label: 'Plan', icon: Sliders },
  { id: 'config', label: 'Config', icon: Settings },
];

export function App() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [activeTab, setActiveTab] = useState<TabId>('hoy');

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(pb.authStore.isValid);
  const [needsSetup, setNeedsSetup] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(56);
  const [plan, setPlan] = useState<AnnualPlan | null>(null);
  const [monthlyTargets, setMonthlyTargets] = useState<MonthlyTarget[]>([]);
  const [logs, setLogs] = useState<DailyActivityLog[]>([]);
  const [outcomes, setOutcomes] = useState<ChannelOutcome[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const [checkinOpen, setCheckinOpen] = useState(false);
  const [outcomeOpen, setOutcomeOpen] = useState(false);

  const checkInitialAuth = useCallback(async () => {
    setCheckingAuth(true);
    try {
      if (pb.authStore.isValid) {
        try {
          await pb.collection('users').authRefresh();
          setIsAuthenticated(true);
          setNeedsSetup(false);
          return;
        } catch {
          pb.authStore.clear();
        }
      }
      setIsAuthenticated(false);
      const status = await fetchSetupStatus();
      setNeedsSetup(status.needsSetup);
    } catch {
      setIsAuthenticated(pb.authStore.isValid);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  const handleLogout = () => {
    logout();
    setIsAuthenticated(false);
    checkInitialAuth();
  };

  const startSidebarDrag = (e: ReactMouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;
    const min = 56;
    const max = 320;
    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const next = Math.min(max, Math.max(min, startWidth + dx));
      setSidebarWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const loadWorkspaceData = useCallback(async () => {
    if (!pb.authStore.isValid) return;
    setLoadingData(true);
    setDataError(null);
    try {
      await ensureDefaultWorkspaceData(year);
      const data = await fetchAllCompassData(year);
      setPlan(data.plan);
      setMonthlyTargets(data.monthlyTargets);
      setLogs(data.logs);
      setOutcomes(data.outcomes);
      setSettings(data.settings);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'No se pudieron cargar los datos.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [year]);

  useEffect(() => {
    checkInitialAuth();
  }, [checkInitialAuth]);

  useEffect(() => {
    if (isAuthenticated) {
      loadWorkspaceData();
    }
  }, [isAuthenticated, loadWorkspaceData]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Cargando brújula...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthScreen
        needsSetup={needsSetup}
        onAuthenticated={() => {
          setIsAuthenticated(true);
          setNeedsSetup(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="min-h-screen flex flex-col bg-slate-50 shadow-sm" style={{ marginLeft: sidebarWidth }}>
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h1 className="text-sm font-bold leading-none">CNC Sales Compass</h1>
              <span className="text-[11px] text-slate-400">
                {activeTab === 'hoy' && 'Resumen Matutino'}
                {activeTab === 'retorno' && 'Tasas de Retorno y Áreas'}
                {activeTab === 'plan' && 'Planificador de Metas'}
                {activeTab === 'config' && 'Seguridad y Respaldos'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="min-h-[34px] px-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-bold text-white cursor-pointer"
              aria-label="Año fiscal"
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadWorkspaceData}
              disabled={loadingData}
              className="min-w-[34px] min-h-[34px] rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer disabled:opacity-50"
              aria-label="Actualizar datos"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 pt-4 pb-24">
          {dataError && (
            <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
              {dataError}
            </div>
          )}

          {activeTab === 'hoy' && (
            <HoyDashboard
              year={year}
              plan={plan}
              monthlyTargets={monthlyTargets}
              logs={logs}
              outcomes={outcomes}
              settings={settings}
              onOpenCheckin={() => setCheckinOpen(true)}
              onOpenOutcome={() => setOutcomeOpen(true)}
            />
          )}

          {activeTab === 'retorno' && (
            <RetornoView
              year={year}
              plan={plan}
              logs={logs}
              outcomes={outcomes}
              settings={settings}
              onRefresh={loadWorkspaceData}
            />
          )}

          {activeTab === 'plan' && (
            <PlanView
              year={year}
              plan={plan}
              monthlyTargets={monthlyTargets}
              settings={settings}
              onSaved={loadWorkspaceData}
            />
          )}

          {activeTab === 'config' && (
            <ConfigView
              year={year}
              settings={settings}
              onRefresh={loadWorkspaceData}
              onLoggedOut={() => {
                setIsAuthenticated(false);
                checkInitialAuth();
              }}
            />
          )}
        </main>

        {/* Side Bar (4 pestañas exactas + botón de salida) */}
        <nav
          aria-label="Navegación lateral"
          className="fixed left-0 top-0 bottom-0 z-30 bg-white border-r border-slate-200 flex flex-col pointer-events-auto shadow-lg"
          style={{ width: sidebarWidth }}
        >
          <div
            className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-amber-300/60 z-10"
            onMouseDown={startSidebarDrag}
            aria-label="Ajustar ancho de la barra lateral"
            role="separator"
          />
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[58px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? 'text-amber-600 bg-amber-50/60'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[58px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer border-t border-slate-200"
          >
            <LogOut className="w-5 h-5" />
            <span>Cerrar sesión</span>
          </button>
        </nav>

        {/* Modals */}
        <CheckinModal
          open={checkinOpen}
          logs={logs}
          activePromoName={settings?.active_promo_name || ''}
          onClose={() => setCheckinOpen(false)}
          onSaved={loadWorkspaceData}
        />

        <OutcomeModal
          open={outcomeOpen}
          currencySymbol={settings?.currency_symbol || '$'}
          activePromoName={settings?.active_promo_name || ''}
          defaultRepairTicket={plan?.avg_repair_ticket ?? 2500}
          defaultPolicyValue={plan?.avg_policy_value ?? 10000}
          onClose={() => setOutcomeOpen(false)}
          onSaved={loadWorkspaceData}
        />
      </div>
    </div>
  );
}

export default App;
