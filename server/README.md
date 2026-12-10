# Planet Violet Online — game server

The multiplayer server for **sciencewithviolet.com**. Kids play together on Science Island, visit their friends' labs and race the rockets they built. It's made to run on a **ZimaBlade** at home, with a **Cloudflare Tunnel** so no router ports are ever opened.

- One small Node.js program. Its only library is `ws`, and it saves to one SQLite file.
- Tested with 100 pretend kids on a laptop. That used **7% of one CPU core, 92 MB of RAM, about 3 Mbps upload** (about 4 KB/s per kid), with 1 ms response time. A ZimaBlade's Celeron should land around 20% of one core for the same load. The default cap is 150 kids at once.
- Kid safety is enforced by the server, not just the website. There's no typing anywhere (only preset phrases and emotes), and nicknames are made from word lists. Friends need a friend code plus an accept, and a parent's approval if the family wants that. Kids can block and report. The server mutes a player automatically when 3 different kids report them, and a grown-up dashboard handles everything else.

## What's in here

| | |
|---|---|
| `src/main.ts` | Starts everything: the game (port 8787) and the grown-up dashboard (port 8788) |
| `src/game.ts` | Rooms, friends, labs, races, phrases, reports |
| `src/db.ts` | The SQLite database, data retention and backups |
| `src/validate.ts` | Strict checking of everything a player sends |
| `src/shared.ts` | Message types, preset phrases and emotes. **The website imports this same file**, so both sides always agree |
| `src/admin.ts` | The grown-up dashboard page |
| `test/smoke.ts` | Plays through every feature with pretend kids (`npm test`) |
| `test/loadtest.ts` | 100 pretend kids for a minute, then reports CPU, RAM and bandwidth (`npm run loadtest`) |
| `docs/` | Security program, data retention policy and moderation guide (COPPA asks for the first two in writing) |
| `CLAUDE.md` | Notes for the Claude that looks after the ZimaBlade |

## Hardware

- A ZimaBlade (any model) running CasaOS / ZimaOS or Debian, with Docker installed. CasaOS comes with Docker.
- **RAM:** 8 GB is plenty. The server uses about 100 MB and the container is capped at 1 GB.
- **Storage:** the built-in eMMC works, but an SSD on the SATA port is better for a database that writes all day. The database stays small: even 10,000 kids with big labs is about 200 MB.
- **Internet:** about 4 KB/s upload per kid online. 150 kids is about 5 Mbps up.
- **Power:** a small UPS is a good idea. SQLite is crash-safe, but a UPS keeps the game up through power blips.

## Setup (about 20 minutes)

### 1. Put Science with Violet's domain on Cloudflare (free, one time)

The domain's DNS is at GoDaddy now. Cloudflare Tunnel needs the domain on Cloudflare.

1. Make a free account at cloudflare.com, then **Add a site** → `sciencewithviolet.com` → Free plan.
2. Cloudflare copies the existing DNS records. Check that the GitHub Pages records came across: the four `A` records `185.199.108–111.153` and the `www` CNAME to `<username>.github.io`. Set them to **DNS only (grey cloud)** so GitHub keeps serving the site and its certificate. If the domain receives email, check the `MX` / `TXT` records too.
3. At GoDaddy: **My Products → sciencewithviolet.com → DNS → Nameservers → Change** and enter the two nameservers Cloudflare gives you. It usually goes live in under an hour.

### 2. Make the tunnel

1. In Cloudflare go to **Zero Trust → Networks → Tunnels → Create a tunnel → Cloudflared**. Name it `planet-violet`.
2. Copy the **token**. It's the long string after `--token` in the install command. You don't need to run that command; Docker runs the connector.
3. **Public hostname:** subdomain `play`, domain `sciencewithviolet.com`, service type **HTTP**, URL `violet:8787`.
   (WebSockets are on by default. The website connects to `wss://play.sciencewithviolet.com/ws`.)

### 3. Start it on the ZimaBlade

```sh
# copy this folder to the ZimaBlade, e.g. /DATA/AppData/planet-violet, then:
cd /DATA/AppData/planet-violet
cp .env.example .env
openssl rand -hex 24          # paste this as ADMIN_TOKEN in .env
nano .env                     # paste ADMIN_TOKEN and TUNNEL_TOKEN
mkdir -p data && sudo chown 1000:1000 data   # the server runs as a normal user (uid 1000)
docker compose up -d --build
docker compose logs -f violet # should say "Planet Violet game server on :8787"
```

