import { useEffect, useState } from 'react';
import { Calendar, Check, X } from 'lucide-react';
import { upsertDailyActivityLog } from '../lib/api';
import { getTodayStr, getYesterdayStr } from '../lib/compass';
import type { DailyActivityLog } from '../types/compass';

interface CheckinModalProps {
  open: boolean;
  logs: DailyActivityLog[];
  activePromoName: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

interface CounterRowProps {
  label: string;
  value: number;
  onDelta: (delta: number) => void;
  highlight?: boolean;
}

function CounterRow({ label, value, onDelta, highlight }: CounterRowProps) {
  return (
    <div
      className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-xl border ${
        highlight
          ? 'bg-emerald-50/70 border-emerald-200'
          : 'bg-slate-50 border-slate-200/80'
      }`}
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-800 leading-tight">{label}</div>
        <div className="text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
          {value}
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onDelta(-1)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-sm active:bg-slate-100 cursor-pointer"
          aria-label={`Restar 1 a ${label}`}
        >
          -1
        </button>
        <button
          type="button"
          onClick={() => onDelta(1)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-900 text-white font-bold text-sm active:bg-slate-700 cursor-pointer"
          aria-label={`Sumar 1 a ${label}`}
        >
          +1
        </button>
        <button
          type="button"
          onClick={() => onDelta(5)}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-amber-500 text-slate-950 font-bold text-sm active:bg-amber-600 cursor-pointer"
          aria-label={`Sumar 5 a ${label}`}
        >
          +5
        </button>
      </div>
    </div>
  );
}

export function CheckinModal({
  open,
  logs,
  activePromoName,
  onClose,
  onSaved,
}: CheckinModalProps) {
  const yesterday = getYesterdayStr();
  const today = getTodayStr();

  const [logDate, setLogDate] = useState(yesterday);
  const [existingId, setExistingId] = useState<string | undefined>(undefined);
  const [visitsCount, setVisitsCount] = useState(0);
  const [visitsDmCount, setVisitsDmCount] = useState(0);
  const [messagesSent, setMessagesSent] = useState(0);
  const [messagesReplies, setMessagesReplies] = useState(0);
  const [promosLeads, setPromosLeads] = useState(0);
  const [promoTag, setPromoTag] = useState(activePromoName);
  const [videosPublished, setVideosPublished] = useState(0);
  const [videosReplies, setVideosReplies] = useState(0);
  const [webLeads, setWebLeads] = useState(0);
  const [totalDmPassedCrm, setTotalDmPassedCrm] = useState(0);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLogDate(getYesterdayStr());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const found = logs.find((l) => l.log_date === logDate);
    if (found) {
      setExistingId(found.id);
      setVisitsCount(found.visits_count || 0);
      setVisitsDmCount(found.visits_dm_count || 0);
      setMessagesSent(found.messages_sent || 0);
      setMessagesReplies(found.messages_replies || 0);
      setPromosLeads(found.promos_leads || 0);
      setPromoTag(found.promo_tag || activePromoName || '');
      setVideosPublished(found.videos_published || 0);
      setVideosReplies(found.videos_replies || 0);
      setWebLeads(found.web_leads || 0);
      setTotalDmPassedCrm(found.total_dm_passed_crm || 0);
    } else {
      setExistingId(undefined);
      setVisitsCount(0);
      setVisitsDmCount(0);
      setMessagesSent(0);
      setMessagesReplies(0);
      setPromosLeads(0);
      setPromoTag(activePromoName || '');
      setVideosPublished(0);
      setVideosReplies(0);
      setWebLeads(0);
      setTotalDmPassedCrm(0);
    }
    setError(null);
  }, [open, logDate, logs, activePromoName]);

  if (!open) return null;

  const clampZero = (n: number) => Math.max(0, n);

  function handleVisitsDmDelta(delta: number) {
    setVisitsDmCount((prev) => {
      const next = clampZero(prev + delta);
      const diff = next - prev;
      if (diff !== 0) {
        setTotalDmPassedCrm((crmPrev) => Math.max(next, clampZero(crmPrev + diff)));
      }
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await upsertDailyActivityLog({
        id: existingId,
        log_date: logDate,
        visits_count: visitsCount,
        visits_dm_count: visitsDmCount,
        messages_sent: messagesSent,
        messages_replies: messagesReplies,
        promos_leads: promosLeads,
        promo_tag: promoTag.trim(),
        videos_published: videosPublished,
        videos_replies: videosReplies,
        web_leads: webLeads,
        total_dm_passed_crm: totalDmPassedCrm,
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el registro.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div>
            <h2 className="text-base font-bold">Check-in Exprés</h2>
            <p className="text-[11px] text-slate-300">
              {existingId ? 'Editando registro guardado' : 'Captura rápida sin nombres de clientes'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Date Selector */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLogDate(yesterday)}
                className={`flex-1 min-h-[44px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                  logDate === yesterday
                    ? 'bg-amber-500 border-amber-500 text-slate-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                Ayer ({yesterday.slice(5)})
              </button>
              <button
                type="button"
                onClick={() => setLogDate(today)}
                className={`flex-1 min-h-[44px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                  logDate === today
                    ? 'bg-amber-500 border-amber-500 text-slate-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                Hoy ({today.slice(5)})
              </button>
              <label className="relative min-w-[44px] min-h-[44px] rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer">
                <Calendar className="w-4 h-4" />
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => e.target.value && setLogDate(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  aria-label="Elegir otra fecha"
                />
              </label>
            </div>
            <div className="text-[11px] text-slate-500 text-center tabular-nums">
              Fecha seleccionada: <strong className="text-slate-800">{logDate}</strong>
            </div>
          </div>

          {/* Visitas */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Visitas en Planta
            </h3>
            <CounterRow
              label="Plantas / talleres visitados"
              value={visitsCount}
              onDelta={(d) => setVisitsCount((v) => clampZero(v + d))}
            />
            <CounterRow
              label="Tomadores de decisión (en visita)"
              value={visitsDmCount}
              onDelta={handleVisitsDmDelta}
            />
          </div>

          {/* Mensajes */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Mensajes (WA / LinkedIn / Llamadas)
            </h3>
            <CounterRow
              label="Mensajes o seguimientos enviados"
              value={messagesSent}
              onDelta={(d) => setMessagesSent((v) => clampZero(v + d))}
            />
            <CounterRow
              label="Respuestas recibidas"
              value={messagesReplies}
              onDelta={(d) => setMessagesReplies((v) => clampZero(v + d))}
            />
          </div>

          {/* Promociones */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Promociones
            </h3>
            <CounterRow
              label="Consultas por promoción activa"
              value={promosLeads}
              onDelta={(d) => setPromosLeads((v) => clampZero(v + d))}
            />
            <input
              type="text"
              value={promoTag}
              onChange={(e) => setPromoTag(e.target.value)}
              placeholder="Nombre corto de promo (ej. Diagnóstico CNC)"
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Redes / Videos */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Redes Sociales / Videos
            </h3>
            <CounterRow
              label="Videos / piezas publicadas"
              value={videosPublished}
              onDelta={(d) => setVideosPublished((v) => clampZero(v + d))}
            />
            <CounterRow
              label="Respuestas o DMs desde videos"
              value={videosReplies}
              onDelta={(d) => setVideosReplies((v) => clampZero(v + d))}
            />
          </div>

          {/* Web / Google */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Web / Google
            </h3>
            <CounterRow
              label="Consultas / clics recibidos"
              value={webLeads}
              onDelta={(d) => setWebLeads((v) => clampZero(v + d))}
            />
          </div>

          {/* Total DM passed to CRM */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Hito Final: Entrega al CRM
            </h3>
            <CounterRow
              label="Total tomadores de decisión enviados al CRM"
              value={totalDmPassedCrm}
              onDelta={(d) => setTotalDmPassedCrm((v) => clampZero(v + d))}
              highlight
            />
          </div>

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full min-h-[48px] rounded-2xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Guardando...' : 'Guardar check-in'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
