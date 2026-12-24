import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ErrorNote, Field } from '../components/ui';
import { api, messageOf } from '../lib/api';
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
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-white lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <div className="relative flex h-52 items-end overflow-hidden bg-pine p-6 text-white sm:h-64 lg:h-auto lg:p-14">
        <BigGem />
        <p className="relative font-display text-4xl leading-none font-extrabold tracking-tight lg:text-6xl">Hotel Gema</p>
      </div>

      <main className="flex items-start justify-center px-6 py-10 lg:items-center">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div>
            <h1 className="text-2xl">Entra a tu turno</h1>
            <p className="mt-1 text-muted">Usa el correo y la contraseña que te dio el hotel.</p>
          </div>
          <ErrorNote>{error ?? notice}</ErrorNote>
          <Field label="Correo">
            <input
              className="input" type="email" name="email" autoComplete="username" inputMode="email"
              required value={email} onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">Contraseña</label>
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
          <p className="text-sm text-muted">¿Olvidaste la contraseña? Un administrador puede cambiarla en Ajustes.</p>
        </form>
      </main>
    </div>
  );
}

/** Talla esmeralda vista desde arriba: octágonos concéntricos y sus facetas. */
function BigGem() {
  const ring = (inset: number, cut: number): [number, number][] => {
    const [w, h] = [400, 520];
    return [
      [inset + cut, inset], [w - inset - cut, inset], [w - inset, inset + cut], [w - inset, h - inset - cut],
      [w - inset - cut, h - inset], [inset + cut, h - inset], [inset, h - inset - cut], [inset, inset + cut],
    ];
  };
  const rings = [ring(0, 110), ring(42, 88), ring(84, 66), ring(126, 44)];
  // La luz entra por arriba a la izquierda.
  const light = ['#7fdcb9', '#3fa583', '#1c7a5d', '#0f5a46', '#0a4335', '#0f5a46', '#26906f', '#a9ead0'];
  return (
    <svg
      viewBox="0 0 400 520" aria-hidden
      className="absolute -top-16 -right-28 h-[150%] rotate-12 lg:top-1/2 lg:right-[-6%] lg:h-[92%] lg:-translate-y-[58%]"
    >
      {rings.slice(0, -1).flatMap((outer, r) =>
        outer.map((p, i) => {
          const next = (i + 1) % 8;
          const inner = rings[r + 1];
          return (
            <polygon
              key={`${r}-${i}`} points={[p, outer[next], inner[next], inner[i]].join(' ')}
              fill={light[(i + r * 3) % 8]} stroke="#0b3d33" strokeWidth="1.5"
            />
          );
        })
      )}
      <polygon points={rings[3].join(' ')} fill="#2f9d7a" stroke="#0b3d33" strokeWidth="1.5" />
      <polygon points={[rings[3][7], rings[3][0], rings[3][1], [170, 330], rings[3][6]].join(' ')} fill="#5cc9a2" />
    </svg>
  );
}
