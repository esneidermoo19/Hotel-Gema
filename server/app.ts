import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { errorHandler } from './lib/http';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { hotelRouter } from './routes/hotel';

const isProd = process.env.NODE_ENV === 'production';
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

export const app = express();

app.disable('x-powered-by');
// Coolify pone un proxy delante; así el límite de intentos ve la IP real.
app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (isProd) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

if (!isProd) app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:5173'] }));

app.use(express.json({ limit: '256kb' }));

app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/hotel', hotelRouter);
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Esa dirección no existe en la API.' });
});

// Se sirve el frontend siempre que esté compilado, sin depender de NODE_ENV.
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);
