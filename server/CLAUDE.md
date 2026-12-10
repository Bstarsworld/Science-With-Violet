# Notes for the Claude looking after the ZimaBlade

You're running **Planet Violet Online**, the multiplayer server for sciencewithviolet.com, a science site for **kids under 13**. The site is built by Bstar (always spelled "Bstar"). Setup steps are in `README.md`. This file covers how to look after the server safely.

## Your job

1. Get it running: Cloudflare Tunnel + `docker compose up -d --build` (README steps 1–4). Bstar may need to do the Cloudflare and GoDaddy clicks; walk them through it.
2. Run `docker compose exec violet npm test` after every start or update. All 29 checks must pass.
3. Keep it healthy:
   - `docker compose ps` should show healthy.
   - `docker compose logs --tail 50 violet` prints a load line every minute (online, CPU, memory, KB/s).
   - Check that `data/backups/` gets a new file every night, and copy backups off the box weekly.
4. Tell Bstar about reports on the dashboard (port 8788) that need a grown-up decision. Don't ban anyone on your own; mute or kick is fine if something is clearly wrong and Bstar isn't around.

## Rules that must never be broken (kids' safety and COPPA)

- **No free text, ever.** Kids talk only with the preset `PHRASES` and `EMOTES` in `src/shared.ts`, and nicknames come only from the `NICK_A` × `NICK_N` word lists. Never add a text field, custom names, custom lab signs, or anything a kid types that another kid sees. New phrases have to be friendly and unable to share personal info (no numbers, places, times or "add me on…").
- **Never collect more.** No names, emails, birthdays, photos, voice, location or device IDs. The privacy policy promises this.
- **Never log or store IP addresses.** They're used in memory only, for the per-address connection limit. Don't add access logs, analytics, error trackers or third-party services that would see kids' traffic.
- **Port 8788 (dashboard) stays on the home network only.** Never forward it on the router or add it to the tunnel. Only `play.sciencewithviolet.com → violet:8787` goes through the tunnel. Don't publish 8787 to the internet any other way.
- **Never print or share `.env`** (ADMIN_TOKEN, TUNNEL_TOKEN), database files or backups.
- **Keep the retention timers on** (`RETAIN_DAYS`, `REPORT_DAYS`, `BACKUP_DAYS`). They're in the written data retention policy (`docs/DATA-RETENTION.md`). If they change, the privacy page on the website has to change too.
- **Parent requests come first.** If a parent emails info@intrepidmediagiant.com to delete their child's data, Bstar gives you the friend code. Use **Find a player → Erase everything** on the dashboard the same day. Copies in nightly backups age out within 14 days, and off-box backup copies must follow the same 14 days.
- **Don't touch the consent check.** `CONSENT_VERSION` in `shared.ts` matches what parents agreed to on the website. Bump it only when the privacy policy's online-play section changes; all families then get asked again.

## Changing code

- TypeScript runs directly on Node 24 (`node src/main.ts`): no build step, erasable syntax only, imports end in `.ts`.
- The website imports `src/shared.ts` from the site repo. If you change messages, phrases or emotes, the same change has to go to the site repo (`server/src/shared.ts` there) and both have to deploy together. Bump `PROTOCOL` so old pages ask kids to reload.
- Add a smoke-test check for anything new. Run `npm test` and `npm run loadtest` before restarting the live server.
- Every message a player sends goes through the token bucket in `game.ts` and a validator in `validate.ts`. Keep it that way: clamp numbers, allowlist strings, cap sizes.

## Handy commands

```sh
docker compose logs --tail 100 violet
docker compose restart violet
docker compose exec violet npm test
curl -s http://127.0.0.1:8788/api/stats -H "Authorization: Bearer $ADMIN_TOKEN"
curl -s -X POST http://127.0.0.1:8788/api/open -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" -d '{"open":false,"msg":"Back soon!"}'
```

(Run the `curl`s from the ZimaBlade, with `ADMIN_TOKEN` loaded from `.env`. Don't echo it.)

## If something goes wrong

- **Kids can't connect:**
  - Check `curl https://play.sciencewithviolet.com/health`, then `docker compose logs tunnel`.
  - If the browser console shows the WebSocket refused (403), check `ALLOWED_ORIGINS`, `MAX_PER_IP` and `MAX_PLAYERS`.
- **Too busy:**
  - The server turns kids away above `MAX_PLAYERS` with a friendly note.
  - Raise it only if the load line stays under about 50% CPU.
  - Each kid needs about 4 KB/s of upload.
- **Something bad is happening:**
  - Flip **Online play off** on the dashboard (the kill switch). Kids keep playing offline.
  - Then tell Bstar.
