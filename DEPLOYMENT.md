# Deployment guide

## Render free tier

1. Push this repository to GitHub.
2. In Render, select **New > Blueprint** and connect the repository.
3. Render will use `render.yaml`. Review the free plan, then deploy.
4. Wait for `/api/health` to return `{"status":"ok","app":"SmartPower"}`.
5. Open the generated `*.onrender.com` URL and test these flows:
   - add an appliance;
   - add a daily reading;
   - open the dashboard, demand forecast and usage-pattern pages;
   - run a backup-plan scenario;
   - export and erase only test data.
6. Add the public URL to `docs/team.json` under `live_url`.
7. Run `python docs/tools/build_report.py` after filling in every team name and contribution.

## Important limits

- Render's free instance sleeps when idle.
- Local CSV/JSON storage is not durable across redeploys or instance replacement.
- This demo is suitable for a live presentation, not as a production energy-management system.
