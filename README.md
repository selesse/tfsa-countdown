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
