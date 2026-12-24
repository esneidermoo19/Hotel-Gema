import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http';
import { nameOf, roleOf, type Role } from '../lib/roles';
import { supabaseAdmin } from '../lib/supabase';

declare global {
  namespace Express {
    interface Request {
      staff?: { id: string; name: string; role: Role; token: string };
    }
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  (async () => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Inicia sesión para continuar.');

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) {
      if (error && (!error.status || error.status >= 500)) {
        throw new HttpError(503, 'No se pudo verificar la sesión. Inténtalo de nuevo.');
      }
      throw new HttpError(401, 'Tu sesión expiró. Inicia sesión de nuevo.');
    }

    const role = roleOf(data.user);
    if (!role) throw new HttpError(403, 'Tu cuenta no tiene acceso. Pide a un administrador que te asigne un rol.');
    req.staff = { id: data.user.id, name: nameOf(data.user), role, token };
  })().then(() => next(), next);
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  next(req.staff?.role === 'admin' ? undefined : new HttpError(403, 'Esta acción es solo para administradores.'));
};
