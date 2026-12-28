# HANDOFF — GitHub Profile Animated SVG Cards (`aiThss`)

## User Requirements (Verbatim Checklist)
- [x] Reference: `https://share.trinhhao.tech/tai-nguyen/github-profile-readme#noi-dung` ("GitHub profile tự dựng lên từ những ô vuông")
- [x] Source photo: `C:\Users\aiThs\Pictures\IMG20250921221356.jpg` -> studio cutout via Nano Banana + tight 1:1 crop into `profile/avatar.jpg`
- [x] Header name updated to `AITHS` in `profile/config.json`
- [x] Node.js ES modules, no framework, pinned exact versions (`sharp@0.35.6`, `simple-icons@16.42.0`, `subset-font@2.10.0`, `@fontsource/jetbrains-mono@6.0.1`) + `package-lock.json`
- [x] `profile/config.json` (single editable config file for `aiThss`)
- [x] `profile/fetch.mjs` (GitHub GraphQL API -> `profile/data/github.json`, exits 0 cleanly without token)
- [x] `profile/render.mjs` (renders all 9 card types x light/dark = 30 SVGs into `profile/cards/` with embedded base64 subsetted JetBrains Mono + pure CSS animations + `prefers-reduced-motion` support + `README.md`)
- [x] `.github/workflows/profile-cards.yml` (daily cron + manual dispatch + push to `profile/**` excluding `profile/cards/**`, `contents: write`)
- [x] `.gitignore` (`node_modules/`, `profile/data/`)
- [x] Local preview server (`profile/preview.mjs`) + one-click launcher (`chay_xem_truoc.bat`)
- [ ] Push to `github.com/aiThss/aiThss` (intentionally held until user reviews preview)

## Current State
- All files created in `d:\memory\profile`.
- Real GitHub stats fetched locally via `gh auth token` into gitignored `profile/data/github.json` (1,097 commits, 16 PRs, 17 repos, 1,130 contributions, 16-day longest streak).

## Commands
- Fetch stats (requires `GITHUB_TOKEN`): `npm run fetch`
- Render cards + `README.md`: `npm run render`
- Run local preview at `http://127.0.0.1:4321`: `npm run preview` (or double-click `chay_xem_truoc.bat`)

## Gotchas
- `profile/data/github.json` is gitignored; without it, `render.mjs` gracefully uses sample data with a `Sample data` badge.
- `aiThss/aiThss` repository does not yet exist on GitHub; user should review preview first, then create/push `aiThss/aiThss` (can be automated with `gh repo create aiThss/aiThss --public --source=. --push`).
