# ◆ Arquitectura

[English](architecture.md) | **Español**

```text
Navegador (React) ──► Express ──► Supabase
   sesión y token      /api         Auth y Postgres
```

El navegador nunca lee las tablas. Solo usa Supabase para guardar y renovar la sesión; todo lo demás pasa por la API, que comprueba el token y el rol en cada petición.

## Carpetas

| Ruta | Contenido |
|---|---|
| `server/index.ts` | Comprueba las variables y arranca el servidor |
| `server/app.ts` | Cabeceras, rutas de la API y archivos del frontend |
| `server/routes/` | `auth` (sesión), `hotel` (operación diaria) y `admin` (solo administración) |
| `server/middleware/` | Autenticación, permisos y variables de entorno |
| `server/lib/` | Roles, fechas, errores, registro de actividad y cliente de Supabase |
| `src/App.tsx` | Sesión, carga de datos y elección de pantalla |
| `src/screens/` | Una pantalla por archivo |
| `src/components/` | Navegación, ficha de reserva y piezas comunes |
| `src/lib/` | Reglas de precios y disponibilidad, formatos, rutas y llamadas a la API |
| `supabase/migrations/` | Tablas, vista, funciones y permisos |
| `test/` | Pruebas unitarias |

## Datos

| Tabla | Qué guarda |
|---|---|
| `rooms` | Habitaciones, tarifa y estado de limpieza |
| `guests` | Fichas de huéspedes. El documento no se repite |
| `reservations` | Reservas, con la tarifa y el impuesto del día en que se crearon |
| `products` | Catálogo de consumos |
| `charges` | Consumos cargados a una reserva o vendidos directamente |
| `payments` | Pagos. Un importe negativo es una devolución |
| `shift_closures` | Cierres de turno |
| `tasks` | Tareas del turno |
| `audit_log` | Acciones sensibles |

La vista `reservation_accounts` añade a cada reserva el huésped, la habitación y su saldo:

```text
saldo = estancia (0 si está cancelada) + consumos no anulados − pagos no anulados
```

«Ocupada» no se guarda como estado de la habitación: se deduce de que tenga una reserva `en_casa`.

### Funciones de la base de datos

Las operaciones que no pueden quedar a medias son funciones de Postgres: `create_reservation`, `check_in`, `check_out`, `add_payment`, `register_sale`, `void_payment`, `void_charge` y `close_shift`.

## Reglas que conviene no romper

- **Sin dobles reservas.** Lo garantiza la restricción `reservations_no_overlap`, no la pantalla. La noche de salida queda libre.
- **Los precios salen de la base de datos.** El navegador envía productos y cantidades, nunca importes de venta.
- **El descuento se aplica antes del impuesto**, y solo a la estancia.
- **«Hoy» es el día del hotel**, según `HOTEL_TIMEZONE`, no el del servidor.
- **Un pago de un turno cerrado no se anula.**

`stayTotal` e `isRoomFree`, en `src/lib/hotel.ts`, repiten las reglas de la base de datos para mostrar el resultado antes de guardar. Si cambias una, cambia también la otra.

## Seguridad

- Las tablas tienen RLS activado sin políticas y sin permisos para `anon` ni `authenticated`. Solo entra `service_role`, desde el servidor.
- El rol se decide en el servidor: primero `VITE_ADMIN_EMAIL`, después el rol asignado en `app_metadata` (que el usuario no puede modificar) y por último `VITE_RECEPTIONIST_EMAIL`. Una cuenta sin rol no entra.
- Cada inicio de sesión usa un cliente de Supabase nuevo. Compartirlo haría que las consultas siguientes salieran con los permisos del último usuario.
- El acceso se bloquea 15 minutos tras 10 intentos fallidos desde la misma IP.

## Diseño

- Solo verdes y blanco. Los colores están definidos al principio de `src/index.css`.
- Cada estado se distingue por intensidad, contorno o trama, y va acompañado de una leyenda o de su texto.
- Las esquinas van en chaflán (`cut`), como la talla esmeralda.
- Jost para toda la interfaz y Federo solo para el nombre del hotel.

## Cambiar la base de datos

Añade un archivo nuevo en `supabase/migrations`, con la fecha delante del nombre. No edites uno que ya se haya ejecutado en el hotel.
