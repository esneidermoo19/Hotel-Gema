# ◆ Deployment

**English** | [Español](deployment.es.md)

The app is a single service: Express serves the API at `/api` and the built frontend. The data and the accounts are in Supabase.

## 1. Prepare Supabase

1. Open *SQL Editor* in the hotel's project, paste the contents of [`20261224000000_hotel_gema.sql`](../supabase/migrations/20261224000000_hotel_gema.sql) and run it **once only**. It creates the tables and loads 12 rooms and 6 products to start with, which can be edited in **Ajustes** (Settings). Running it again gives an error, because the tables already exist.
2. In *Authentication*, create the user with the email in `VITE_ADMIN_EMAIL` and mark it as confirmed. Do this before publishing the app: that email is always an administrator.
3. Turn off public user sign-up. Staff accounts are created from the app, in **Ajustes** (Settings).

Do not run `supabase/demo.sql` in the real hotel: it adds fictitious guests, reservations and payments.

## 2. Publish on Coolify

1. Create an application from this repository, with the `main` branch.
2. Choose *Dockerfile* as the build method. Nixpacks also works, with the included `nixpacks.toml`.
3. Use port **4000**.
4. Set the variables in the table below.
5. Deploy and check that `https://your-domain/api/health` responds `{"status":"ok"}`. That route only confirms that the server is running, not that the tables exist: to check that, sign in with the administration account.

### Environment variables

| Variable | Required | At build | At run time | What it is for |
|---|:---:|:---:|:---:|---|
| `VITE_SUPABASE_URL` | ✓ | ✓ | ✓ | URL of the Supabase project |
| `VITE_SUPABASE_ANON_KEY` | ✓ | ✓ | | Public key used by the browser |
| `SUPABASE_SERVICE_ROLE_KEY` | ✓ | | ✓ | Secret key used by the server |
| `VITE_ADMIN_EMAIL` | ✓ | | ✓ | Account that is always an administrator |
| `VITE_RECEPTIONIST_EMAIL` | | | ✓ | Initial front desk account |
| `TAX_RATE` | | | ✓ | Tax, between 0 and 1. Defaults to `0.10` |
| `HOTEL_TIMEZONE` | | | ✓ | Time zone that decides which day is today. Defaults to `America/Bogota` |
| `PORT` | | | ✓ | Server port. Defaults to `4000` |

- The two marked under "At build" are baked into the app. In Coolify they must be a *Build Variable*, and if they change the app has to be built again.
- `SUPABASE_SERVICE_ROLE_KEY` gives full access to the data. Never give it the `VITE_` prefix, because it could end up in the browser, and never store it in the repository.
- Confirm `TAX_RATE` and `HOTEL_TIMEZONE` before opening. A later tax change applies to new reservations and extras; existing reservations keep theirs.

## With Docker Compose

With the variables in a `.env` file:

```bash
docker compose up -d --build
```

The app is then at http://localhost:4000.

## Documentation-only changes

End the commit message with `[skip ci]`:

```text
docs: fix the user guide [skip ci]
```

- **GitHub Actions** does not start `push` or `pull_request` workflows ([documentation](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs)). The repository has none today.
- **Coolify** skips the deployment if **all** the commits in the push carry the marker ([change in Coolify](https://github.com/coollabsio/coolify/pull/9861)). Old versions do not recognise it.

If a pull request mixes code and documentation, do not merge it with *Squash and merge* without checking the message first. GitHub copies the messages of all the commits into it, marker included, so the code might not be deployed. Delete the marker or use *Create a merge commit*.

## Troubleshooting

| What you see | What to do |
|---|---|
| "Faltan las tablas de Hotel Gema en Supabase" (the tables are missing) | Run the file in `supabase/migrations` and reload |
| "Falta configurar Supabase" (Supabase is not configured) | The `VITE_SUPABASE_*` variables were missing at build time. Set them and deploy again |
| The server stops and reports missing variables | Set `VITE_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` |
| "TAX_RATE debe ser un número entre 0 y 1" (it must be a number between 0 and 1) | Enter, for example, `0.19` and not `19` |
| "Tu cuenta no tiene acceso" (your account has no access) | The account exists but has no role. Assign one in **Ajustes** (Settings), under **Usuarios** (Users) |
| "Demasiados intentos" (too many attempts) | Wait 15 minutes |
| The app changes day at an odd time | Check `HOTEL_TIMEZONE` |

## Backups

All the data is in Supabase; the container stores nothing. Check which backups your plan includes before you start working with real reservations.
