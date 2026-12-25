import { supabaseAdmin } from './supabase';

/** Deja constancia de una acción sensible. Un fallo aquí no deshace la acción. */
export async function audit(actor: string, action: string, detail = ''): Promise<void> {
  const { error } = await supabaseAdmin.from('audit_log').insert({ actor, action, detail });
  if (error) console.error('[Hotel Gema] No se pudo registrar la actividad:', error.message);
}
