import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Si falta configuración, la app lo explica en pantalla en vez de quedarse en blanco. */
export const isConfigured = Boolean(url && anonKey);

/** Solo guarda y renueva la sesión; los datos se piden siempre a la API. */
export const supabase = createClient(url || 'http://localhost', anonKey || 'sin-configurar', {
  auth: { persistSession: true, autoRefreshToken: isConfigured, detectSessionInUrl: false },
});
