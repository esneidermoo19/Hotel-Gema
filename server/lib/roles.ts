import type { User } from '@supabase/supabase-js';

export type Role = 'admin' | 'receptionist';

const envEmail = (name: string) => (process.env[name] ?? '').trim().toLowerCase();

/**
 * Rol de una cuenta. Manda el rol asignado en Ajustes (app_metadata, que el
 * usuario no puede modificar); los correos del entorno identifican las cuentas
 * iniciales. Una cuenta sin rol no puede entrar.
 */
export function roleOf(user: Pick<User, 'email' | 'app_metadata'>): Role | null {
  const email = user.email?.toLowerCase();
  if (email && email === envEmail('VITE_ADMIN_EMAIL')) return 'admin';
  const role = user.app_metadata?.role;
  if (role === 'admin' || role === 'receptionist') return role;
  if (email && email === envEmail('VITE_RECEPTIONIST_EMAIL')) return 'receptionist';
  return null;
}

export function nameOf(user: Pick<User, 'email' | 'user_metadata'>): string {
  const name = user.user_metadata?.name;
  return typeof name === 'string' && name.trim() ? name.trim() : (user.email ?? 'Usuario');
}
