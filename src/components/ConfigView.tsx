import { useEffect, useState } from 'react';
import {
  Check,
  Database,
  Download,
  HardDriveDownload,
  LogOut,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import {
  createAndDownloadBackup,
  downloadExistingBackup,
  fetchBackupsStatus,
  logout,
  saveAppSettings,
  seedSampleCompassData,
  type BackupStatusResponse,
} from '../lib/api';
import type { AppSettings } from '../types/compass';

interface ConfigViewProps {
  year: number;
  settings: AppSettings | null;
  onRefresh: () => Promise<void>;
  onLoggedOut: () => void;
}

export function ConfigView({
  year,
  settings,
  onRefresh,
  onLoggedOut,
}: ConfigViewProps) {
  const [promoName, setPromoName] = useState(settings?.active_promo_name ?? '');
  const [currencySymbol, setCurrencySymbol] = useState(settings?.currency_symbol ?? '$');
  const [saving, setSaving] = useState(false);

  const [backupStatus, setBackupStatus] = useState<BackupStatusResponse | null>(null);
  const [backingUp, setBackingUp] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setPromoName(settings?.active_promo_name ?? '');
    setCurrencySymbol(settings?.currency_symbol ?? '$');
  }, [settings]);

  async function loadBackups() {
    try {
      const data = await fetchBackupsStatus();
      setBackupStatus(data);
    } catch {
      // ignore if offline
    }
  }

  useEffect(() => {
    loadBackups();
  }, []);

  async function handleSavePrefs() {
    setSaving(true);
    setMessage(null);
    try {
      await saveAppSettings({
        id: settings?.id,
        currency_symbol: currencySymbol.trim() || '$',
        active_promo_name: promoName.trim(),
        last_manual_backup_at: settings?.last_manual_backup_at ?? '',
      });
      await onRefresh();
      setMessage('Preferencias guardadas.');
    } finally {
      setSaving(false);
    }
  }

  async function handleManualBackup() {
    setBackingUp(true);
    setMessage(null);
    try {
      const key = await createAndDownloadBackup(settings?.id);
      await loadBackups();
      await onRefresh();
      setMessage(`Respaldo ${key} creado y descargado.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Error al generar respaldo.');
    } finally {
      setBackingUp(false);
    }
  }

  async function handleSeedDemo() {
    setSeeding(true);
    setMessage(null);
    try {
      await seedSampleCompassData(year);
      await onRefresh();
      setMessage('Datos de demostración cargados para Hoy y Retorno.');
    } finally {
      setSeeding(false);
    }
  }

  function handleLogout() {
    logout();
    onLoggedOut();
  }

  return (
    <div className="space-y-4 pb-4">
      {message && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
          {message}
        </div>
      )}

      {/* Preferencias operativas */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-amber-600" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Promoción Vigente y Moneda
          </h2>
        </div>

        <label className="block text-xs">
          <span className="text-slate-600 font-medium">Nombre de promoción activa</span>
          <input
            type="text"
            value={promoName}
            onChange={(e) => setPromoName(e.target.value)}
            placeholder="Ej. Diagnóstico CNC Express"
            className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
          />
        </label>

        <label className="block text-xs">
          <span className="text-slate-600 font-medium">Símbolo de moneda</span>
          <select
            value={currencySymbol}
            onChange={(e) => setCurrencySymbol(e.target.value)}
            className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900"
          >
            <option value="$">$ (MXN)</option>
            <option value="MXN $">MXN $</option>
            <option value="USD $">USD $</option>
          </select>
        </label>

        <button
          type="button"
          disabled={saving}
          onClick={handleSavePrefs}
          className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{saving ? 'Guardando...' : 'Guardar preferencias'}</span>
        </button>
      </section>

      {/* Respaldos automáticos y manuales */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Respaldos Semanales (.zip)
          </h2>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Respaldo automático:</span>
            <strong className="text-slate-900">
              {backupStatus?.cron === '0 3 * * 0'
                ? 'Domingos 03:00 AM'
                : backupStatus?.cron || '0 3 * * 0'}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Retención configurada:</span>
            <strong className="text-slate-900">
              Últimas {backupStatus?.cronMaxKeep ?? 12} semanas
            </strong>
          </div>
          {settings?.last_manual_backup_at && (
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Último backup manual:</span>
              <span className="font-semibold text-slate-800 tabular-nums">
                {settings.last_manual_backup_at.slice(0, 10)}
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={backingUp}
          onClick={handleManualBackup}
          className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <HardDriveDownload className="w-4 h-4" />
          <span>{backingUp ? 'Generando .zip...' : 'Descargar backup ahora'}</span>
        </button>

        {backupStatus && backupStatus.backups.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <div className="text-[11px] font-bold text-slate-500">
              Archivos recientes en pb_data/backups/
            </div>
            {backupStatus.backups.slice(0, 5).map((b) => (
              <div
                key={b.key}
                className="flex items-center justify-between gap-2 text-xs bg-slate-50 rounded-lg px-2.5 py-2"
              >
                <span className="truncate font-mono text-[11px] text-slate-700">
                  {b.key}
                </span>
                <button
                  type="button"
                  onClick={() => downloadExistingBackup(b.key)}
                  className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Bajar</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Datos de prueba */}
      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 shadow-xs">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-slate-600" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Datos de Demostración
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Carga 2 días de actividad y 2 resultados de prueba (reparación web + póliza por visitas) para validar tus tableros.
        </p>
        <button
          type="button"
          disabled={seeding}
          onClick={handleSeedDemo}
          className="w-full min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer disabled:opacity-50"
        >
          {seeding ? 'Cargando...' : 'Cargar datos de demostración'}
        </button>
      </section>

      {/* Cerrar sesión */}
      <button
        type="button"
        onClick={handleLogout}
        className="w-full min-h-[48px] rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Cerrar sesión</span>
      </button>
    </div>
  );
}
