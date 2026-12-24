import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ReservationModal } from './components/ReservationModal';
import { Shell } from './components/Shell';
import { ErrorNote, Gem } from './components/ui';
import { api, ApiError, messageOf } from './lib/api';
import { HotelProvider } from './lib/context';
import { go, useRoute } from './lib/route';
import { isConfigured, supabase } from './lib/supabase';
import { AjustesScreen } from './screens/AjustesScreen';
import { CajaScreen } from './screens/CajaScreen';
import { CalendarioScreen } from './screens/CalendarioScreen';
import { ConsumosScreen } from './screens/ConsumosScreen';
import { HabitacionesScreen } from './screens/HabitacionesScreen';
import { HoyScreen } from './screens/HoyScreen';
import { HuespedesScreen } from './screens/HuespedesScreen';
import { LoginScreen } from './screens/LoginScreen';
import { NuevaReservaScreen } from './screens/NuevaReservaScreen';
import { ReportesScreen } from './screens/ReportesScreen';
import { ReservasScreen } from './screens/ReservasScreen';
import type { HotelData, Me } from './types';

export default function App() {
  // undefined: todavía no se sabe si hay sesión guardada.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const leave = useCallback(async (message: string | null) => {
    setNotice(message);
    // Se cierra en el servidor y, pase lo que pase, también en este equipo.
    await api('POST', '/auth/logout').catch(() => {});
    await supabase.auth.signOut({ scope: 'local' });
  }, []);

  if (!isConfigured) {
    return (
      <Centered>
        <ErrorNote>
          Falta configurar Supabase. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY y vuelve a compilar la app.
        </ErrorNote>
      </Centered>
    );
  }
  if (session === undefined) return <Loading />;
  if (!session) return <LoginScreen notice={notice} />;
  return <Hotel key={session.user.id} onLeave={leave} />;
}

function Hotel({ onLeave }: { onLeave: (message: string | null) => Promise<void> }) {
  const [state, setState] = useState<{ me: Me; data: HotelData } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const { path, params } = useRoute();
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    try {
      const [me, data] = await Promise.all([api<Me>('GET', '/auth/me'), api<HotelData>('GET', '/hotel')]);
      // Si ya salió otra petición más nueva, esta respuesta está vieja.
      if (request !== latest.current) return;
      setState({ me, data });
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        await onLeave(e.message);
      } else if (request === latest.current) {
        setError(messageOf(e));
      }
    }
  }, [onLeave]);

  useEffect(() => {
    void load();
    // Mantiene al día la pantalla cuando otra persona trabaja a la vez.
    const refresh = () => document.visibilityState === 'visible' && void load();
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Con llaves: scrollTo devuelve una promesa en Chrome reciente y React la tomaría por limpieza.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  if (!state) {
    if (!error) return <Loading />;
    return (
      <Centered>
        <ErrorNote>{error}</ErrorNote>
        <div className="mt-4 flex gap-2">
          <button className="btn btn-primary" onClick={() => { setError(null); void load(); }}>Reintentar</button>
          <button className="btn btn-plain" onClick={() => void onLeave(null)}>Cerrar sesión</button>
        </div>
      </Centered>
    );
  }

  const isAdmin = state.me.role === 'admin';
  const screen = {
    hoy: <HoyScreen />,
    calendario: <CalendarioScreen />,
    reservas: <ReservasScreen />,
    'nueva-reserva': (
      <NuevaReservaScreen
        key={params.toString()} roomId={params.get('habitacion')} checkIn={params.get('llegada')} guestId={params.get('huesped')}
      />
    ),
    habitaciones: <HabitacionesScreen />,
    huespedes: <HuespedesScreen />,
    consumos: <ConsumosScreen />,
    caja: <CajaScreen />,
    reportes: <ReportesScreen />,
    ajustes: isAdmin ? <AjustesScreen /> : null,
  }[path] ?? <HoyScreen />;

  return (
    <HotelProvider
      value={{
        ...state,
        isAdmin,
        reload: load,
        notify: (text) => setToast({ id: Date.now(), text }),
        openReservation: setOpenId,
        newReservation: (preset = {}) =>
          go('nueva-reserva', { habitacion: preset.roomId, llegada: preset.checkIn, huesped: preset.guestId }),
      }}
    >
      <Shell path={path} onLogout={() => void onLeave(null)}>
        {error && <div className="mb-5"><ErrorNote>{error} Los datos en pantalla pueden estar desactualizados.</ErrorNote></div>}
        {screen}
      </Shell>
      {openId && <ReservationModal key={openId} id={openId} onClose={() => setOpenId(null)} />}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8">
        {toast && (
          <p key={toast.id} className="sheet cut bg-mint px-5 py-3 font-medium text-pine-deep">{toast.text}</p>
        )}
      </div>
    </HotelProvider>
  );
}

const Centered = ({ children }: { children: React.ReactNode }) => (
  <div className="grid min-h-dvh place-items-center p-6"><div className="max-w-md">{children}</div></div>
);

const Loading = () => (
  <div role="status" className="grid min-h-dvh place-items-center bg-pine-deep text-white">
    <div className="text-center">
      <Gem className="mx-auto h-20 animate-pulse" />
      <p className="mt-4 font-display text-2xl">Abriendo Hotel Gema…</p>
    </div>
  </div>
);
