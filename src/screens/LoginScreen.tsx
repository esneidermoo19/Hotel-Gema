import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ErrorNote, Field, green } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { emeraldCut, shine } from '../lib/gem';
import { supabase } from '../lib/supabase';

export function LoginScreen({ notice }: { notice: string | null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await api<{ access_token: string; refresh_token: string }>('POST', '/auth/login', { email, password });
      const { error } = await supabase.auth.setSession(session);
      if (error) throw new Error('No se pudo guardar la sesión. Inténtalo de nuevo.');
      // App detecta la sesión nueva y muestra el hotel.
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh grid-rows-[34dvh_1fr] bg-white lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <Stone />
      <main className="grid px-6 py-9 sm:place-items-center lg:p-12">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <h1 className="text-3xl text-pine">Entra a tu turno</h1>
          <ErrorNote>{error ?? notice}</ErrorNote>
          <Field label="Correo">
            <input
              className="input" type="email" name="email" autoComplete="username" inputMode="email"
              required value={email} onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <div>
            <label htmlFor="password" className="mb-1.5 block font-medium">Contraseña</label>
            <div className="relative">
              <input
                id="password" className="input pr-12" type={visible ? 'text' : 'password'} name="password"
                autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button" onClick={() => setVisible(!visible)}
                aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted hover:text-ink"
              >
                {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
              </button>
            </div>
          </div>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
          <p className="text-[15px] text-muted">¿Olvidaste la contraseña? Un administrador puede cambiarla en Ajustes.</p>
        </form>
      </main>
    </div>
  );
}

const LIGHT = -2.2;

/** El nombre del hotel sobre la tabla de una esmeralda que ocupa todo el panel. */
function Stone() {
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const small = Math.min(w, h);
  const stone = w > 0 && emeraldCut(w, h, small * 0.3, small * 0.07, 2);
  return (
    <div ref={box} className="relative grid place-items-center overflow-hidden bg-pine-deep">
      {stone && (
        <svg aria-hidden className="absolute inset-0 size-full" viewBox={`0 0 ${w} ${h}`}>
          {stone.facets.map((f, i) => {
            const color = green(0.12 + shine(f, LIGHT) * 0.42);
            // El trazo del mismo color tapa las rendijas entre polígonos vecinos.
            return <polygon key={i} points={f.points.join(' ')} fill={color} stroke={color} />;
          })}
          <polygon points={stone.table.join(' ')} fill="var(--color-pine)" />
        </svg>
      )}
      <p className="relative font-brand text-5xl leading-none text-white sm:text-6xl lg:text-center lg:text-[clamp(4rem,7vw,7rem)] lg:leading-[0.95]">
        Hotel <br className="max-lg:hidden" />Gema
      </p>
    </div>
  );
}
