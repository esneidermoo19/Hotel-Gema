# Hotel Gema

Gestión de reservas, habitaciones, consumos y caja del hotel. Un servidor Express sirve la API y el frontend (React + Vite); los datos y las cuentas viven en Supabase.

## Puesta en marcha

1. **Tablas.** En Supabase abre *SQL Editor*, pega el contenido de `supabase/migrations/20261224000000_hotel_gema.sql` y ejecútalo una sola vez. Crea las tablas y carga las 12 habitaciones y 6 productos iniciales. Para ver la app con movimiento en un proyecto de pruebas, ejecuta después `supabase/demo.sql`.
2. **Variables.** Copia `.env.example` a `.env` y complétalo.
3. **Cuentas.** Crea en Supabase Auth el usuario de `VITE_ADMIN_EMAIL`. Los demás se crean desde la app, en Ajustes → Usuarios.
4. `npm install` y `npm run dev`. Abre http://localhost:3000.

## Despliegue en Coolify

Un solo servicio con el `Dockerfile` (o Nixpacks), puerto 4000. Define todas las variables de `.env.example`; las dos primeras (`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`) deben estar también disponibles al compilar.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Frontend y API con recarga automática |
| `npm run build` y `npm start` | Compila y sirve todo en un puerto |
| `npm run lint` | Revisa los tipos |
| `npm test` | Pruebas de fechas, precios, disponibilidad y roles |

## Cómo está organizado

- `supabase/migrations`: tablas y operaciones que no pueden quedar a medias (reservar, entrada, salida, cobrar, cerrar turno). La base de datos impide reservar dos veces la misma habitación.
- `server/routes`: `auth` (sesión), `hotel` (operación diaria), `admin` (solo administración).
- `src/screens`: una pantalla por archivo. `src/components/ui.tsx` reúne las piezas comunes y `src/index.css` los colores.

El navegador nunca lee las tablas directamente: solo el servidor tiene permiso.
