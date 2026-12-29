# saiakhil.dev (CLAUDE.md mirrors AGENTS.md; keep them the same)

This repo is the public personal site **www.saiakhil.dev**, served by GitHub Pages from the `master`
branch (see `CNAME`). It is a static template: `index.html`, `assets/`, `portfolio-details.html`.

## Rules

1. **Don't break the main site.** Changes to `index.html`, `assets/` or `CNAME` go to `master` only when the
   owner asks for them. Never change or delete `CNAME`.
2. **The main site is the only public part.** Every app at a path (`saiakhil.dev/<name>/`) or a subdomain (`*.saiakhil.dev`) is for the owner alone; see
   [docs/SUBDOMAINS.md](docs/SUBDOMAINS.md#access-owner-only) for what that means on GitHub Pages and how it's done.
3. **Owner-only apps go at a path, as a Drive loader** (preferred): `saiakhil.dev/<name>/` is a folder in this
   repo holding only a sign-in page; the app itself is fetched from the owner's Google Drive after sign-in, so
   no app code is public. A **subdomain** (`<name>.saiakhil.dev`) needs its own Pages repo, because GitHub Pages
   serves one custom domain per repository. Both are in [docs/SUBDOMAINS.md](docs/SUBDOMAINS.md); every app is
   listed in [apps.json](apps.json).
4. **App folders are written by workflows.** A folder like `questgame/` is built in the app's own repo and synced
   here; don't edit it by hand. Pushing a new folder to `master` publishes it, so do that only when the owner asks.
5. **No secrets or personal data here.** This repo is public. Deploy keys go in the source repo's Actions
   secrets; OAuth client IDs (public by design) go in Actions variables; an owner email only ever as a SHA-256 hash.
6. **Things only the owner can do:** create repos, DNS records, deploy keys, Google Cloud clients, and turn on
   Pages. Prepare everything else and tell the owner the exact steps.

## Tasks

| Task | Read |
| --- | --- |
| Add an owner-only app at a path (e.g. saiakhil.dev/questgame) | [docs/SUBDOMAINS.md#adding-another-app](docs/SUBDOMAINS.md#adding-another-app); start with `node scripts/new-app.mjs <name> --title "..."` (kit: `templates/drive-app/`) |
| Add a subdomain (e.g. name.saiakhil.dev) | [docs/SUBDOMAINS.md#a-subdomain](docs/SUBDOMAINS.md#a-subdomain) |
| Something doesn't load | [docs/SUBDOMAINS.md#debugging](docs/SUBDOMAINS.md#debugging) |
| Edit the main site | `index.html` on `master`, only on request |
