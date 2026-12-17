import { useEffect, useState } from 'react';
import { Check, Wrench, ShieldCheck, X } from 'lucide-react';
import { createChannelOutcome } from '../lib/api';
import {
  CHANNEL_LABELS,
  getTodayStr,
  getYesterdayStr,
  SPEED_BUCKET_LABELS,
} from '../lib/compass';
import type { ChannelId, ServiceType, SpeedBucket } from '../types/compass';

interface OutcomeModalProps {
  open: boolean;
  currencySymbol: string;
  activePromoName: string;
  defaultRepairTicket: number;
  defaultPolicyValue: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

const CHANNELS: ChannelId[] = [
  'visitas',
  'mensajes',
  'promociones',
  'redes_videos',
  'web_google',
  'referido',
];

const SPEEDS: SpeedBucket[] = ['0_1d', '2_7d', '8_30d', '30plus_d'];

export function OutcomeModal({
  open,
  currencySymbol,
  activePromoName,
  defaultRepairTicket,
  defaultPolicyValue,
  onClose,
  onSaved,
}: OutcomeModalProps) {
  const today = getTodayStr();
  const yesterday = getYesterdayStr();

  const [outcomeDate, setOutcomeDate] = useState(today);
  const [channel, setChannel] = useState<ChannelId>('visitas');
  const [serviceType, setServiceType] = useState<ServiceType>('reparacion_unica');
  const [amount, setAmount] = useState<string>(String(defaultRepairTicket || 2500));
  const [machinesCount, setMachinesCount] = useState(1);
  const [speedBucket, setSpeedBucket] = useState<SpeedBucket>('2_7d');
  const [promoTag, setPromoTag] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setOutcomeDate(getTodayStr());
    setChannel('visitas');
    setServiceType('reparacion_unica');
    setAmount(String(defaultRepairTicket || 2500));
    setMachinesCount(1);
    setSpeedBucket('2_7d');
    setPromoTag(activePromoName || '');
    setError(null);
  }, [open, defaultRepairTicket, activePromoName]);

  if (!open) return null;

  function handleSelectService(next: ServiceType) {
    setServiceType(next);
    if (next === 'poliza_cnc') {
      setAmount(String((defaultPolicyValue || 10000) * machinesCount));
    } else {
      setAmount(String(defaultRepairTicket || 2500));
    }
  }

  function handleMachinesChange(delta: number) {
    const next = Math.max(1, machinesCount + delta);
    setMachinesCount(next);
    if (serviceType === 'poliza_cnc') {
      setAmount(String((defaultPolicyValue || 10000) * next));
    }
  }

  async function handleSave() {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Ingresa un monto mayor a 0.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await createChannelOutcome({
        outcome_date: outcomeDate,
        channel,
        service_type: serviceType,
        amount: numericAmount,
        machines_count: serviceType === 'poliza_cnc' ? machinesCount : 1,
        speed_bucket: speedBucket,
        estimated_days: SPEED_BUCKET_LABELS[speedBucket].days,
        promo_tag: channel === 'promociones' ? promoTag.trim() : '',
      });
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el resultado.');
    } finally {
      setSaving(false);
    }
  }

  const presetAmounts =
    serviceType === 'poliza_cnc'
      ? [10000, 20000, 30000, 50000]
      : [1200, 2500, 4500, 8000];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div>
            <h2 className="text-base font-bold">Registrar Resultado (4 toques)</h2>
            <p className="text-[11px] text-slate-300">
              Mide velocidad y monto por canal sin duplicar tu CRM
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

        <div className="p-4 overflow-y-auto space-y-4">
          {/* Fecha rápida */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOutcomeDate(today)}
              className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                outcomeDate === today
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Hoy ({today.slice(5)})
            </button>
            <button
              type="button"
              onClick={() => setOutcomeDate(yesterday)}
              className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                outcomeDate === yesterday
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              Ayer ({yesterday.slice(5)})
            </button>
            <input
              type="date"
              value={outcomeDate}
              onChange={(e) => e.target.value && setOutcomeDate(e.target.value)}
              className="min-h-[40px] px-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700"
              aria-label="Fecha del resultado"
            />
          </div>

          {/* 1. Canal de origen */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              1. Canal de origen
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CHANNELS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                    channel === ch
                      ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {CHANNEL_LABELS[ch]}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Tipo de servicio */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              2. Tipo de servicio
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectService('reparacion_unica')}
                className={`min-h-[56px] p-3 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                  serviceType === 'reparacion_unica'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Reparación Única</div>
                  <div className="text-[10px] opacity-75">Flujo rápido</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleSelectService('poliza_cnc')}
                className={`min-h-[56px] p-3 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                  serviceType === 'poliza_cnc'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Póliza Anual CNC</div>
                  <div className="text-[10px] opacity-75">Recurrente</div>
                </div>
              </button>
            </div>
          </div>

          {/* 3. Monto */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                3. Monto ({currencySymbol})
              </span>
              {serviceType === 'poliza_cnc' && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500">Máquinas:</span>
                  <button
                    type="button"
                    onClick={() => handleMachinesChange(-1)}
                    className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-5 text-center font-bold tabular-nums">
                    {machinesCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleMachinesChange(1)}
                    className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
                {currencySymbol}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                step="100"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-3 rounded-xl border border-slate-300 text-lg font-extrabold text-slate-900 tabular-nums focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {presetAmounts.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="min-h-[38px] rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 tabular-nums cursor-pointer"
                >
                  {currencySymbol}
                  {preset.toLocaleString('es-MX')}
                </button>
              ))}
            </div>

            {channel === 'promociones' && (
              <input
                type="text"
                value={promoTag}
                onChange={(e) => setPromoTag(e.target.value)}
                placeholder="Etiqueta de promoción (opcional)"
                className="mt-2 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs"
              />
            )}
          </div>

          {/* 4. Velocidad */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              4. Velocidad (1er contacto → cierre)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SPEEDS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeedBucket(sp)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    speedBucket === sp
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {SPEED_BUCKET_LABELS[sp].label}
                </button>
              ))}
            </div>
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
            className="w-full min-h-[48px] rounded-2xl bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{saving ? 'Guardando...' : 'Guardar resultado'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
