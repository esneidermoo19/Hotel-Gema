import { createContext, useContext, useState } from 'react';
import type { HotelData, Me } from '../types';
import { messageOf } from './api';

export interface HotelContextValue {
  data: HotelData;
  me: Me;
  isAdmin: boolean;
  reload: () => Promise<void>;
  notify: (message: string) => void;
  openReservation: (id: string) => void;
  newReservation: (preset?: { roomId?: string; checkIn?: string; guestId?: string }) => void;
}

const HotelContext = createContext<HotelContextValue | null>(null);
export const HotelProvider = HotelContext.Provider;

export function useHotel(): HotelContextValue {
  const value = useContext(HotelContext);
  if (!value) throw new Error('useHotel se usa dentro de HotelProvider');
  return value;
}

/** Ejecuta un cambio en la API, recarga los datos y avisa. Devuelve si salió bien. */
export function useAction() {
  const { reload, notify } = useHotel();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>, success: string): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await reload();
      notify(success);
      return true;
    } catch (e) {
      setError(messageOf(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}