### 4. Check it

```sh
docker compose exec violet npm test          # 29 checks, all should pass
curl https://play.sciencewithviolet.com/health   # → ok (from any computer)
curl https://play.sciencewithviolet.com/status   # → {"open":true,"online":0,"max":150}
```

Then open **http://zimablade.local:8788** (or the ZimaBlade's IP) on a computer at home and paste the `ADMIN_TOKEN`. That's the grown-up dashboard.

Optional stress test against the real server, from inside the box:

```sh
docker compose exec -e BOTS=100 -e SECS=60 -e URL=ws://127.0.0.1:8787/ws -e ADMIN=http://127.0.0.1:8788 violet npm run loadtest
```

(Bots all come from one address. Raise `MAX_PER_IP` in `.env` temporarily for big tests, then put it back.)

## The grown-up dashboard (port 8788)

- **Online now** and **today's** numbers, plus a 14-day history.
- **Open / close online play**: a kill switch with a message kids see ("Back after lunch!").
- **Announcement**: a preset-style note shown to everyone online right now. **Welcome note**: shown on join.
- **Reports**: who, why, and the last 30 things the reported player did (phrases, emotes, joins). Mute, kick, ban or resolve from there.
- **Players online**: mute, kick or ban anyone.
- **Find a player** by friend code: for a parent's request. Unlock a mute or pause, or **Erase everything**. Parents can also delete from the site themselves.
- **Backup now.**

**Never forward port 8788 on the router, and never add it to the tunnel.** It's for the home network only.

## Updating

Copy the new files over the folder, keeping `.env` and `data/`, then:

```sh
docker compose up -d --build
```

If `src/shared.ts` changed, the website must be redeployed at the same time, because it imports this file from the site repo's `server/` folder. Bump `PROTOCOL` in `shared.ts` when messages change, so kids on an old page are asked to refresh.

## Backups

- Every night the server saves a copy to `data/backups/violet-YYYY-MM-DD.db` and keeps 14 days.
- Copy `data/backups/` somewhere off the ZimaBlade weekly (another drive or NAS). Backups hold kids' nicknames and friend lists, so keep them private, and delete old ones on the same schedule (see `docs/DATA-RETENTION.md`).
- **Restore:** `docker compose stop violet`, copy a backup over `data/violet.db` (delete `violet.db-wal` and `violet.db-shm`), then `docker compose start violet`.

## If you can't use Cloudflare

Tailscale Funnel works too. Run `tailscale funnel 8787` on the ZimaBlade after uncommenting the 8787 port in `docker-compose.yml`. You get a `https://<machine>.<tailnet>.ts.net` address. Build the website with `VITE_MMO_URL=wss://<that address>/ws` and set `TRUST_CLOUDFLARE=0`. With Funnel every visitor appears to come from the same address, so set `MAX_PER_IP=1000`.

## Settings (.env)

| | default | |
|---|---|---|
| `ADMIN_TOKEN` | — | Dashboard password, at least 16 characters. **Required** |
| `TUNNEL_TOKEN` | — | From Cloudflare |
| `ALLOWED_ORIGINS` | sciencewithviolet.com + www | Only these websites can connect |
| `TRUST_CLOUDFLARE` | 1 | Use the tunnel's visitor-address header (safe because 8787 isn't published) |
| `MAX_PLAYERS` | 150 | Kids online at once |
| `MAX_PER_IP` | 40 | Connections from one address (a school shares one) |
| `RETAIN_DAYS` / `REPORT_DAYS` / `BACKUP_DAYS` | 365 / 90 / 14 | Data retention, see `docs/DATA-RETENTION.md` |
| `MUTE_AFTER_REPORTS` | 3 | Different kids reporting the same player in one day → 24 h phrase mute |
| `TICK_MS` | 100 | Position updates (10 a second) |

## Running without Docker (for development)

Needs Node 22.18 or newer (TypeScript runs directly, no build step).

```sh
npm install
npm test
DEV_ORIGINS=1 ADMIN_TOKEN=dev-admin-token-123456 DB_FILE=./data/dev.db npm start
```

Then run the website with `VITE_MMO_URL=ws://localhost:8787/ws npm run dev`.
