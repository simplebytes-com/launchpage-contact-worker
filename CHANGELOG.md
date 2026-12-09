# Changelog

## 2026-12-09 - migrated to the cf CLI

- Added `cloudflare.config.ts`, `cf` as a dev dependency and bumped `wrangler`. `dev`/`deploy` scripts now call `cf`.
- The repo is public, so account-specific values are not committed. `cloudflare.config.ts` reads `CLOUDFLARE_ACCOUNT_ID`, `SUBMISSIONS_KV_ID`, and optional `CONTACT_DOMAIN` / `ALLOWED_ORIGINS` from a gitignored `.env` (template in `.env.example`).
- `cf build` and `cf deploy --dry-run` pass against the live worker's values.
