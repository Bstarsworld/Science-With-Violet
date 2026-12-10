# Data retention policy — Planet Violet Online

**Operator:** Intrepid Media Giant (Science with Violet) · **Effective:** December 8, 2026

COPPA (16 CFR 312.10, as amended in 2025) says we keep children's personal information only as long as reasonably necessary for the purpose it was collected for. We must also publish a written retention policy. This is it, and the privacy policy on the website summarizes it.

## Why we keep anything

So a child's scientist, friends and shared lab are still there next time they play, and so we can keep play safe (reports, blocks).

## How long

| Data | Kept for | How it's deleted |
|---|---|---|
| A player and everything linked to them (nickname, friend code, look, rocket, lab, settings, friends, requests, blocks) | **12 months after they last played** | The automatic nightly sweep (`RETAIN_DAYS=365`) |
| Friend requests nobody answered | **30 days** | Nightly sweep |
| Reports and the recent actions saved with them | **90 days** | Nightly sweep (`REPORT_DAYS=90`) |
| Database backups | **14 days** | Nightly prune (`BACKUP_DAYS=14`). Off-device copies follow the same 14 days |
| Daily totals (counts only, nothing about any child) | About 13 months | Nightly sweep. Not personal information |
| IP addresses | **Never stored**; held in memory only while connected | Gone at disconnect |

## Deleting sooner

- **A parent, on the site:** Grown-ups → **Delete everything**. This erases the player, friends, requests, blocks and reports about or by them from the live database, right away.
- **A parent, by email** (info@intrepidmediagiant.com): an admin uses **Find a player → Erase everything** on the dashboard the same day. Copies in backups age out within 14 days.
- **A parent pauses online play:** nothing more is sent. The server data ages out after 12 months of no play, unless the parent chooses **Delete everything**.

## Checking it works

The dashboard shows totals. Each yearly security review (`SECURITY.md`) confirms the sweep ran: no player older than 12 months since last play, and no report older than 90 days.
