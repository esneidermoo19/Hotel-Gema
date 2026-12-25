import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { HttpError, parse, route } from '../lib/http';
import { roleOf } from '../lib/roles';
import { createLoginClient, supabaseAdmin } from '../lib/supabase';
import { requireAuth } from '../middleware/requireAuth';

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera 15 minutos y vuelve a probar.' },
});

const loginSchema = z.object({
  email: z.string('Escribe tu correo.').trim().toLowerCase().min(1, 'Escribe tu correo.'),
  password: z.string('Escribe tu contraseña.').min(1, 'Escribe tu contraseña.'),
});

authRouter.post(
  '/login',
  loginLimiter,
  route(async (req, res) => {
    const { email, password } = parse(loginSchema, req.body);
    const { data, error } = await createLoginClient().auth.signInWithPassword({ email, password });

    if (error || !data.session) {
      if (error?.code === 'email_not_confirmed') {
        throw new HttpError(401, 'Falta confirmar la cuenta. Revisa el correo de invitación.');
      }
      if (error?.status === 429) {
        throw new HttpError(429, 'Demasiados intentos. Espera unos minutos y vuelve a probar.');
      }
      if (error && (!error.status || error.status >= 500)) {
        throw new HttpError(503, 'El servicio de acceso no responde. Inténtalo de nuevo en un momento.');
      }
      // Mismo mensaje exista o no la cuenta, para no revelar qué correos son válidos.
      throw new HttpError(401, 'Correo o contraseña incorrectos.');
    }

    if (!roleOf(data.user)) {
      throw new HttpError(403, 'Tu cuenta no tiene acceso. Pide a un administrador que te asigne un rol.');
    }
    res.json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  })
);

authRouter.post(
  '/logout',
  requireAuth,
  route(async (req, res) => {
    // 'local' cierra solo este dispositivo; el valor por defecto los cierra todos.
    const { error } = await supabaseAdmin.auth.admin.signOut(req.staff!.token, 'local');
    if (error) console.warn('[Hotel Gema] Aviso al cerrar sesión:', error.message);
    res.json({ ok: true });
  })
);

authRouter.get('/me', requireAuth, (req, res) => {
  const { id, name, role } = req.staff!;
  res.json({ id, name, role });
});
