# TFSA Countdown

A personal dashboard for filling your unused TFSA contribution room. Enter contributions as you make them and watch the years tick off — oldest first, working toward fully maxing out your account.

**Two ways to use it:**

- **GitHub Pages** — runs entirely in your browser with no server needed. Data lives in localStorage. [Try it here.](https://selesse.github.io/tfsa-countdown/)
- **Self-hosted** — Bun server + SQLite, good for a shared household dashboard running on a home server or VPS.

---

## Self-hosted setup

**Requirements:** [Bun](https://bun.sh)

```bash
bun install
bun run dev        # http://localhost:3000
```

### Deploying

Every push to `main` deploys both versions via `.github/workflows/deploy.yml`:

- **`pages`** builds the static, localStorage-backed version and publishes it
  to GitHub Pages (selesse.com/tfsa-countdown).
- **`image`** builds the DB-backed server as an arm64 Docker image and pushes
  it to `ghcr.io/selesse/tfsa-countdown:latest`. On `raspberrypi2`, the
  container is defined in the `home-logs` repo's
  `docker-compose.raspberrypi2.yml`, and Watchtower there pulls new images
  every 5 minutes (selesse.ca). The DB and `.env` stay on the Pi in
  `~/git/tfsa-countdown`, mounted into the container.

To deploy immediately instead of waiting for Watchtower (after the `image`
job finishes):

```bash
script/deploy            # uses cached .env
script/deploy --refresh  # re-fetch .env from 1Password first
```

Deploy config (`DEPLOY_HOST`, `DEPLOY_PATH`, `PORT`) lives in the
`tfsa-countdown` item in the **Home Infra** 1Password vault. On first run (or
with `--refresh`) the script renders `.env.tpl` with `op inject` into `.env`,
which is gitignored and reused afterwards. It also backs up the server's DB
locally.

---

## Syncing from Questrade

`script/sync-questrade` copies a person's Questrade TFSA deposits into the
self-hosted dashboard so it doesn't depend on logging each one by hand. It runs
on `zote`, next to the `apf-questrade-automation` container, which it reads
(read-only, straight from its SQLite file) with `docker exec`; that app knows
nothing about it. It then `POST`s each new deposit to `/api/contributions`.

Each row it adds is noted `questrade:<activity id>`; that's how later runs know
what was already sent, so it's safe to run as often as you like. It only sends
CAD deposits (it warns about the rest) and dates a late-processed "AS OF"
deposit by the day it counts from.

Config is environment variables:

| Variable | |
| --- | --- |
| `SYNC_USER_EMAIL` | Whose TFSA this dashboard tracks: their email in the Questrade app. |
| `SYNC_SINCE` | First deposit date to send (`YYYY-MM-DD`). Rows entered by hand can't be matched to Questrade's (dates and amounts drift), so start the day after the last one. |
| `DASHBOARD_URL` | Defaults to `http://raspberrypi2.local:3002`. |
| `QUESTRADE_CONTAINER` | Defaults to `apf-questrade-automation-app-1`. |

Try it with `--dry-run`, which prints what it would send. To run it daily, put
the two settings in `~/.config/tfsa-countdown/sync.env` on zote and add to its
crontab:

```cron
15 10 * * * cd /Users/alex/git/tfsa-countdown && set -a && . ~/.config/tfsa-countdown/sync.env && PATH=/opt/homebrew/bin:/usr/bin:/bin bun script/sync-questrade >> ~/Library/Logs/tfsa-countdown-sync.log 2>&1
```
