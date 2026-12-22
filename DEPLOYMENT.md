# Deployment guide

## Render free tier

1. Push this repository to GitHub.
2. Create a Supabase project. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql) to create the database tables and row-level security policies.
3. In **Authentication > URL Configuration**, set the Site URL to your Render URL after it is created. Add the local URL and Render URL to the redirect URL allow list for email confirmation and password recovery. Ensure email/password sign-in is enabled.
4. In Render, select **New > Blueprint** and connect the repository.
5. Enter `SUPABASE_URL` and `SUPABASE_ANON_KEY` when prompted. Use the project URL and its public anon/publishable key; **never use or expose the service-role key**.
6. Render will use `render.yaml`. Review the free plan, then deploy.
7. Wait for `/api/health` to return `{"status":"ok","app":"SmartPower"}`.
8. Open the generated `*.onrender.com` URL and test these flows:
   - add an appliance;
   - add a daily reading;
   - open the dashboard, demand forecast and usage-pattern pages;
   - run a backup-plan scenario;
   - export and erase only test data.
   - create another account and verify it does not see the first account's data.
9. Add the public URL to `docs/team.json` under `live_url`.
10. Run `python docs/tools/build_report.py` after filling in every team name and contribution.

## Local Supabase setup

1. Copy `.env.example` to `.env` in the repository root, open `.env`, and replace the placeholder values with `SUPABASE_URL` and `SUPABASE_ANON_KEY` from Supabase. Use the public anon/publishable key, never the service-role key. The server loads `.env` at startup.

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

2. In the Supabase SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). This sets up per-user tables and RLS.
3. In the Supabase Authentication URL Configuration, allow `http://127.0.0.1:5000` as a redirect URL for local email confirmation and password recovery.
4. Install updated requirements with `python -m pip install -r requirements.txt`, then start or restart the app with `python api.py`.
5. Open `http://127.0.0.1:5000`, create an account, and confirm the email if Supabase requests it.

The browser receives only the public project URL and anon/publishable key from `/config.js`. The Flask API verifies each user's access token and sends database requests using that user's token; RLS policies enforce account isolation. The service-role key is not used by the app.

### Migrate existing per-account files

The migration tool copies each `data/users/<account-id>/` folder into Supabase. The folder UUID must match an existing Supabase Auth user. It replaces that account's current appliances, readings, settings, and predictions in the database, so export or back up any existing database records first.

1. Keep the migration local. Add `SUPABASE_SERVICE_ROLE_KEY` to your local `.env` only; never commit it, put it in Render settings, or expose it in the frontend.
2. With the schema already applied, run `python migrate_csv_to_supabase.py`.
3. After successful migration, remove the local service-role key from `.env`. The deployed app needs only `SUPABASE_URL` and `SUPABASE_ANON_KEY`.

The migration checks that each directory belongs to a Supabase Auth account and reports how many records it copied. It does not delete or modify the local files. The console and Streamlit apps still use local file storage; this database setup applies to the authenticated React/Flask app.

## Important limits

- Render's free instance sleeps when idle.
- Supabase free-tier database quotas and project pausing policies apply.
- This demo is suitable for a live presentation, not as a production energy-management system.
