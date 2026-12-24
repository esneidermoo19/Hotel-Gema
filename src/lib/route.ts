import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

/** Ruta en la URL (#/reservas?…): funciona el botón atrás y recargar no te mueve de pantalla. */
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  return { path: path || 'hoy', params: new URLSearchParams(query) };
}

export function go(path: string, params: Record<string, string | undefined> = {}) {
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
  window.location.hash = `/${path}${query.size ? `?${query}` : ''}`;
}
