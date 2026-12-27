# saiakhil.dev (CLAUDE.md mirrors AGENTS.md; keep them the same)

This repo is the public personal site **www.saiakhil.dev**, served by GitHub Pages from the `master`
branch (see `CNAME`). It is a static template: `index.html`, `assets/`, `portfolio-details.html`.

## Rules

1. **Don't break the main site.** Changes to `index.html`, `assets/` or `CNAME` go to `master` only when the
   owner asks for them. Never change or delete `CNAME`.
2. **The main site is the only public part.** Every other `*.saiakhil.dev` is for the owner alone; see
   [docs/SUBDOMAINS.md](docs/SUBDOMAINS.md#access-owner-only) for what that means on GitHub Pages and how it's done.
3. **Subdomains don't live in this repo.** GitHub Pages serves one custom domain per repository, so each
   subdomain is its own Pages repo, filled by a workflow in the app's source repo. This repo keeps the
   instructions, the template and the list ([subdomains.json](subdomains.json)).
4. **No secrets or personal data here.** This repo is public. Deploy keys go in the source repo's Actions
   secrets; OAuth client IDs (public by design) go in Actions variables; an owner email only ever as a SHA-256 hash.
5. **Things only the owner can do:** create repos, DNS records, deploy keys, Google Cloud clients, and turn on
   Pages. Prepare everything else and tell the owner the exact steps.

## Tasks

| Task | Read |
| --- | --- |
| Add a new subdomain (e.g. questgame.saiakhil.dev) | [docs/SUBDOMAINS.md](docs/SUBDOMAINS.md) |
| Something on a subdomain doesn't load | [docs/SUBDOMAINS.md#debugging](docs/SUBDOMAINS.md#debugging) |
| Edit the main site | `index.html` on `master`, only on request |
