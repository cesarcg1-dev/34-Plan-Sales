import { useState, type FormEvent } from 'react';
import { Compass, Lock, Mail, User } from 'lucide-react';
import { loginWithPassword, registerOwnerAccount } from '../lib/api';

interface AuthScreenProps {
  needsSetup: boolean;
  onAuthenticated: () => void;
}

export function AuthScreen({ needsSetup, onAuthenticated }: AuthScreenProps) {
  const [name, setName] = useState('Dueño');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (needsSetup) {
        await registerOwnerAccount({ email, password, name });
      } else {
        await loginWithPassword(email, password);
      }
      onAuthenticated();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo autenticar.';
      setError(
        msg.includes('Failed to authenticate')
          ? 'Correo o contraseña incorrectos.'
          : msg
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center px-5 py-10">
      <div className="w-full max-w-sm mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
            <Compass className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              CNC Sales Compass
            </h1>
            <p className="text-xs text-slate-400">
              Brújula matutina de prospección pre-CRM
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl"
        >
          <div>
            <h2 className="text-base font-semibold text-white">
              {needsSetup ? 'Configura tu acceso único' : 'Iniciar sesión'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {needsSetup
                ? 'Crea tu usuario personal. Después nadie más podrá registrarse.'
                : 'Ingresa para revisar tu ritmo semanal y registrar actividad.'}
            </p>
          </div>

          {needsSetup && (
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Nombre</span>
              <div className="mt-1 relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                  placeholder="Tu nombre"
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="text-xs font-medium text-slate-300">Correo</span>
            <div className="mt-1 relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                placeholder="tu@empresa.com"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-300">Contraseña</span>
            <div className="mt-1 relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={8}
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                placeholder="Mínimo 8 caracteres"
              />
            </div>
          </label>

          {error && (
            <div className="text-xs text-rose-300 bg-rose-950/60 border border-rose-800/60 rounded-xl px-3 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-semibold text-sm transition disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? 'Entrando...'
              : needsSetup
                ? 'Crear mi cuenta y entrar'
                : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
