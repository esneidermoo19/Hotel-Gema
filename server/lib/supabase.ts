import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function newClient(): SupabaseClient {
  return createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Cliente con service_role. No se debe iniciar sesión nunca con él. */
export const supabaseAdmin = newClient();

/**
 * Iniciar sesión cambia la identidad del cliente que la inicia, así que cada
 * login usa uno desechable. Con uno compartido, las consultas posteriores
 * saldrían con los permisos del último usuario que entró.
 */
export const createLoginClient = newClient;
