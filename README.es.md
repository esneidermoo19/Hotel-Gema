# ◆ Hotel Gema

[English](README.md) | **Español**

Aplicación para llevar el día a día del hotel: reservas, habitaciones, huéspedes, consumos y caja. Funciona en el móvil y en el ordenador.

![Pantalla Hoy con las habitaciones por piso, las llegadas, las salidas y las tareas](docs/img/hoy.png)

Los datos de la imagen son ficticios.

## Documentación

| Documento | Para quién |
|---|---|
| [Guía de uso](docs/user-guide.es.md) | Recepción y administración: cómo reservar, registrar entradas y salidas, cobrar y cerrar el turno |
| [Despliegue](docs/deployment.es.md) | Quien publica la app: Supabase, Coolify, variables y solución de problemas |
| [Arquitectura](docs/architecture.es.md) | Quien toca el código: estructura, base de datos, reglas y seguridad |
| [API](docs/api.es.md) | Quien toca el código: rutas, permisos y errores |

## Qué hace

- **Hoy:** estado de cada habitación por piso, llegadas, salidas y tareas del turno.
- **Calendario y reservas:** 14 días a la vista. La base de datos impide reservar dos veces la misma habitación en noches que se cruzan.
- **Habitaciones:** lista, ocupada, por limpiar o en mantenimiento.
- **Huéspedes:** ficha con contacto, preferencias e historial de reservas.
- **Consumos:** se cargan a la habitación o se cobran en el momento.
- **Caja:** pagos del turno, efectivo esperado y cierre con la diferencia.
- **Reportes:** ocupación, ingresos, tarifa media (ADR) y RevPAR por mes.
- **Ajustes:** usuarios, habitaciones, tarifas, productos y registro de actividad. Solo para administración.

## Puesta en marcha local

Necesitas Node.js 22 o posterior y un proyecto de [Supabase](https://supabase.com) para pruebas.

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. En Supabase, abre *SQL Editor*, pega [`supabase/migrations/20261224000000_hotel_gema.sql`](supabase/migrations/20261224000000_hotel_gema.sql) y ejecútalo una sola vez. Si quieres datos ficticios para probar, ejecuta después [`supabase/demo.sql`](supabase/demo.sql).
3. Copia `.env.example` a `.env` y complétalo. Cada variable está explicada en [Despliegue](docs/deployment.es.md#variables-de-entorno).
4. Crea en Supabase Auth el usuario con el correo que pusiste en `VITE_ADMIN_EMAIL`.
5. Arranca la app y abre http://localhost:3000:

   ```bash
   npm run dev
   ```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Frontend en el puerto 3000 y API en el 4000, con recarga automática |
| `npm run build` | Compila el frontend en `dist/` |
| `npm start` | Sirve la API y el frontend compilado en el puerto 4000 |
| `npm run lint` | Revisa los tipos |
| `npm test` | Pruebas de fechas, precios, disponibilidad, reportes, roles y exportación |

## Tecnología

React 19, Vite 6 y Tailwind CSS 4 en el navegador. Express 4 y TypeScript en el servidor. Supabase para la base de datos (Postgres) y las cuentas.
