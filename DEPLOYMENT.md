# Deployment guide

## Render free tier

1. Push this repository to GitHub.
2. Create a Supabase project. In **Authentication > URL Configuration**, set the Site URL to your Render URL after it is created. Add the local URL and Render URL to the redirect URL allow list for email confirmation and password recovery. Ensure email/password sign-in is enabled.
3. In Render, select **New > Blueprint** and connect the repository.
4. Enter `SUPABASE_URL` and `SUPABASE_ANON_KEY` when prompted. Use the project URL and its public anon/publishable key; **never use or expose the service-role key**.
5. Render will use `render.yaml`. Review the free plan, then deploy.
6. Wait for `/api/health` to return `{"status":"ok","app":"SmartPower"}`.
7. Open the generated `*.onrender.com` URL and test these flows:
   - add an appliance;
   - add a daily reading;
   - open the dashboard, demand forecast and usage-pattern pages;
   - run a backup-plan scenario;
   - export and erase only test data.
   - create another account and verify it does not see the first account's data.
8. Add the public URL to `docs/team.json` under `live_url`.
9. Run `python docs/tools/build_report.py` after filling in every team name and contribution.

## Local Supabase setup

1. Copy `.env.example` to `.env` in the repository root, open `.env`, and replace the placeholder values with `SUPABASE_URL` and `SUPABASE_ANON_KEY` from Supabase. Use the public anon/publishable key, never the service-role key. The server loads `.env` at startup.

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

2. In the Supabase Authentication URL Configuration, allow `http://127.0.0.1:5000` as a redirect URL for local email confirmation and password recovery.
3. Install updated requirements with `python -m pip install -r requirements.txt`, then start or restart the app with `python api.py`.
4. Open `http://127.0.0.1:5000`, create an account, and confirm the email if Supabase requests it.

The browser receives only the public project URL and anon/publishable key from `/config.js`; each protected API request is independently verified against Supabase Auth. CSV/JSON files and generated charts are stored in a separate directory for each verified account. Render's free filesystem is temporary, so account data may be lost on redeploy or instance replacement. Use synthetic, non-sensitive data.

## Important limits

- Render's free instance sleeps when idle.
- Per-account CSV/JSON storage is not durable across redeploys or instance replacement.
- This demo is suitable for a live presentation, not as a production energy-management system.
