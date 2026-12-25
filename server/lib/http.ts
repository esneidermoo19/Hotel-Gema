import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';

// Mensajes de validación en español cuando no hay uno propio.
z.config(z.locales.es());

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

/** Express 4 no captura promesas rechazadas: sin esto, un fallo tumba el proceso. */
export function route(handler: (req: Request, res: Response) => Promise<unknown>): RequestHandler {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
}

interface DbError {
  code?: string;
  message: string;
}

/** Convierte errores de la base de datos en mensajes que el personal entiende. */
export function dbError(error: DbError): HttpError {
  switch (error.code) {
    case 'P0001': // raise exception en nuestras funciones SQL
      return new HttpError(409, error.message);
    case '23P01':
      return new HttpError(409, 'La habitación ya está reservada en esas fechas.');
    case '23505':
      return new HttpError(409, 'Ya existe un registro con esos datos.');
    case '22P02':
      return new HttpError(400, 'Identificador inválido.');
    case '42P01':
    case 'PGRST202':
    case 'PGRST205':
      return new HttpError(
        503,
        'Faltan las tablas de Hotel Gema en Supabase. Ejecuta el archivo de supabase/migrations y recarga.'
      );
    default:
      console.error('[Hotel Gema] Error de base de datos:', error.code, error.message);
      return new HttpError(500, 'No se pudo completar la operación. Inténtalo de nuevo.');
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  // express.json() marca así los cuerpos mal formados o demasiado grandes.
  const status = (err as { status?: number })?.status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ error: 'Solicitud inválida.' });
    return;
  }
  console.error('[Hotel Gema] Error no controlado:', err);
  res.status(500).json({ error: 'Error interno del servidor.' });
}
