# ◆ Despliegue

[English](deployment.md) | **Español**

La app es un solo servicio: Express sirve la API en `/api` y el frontend compilado. Los datos y las cuentas están en Supabase.

## 1. Preparar Supabase

1. Abre *SQL Editor* en el proyecto del hotel, pega el contenido de [`20261224000000_hotel_gema.sql`](../supabase/migrations/20261224000000_hotel_gema.sql) y ejecútalo **una sola vez**. Crea las tablas y carga 12 habitaciones y 6 productos de partida, que se editan en **Ajustes**. Si lo ejecutas otra vez dará error, porque las tablas ya existen.
2. En *Authentication*, crea el usuario con el correo de `VITE_ADMIN_EMAIL` y márcalo como confirmado. Hazlo antes de publicar la app: ese correo siempre es administrador.
3. Desactiva el registro público de usuarios. El personal se crea desde la app, en **Ajustes**.

No ejecutes `supabase/demo.sql` en el hotel real: añade huéspedes, reservas y pagos ficticios.

## 2. Publicar en Coolify

1. Crea una aplicación desde este repositorio, con la rama `main`.
2. Elige *Dockerfile* como método de compilación. También funciona Nixpacks, con el `nixpacks.toml` incluido.
3. Usa el puerto **4000**.
4. Define las variables de la tabla siguiente.
5. Despliega y comprueba que `https://tu-dominio/api/health` responde `{"status":"ok"}`. Esa ruta solo confirma que el servidor está encendido, no que las tablas existan: para eso, entra con la cuenta de administración.

### Variables de entorno

| Variable | Obligatoria | Al compilar | Al ejecutar | Para qué sirve |
|---|:---:|:---:|:---:|---|
| `VITE_SUPABASE_URL` | ✓ | ✓ | ✓ | URL del proyecto de Supabase |
| `VITE_SUPABASE_ANON_KEY` | ✓ | ✓ | | Clave pública que usa el navegador |
| `SUPABASE_SERVICE_ROLE_KEY` | ✓ | | ✓ | Clave secreta que usa el servidor |
| `VITE_ADMIN_EMAIL` | ✓ | | ✓ | Cuenta que siempre es administradora |
| `VITE_RECEPTIONIST_EMAIL` | | | ✓ | Cuenta inicial de recepción |
| `TAX_RATE` | | | ✓ | Impuesto, entre 0 y 1. Por defecto, `0.10` |
| `HOTEL_TIMEZONE` | | | ✓ | Zona horaria que decide qué día es hoy. Por defecto, `America/Bogota` |
| `PORT` | | | ✓ | Puerto del servidor. Por defecto, `4000` |

- Las dos marcadas en «Al compilar» quedan dentro de la app. En Coolify deben ser *Build Variable*, y si cambian hay que volver a compilar.
- `SUPABASE_SERVICE_ROLE_KEY` da acceso total a los datos. No le pongas nunca el prefijo `VITE_`, porque podría acabar en el navegador, ni la guardes en el repositorio.
- Confirma `TAX_RATE` y `HOTEL_TIMEZONE` antes de abrir. Un cambio posterior del impuesto se aplica a las reservas y consumos nuevos; las reservas ya creadas conservan el suyo.

## Con Docker Compose

Con las variables en un archivo `.env`:

```bash
docker compose up -d --build
```

La app queda en http://localhost:4000.

## Cambios que solo son documentación

Termina el mensaje del commit con `[skip ci]`:

```text
docs: corrige la guía de uso [skip ci]
```

- **GitHub Actions** no lanza los flujos de `push` ni de `pull_request` ([documentación](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs)). Hoy el repositorio no tiene ninguno.
- **Coolify** omite el despliegue si **todos** los commits del envío llevan la marca ([cambio en Coolify](https://github.com/coollabsio/coolify/pull/9861)). Las versiones antiguas no la reconocen.

Si un pull request mezcla código y documentación, no lo fusiones con *Squash and merge* sin revisar antes el mensaje. GitHub copia en él los mensajes de todos los commits, y con ellos la marca, así que el código podría quedarse sin desplegar. Borra la marca o usa *Create a merge commit*.

## Solución de problemas

| Qué ves | Qué hacer |
|---|---|
| «Faltan las tablas de Hotel Gema en Supabase» | Ejecuta el archivo de `supabase/migrations` y recarga |
| «Falta configurar Supabase» | Faltaban las variables `VITE_SUPABASE_*` al compilar. Defínelas y vuelve a desplegar |
| El servidor se detiene y avisa de que faltan variables | Define `VITE_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` |
| «TAX_RATE debe ser un número entre 0 y 1» | Escribe, por ejemplo, `0.19` y no `19` |
| «Tu cuenta no tiene acceso» | La cuenta existe pero no tiene rol. Asígnalo en **Ajustes**, en **Usuarios** |
| «Demasiados intentos» | Espera 15 minutos |
| La app cambia de día a una hora rara | Revisa `HOTEL_TIMEZONE` |

## Copias de seguridad

Todos los datos están en Supabase; el contenedor no guarda nada. Comprueba qué copias incluye tu plan antes de empezar a trabajar con reservas reales.
