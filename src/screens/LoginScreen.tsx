import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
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
    <InsideTheStone>
      <div className="grid w-full items-center gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <p className="font-display text-[clamp(3.5rem,17vw,5rem)] leading-[0.86] text-pine-deep lg:text-[clamp(6rem,11vw,11rem)]">
          Hotel<br />Gema
        </p>
        <form onSubmit={submit} className="w-full max-w-sm space-y-5 [&_.input]:bg-white">
          <h1 className="text-[28px] leading-none lg:text-4xl">Entra a tu turno</h1>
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
      </div>
    </InsideTheStone>
  );
}

const RINGS = 3;
const RESTING_LIGHT = -2.2;

/** La pantalla entera es una esmeralda y el formulario está sobre su tabla. La luz sigue al cursor. */
function InsideTheStone({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [light, setLight] = useState(RESTING_LIGHT);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  // Al abrir, la luz recorre la piedra una sola vez.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      setLight(RESTING_LIGHT - 2.6 * (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const small = Math.min(size.w, size.h);
  const step = size.w < 640 ? Math.max(12, small * 0.04) : Math.min(60, small * 0.062);
  const stone = useMemo(
    () => (size.w ? emeraldCut(size.w, size.h, Math.min(small * 0.3, 230), step, RINGS) : null),
    [size.w, size.h, small, step]
  );

  return (
    <div
      ref={box}
      className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-pine-deep"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        setLight(Math.atan2(e.clientY - size.h / 2, e.clientX - size.w / 2));
      }}
    >
      {stone && (
        <svg aria-hidden className="absolute inset-0 size-full" viewBox={`0 0 ${size.w} ${size.h}`}>
          {stone.facets.map((f, i) => {
            const color = green(shine(f, light) * (0.62 + f.ring * 0.19));
            // El trazo del mismo color tapa las rendijas entre polígonos vecinos.
            return <polygon key={i} points={f.points.join(' ')} fill={color} stroke={color} />;
          })}
          <polygon points={stone.table.join(' ')} fill="#e6f3ec" />
        </svg>
      )}
      <main
        className="relative w-full max-w-[1500px] py-24"
        style={{ paddingInline: step * RINGS + Math.max(16, small * 0.05) }}
      >
        {children}
      </main>
    </div>
  );
}
