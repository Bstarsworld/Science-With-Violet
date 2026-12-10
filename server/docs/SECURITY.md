# Written information security program — Planet Violet Online

**Operator:** Intrepid Media Giant (Science with Violet) · **Effective:** December 8, 2026 · **Review:** at least once a year, and after any incident or big change

COPPA (16 CFR 312.8, as amended in 2025) requires operators of child-directed services to keep a written program that protects the confidentiality, security and integrity of children's personal information. This is that program. It is kept short on purpose, so it is actually followed.

## 1. Who is responsible

- **Program owner:** Bstar, for Intrepid Media Giant. They decide policy, handle parent requests, review reports and run the yearly review.
- **Day-to-day operator:** the server administrator (Bstar, or an assistant acting for them, including the Claude on the ZimaBlade). They keep the server patched, backed up and monitored, under the rules in `CLAUDE.md`.

## 2. What we hold (data inventory)

Only for kids whose parent or guardian turned online play on:

| Data | Why | Where |
|---|---|---|
| Random player number + a hashed sign-in key | So the same scientist comes back (internal operations) | `players` table. The key itself stays on the family's device; only its SHA-256 hash is stored |
| Word-list nickname and friend code | Shown to other kids; used to add friends | `players` |
| Scientist look, rocket, shared lab layout | Shown to other kids in the game | `players` (allowlisted values only) |
| Family settings (friends only, races on or off) and the consent version | To honor the parent's choices | `players` |
| Friend list, friend requests, blocks | Friends feature and safety | `friends`, `requests`, `blocks` |
| Reports, with the reported player's last 30 game actions | Moderation | `reports` |
| Daily totals (counts only) | Capacity planning | `daily` |

We **do not** collect names, emails, birthdays, photos, voice, precise location or device IDs. Kids cannot type messages. IP addresses are held **in memory only** while connected, to limit connections per address, and are never written to disk or logs.

## 3. Safeguards

**Access**
- The database lives only on the ZimaBlade, in the home office.
- The dashboard (port 8788) is reachable only on the home network and needs a 48-character random token, compared in constant time.
- Router ports stay closed. The public game connection comes in only through an outbound Cloudflare Tunnel, with encryption (TLS) from the child's browser to Cloudflare and through the tunnel.
- The server runs as a non-root user inside a container with a memory cap.
- Secrets are kept in `.env` only: never in code, chat, email or Git.

**Input handling**
- Every message is size-limited, rate-limited (token bucket, with a kick on abuse) and checked against allowlists.
- Only the Science with Violet website may connect (origin check).
- Free text is impossible by design.

**Data minimization**
- See section 2. The look and lab data are allowlisted, so nothing personal can be smuggled into them.

**Retention and deletion**
- See `DATA-RETENTION.md`. Deletion is automatic on schedule, and parents can delete instantly from the site.

**Backups**
- Nightly local snapshots, kept 14 days.
- Off-device copies are stored encrypted or on a private drive, and are pruned on the same schedule.

**Updates**
- Apply OS and Docker updates monthly, and patch Node and the `ws` library when a security fix is released (`npm audit`).
- Rebuild the image after updates.

**Monitoring**
- A one-line load log every minute (counts only), the dashboard, and a container health check.

## 4. Service providers

| Provider | Role | What they can see |
|---|---|---|
| Cloudflare | Tunnel / DNS | Encrypted connections and visitor IP addresses, under Cloudflare's own privacy terms. No game data is stored there |
| GitHub Pages | Hosts the website files | Standard web requests. No game data |

Any new provider that could touch children's information needs a written check that it protects the data, and must be listed in the privacy policy before use.

## 5. Risk assessment (reviewed yearly)

| Risk | Control |
|---|---|
| A stranger contacts a child | No free text; nicknames from word lists; friends need a code plus an accept; optional parent approval; friends-only mode; block, report and auto-mute; recent-action logs for review |
| The database leaks | Minimal data; no contact info; hashed keys; LAN-only dashboard; no open ports |
| A stolen family key | It can only restore that nickname. Parents can delete and start over |
| Abuse or flooding | Per-address and total caps, rate limits, kick, ban, kill switch |
| Hardware failure | Nightly backups, plus weekly off-device copies |
| A provider changes its terms | Yearly review of section 4 |

## 6. If something goes wrong (incident response)

1. **Contain:** flip **Online play off** on the dashboard (the kill switch). If needed, stop the tunnel (`docker compose stop tunnel`).
2. **Assess:** what data, how many kids, since when. Keep the logs and a copy of the database for the investigation.
3. **Fix:** rotate `ADMIN_TOKEN` and `TUNNEL_TOKEN`, patch, and restore from a clean backup if needed.
4. **Notify:** tell affected parents through the website notice and email where we have it. Follow any state breach-notification laws (California Civil Code 1798.82) and consider notifying the FTC. Get legal advice.
5. **Learn:** write down what happened and update this program.

## 7. Yearly review checklist

- [ ] The data inventory still matches the code (`src/db.ts`, `src/validate.ts`)
- [ ] Retention timers are on, and the backups prune
- [ ] The tokens have been rotated
- [ ] Software is up to date; `npm audit` is clean
- [ ] The privacy policy matches what we actually do
- [ ] Provider list re-checked
