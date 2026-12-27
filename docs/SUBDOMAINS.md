# Adding a subdomain (name.saiakhil.dev)

Pattern: **the app's own repo builds the site and pushes the built files to a small Pages repo** that serves
`name.saiakhil.dev`. The site is always the app's code; nobody edits the Pages repo by hand.

```
app repo (private, e.g. saiakhil8/life-quest)      Pages repo (saiakhil8/name)           DNS
  push -> .github/workflows/site.yml  --deploy key-->  index.html, *.js, CNAME  <-- GitHub Pages <-- name CNAME saiakhil8.github.io
```

Worked example: questgame.saiakhil.dev from `saiakhil8/life-quest` (branch `google-drive`); its own guide is
`docs/SITE.md` in that repo.

## Steps

Mark each step **(agent)** or **(owner)**. Agents prepare; the owner clicks.

1. **(agent) Make the app build to static files.** One command producing a folder with `index.html`
   (e.g. `npm run build:web` → `dist-web/`). Relative paths only (the site is served from `/`). Add
   `<meta name="robots" content="noindex, nofollow">`.
2. **(agent) Add the deploy workflow** to the app repo: copy [templates/deploy-to-pages.yml](../templates/deploy-to-pages.yml),
   set `SUBDOMAIN`, the build command and the output folder, and limit `on.push.branches` to the branch the site
   comes from. It writes `CNAME`, `.nojekyll` and a `robots.txt` that disallows crawling.
3. **(owner) Create the Pages repo** `saiakhil8/<name>` with a README. It must be **public** on a free GitHub plan
   (private Pages needs GitHub Pro); it only ever holds built files, so check the build has no secrets or data.
   Settings > Pages > Source: Deploy from a branch, `main`, `/ (root)`.
4. **(owner) Deploy key.** `ssh-keygen -t ed25519 -f deploy_<name> -N ""`. Pages repo > Settings > Deploy keys >
   add the `.pub` with **Allow write access**. App repo > Settings > Secrets and variables > Actions:
   secret `SITE_DEPLOY_KEY` (the private file), variable `SITE_REPO` = `saiakhil8/<name>` (names the template uses;
   an app repo with several sites prefixes them, as life-quest does with `QUESTGAME_DEPLOY_KEY` / `QUESTGAME_REPO`).
   Delete both files.
5. **(owner) DNS.** At saiakhil.dev's DNS provider: `CNAME <name> → saiakhil8.github.io` (TTL default).
   Once: verify saiakhil.dev under GitHub > Settings > Pages > Verified domains, so no other account can take a
   subdomain that points at GitHub.
6. **(owner) Run the workflow** (Actions > the deploy workflow > Run workflow). Then Pages repo > Settings > Pages:
   custom domain should read `<name>.saiakhil.dev` (from the CNAME file); tick **Enforce HTTPS** when offered
   (the certificate can take up to an hour).
7. **(agent) Register it** in [subdomains.json](../subdomains.json). Don't link private subdomains from the public
   main site.

## Access: owner only

GitHub Pages has no login: anyone with the address can download the files. So "only the owner" is built in layers:

| Layer | What it does | How |
| --- | --- | --- |
| No data in the files | The page is an empty shell without the owner's sign-in. | Data lives in the owner's **Google Drive app-data folder** (scope `drive.appdata`), which only that app can read, plus the browser's local storage. Never commit data or secrets to the app's build. |
| Google refuses other accounts | Nobody else can sign in at all. | The Google Cloud OAuth consent screen stays in **Testing** with only the owner as a test user. |
| The page refuses other accounts | Belt and braces. | The app compares SHA-256 of the signed-in email with a configured hash (Life Quest: `ownerEmailSha256`) and signs anyone else out. |
| Not findable | Keeps it out of search results. | `noindex` meta tag and `robots.txt` (the template writes it). |
| Page itself hidden (optional) | Others can't even load the files. | Put **Cloudflare Access** (free for one user) in front: move saiakhil.dev's DNS to Cloudflare, proxy the subdomain, add an Access application allowing only the owner's email. Pages keeps serving behind it. |

An app that needs a server-side secret (an API key) can't be a Pages site: host it elsewhere (e.g. Cloud Run,
like mycards) and still register it in `subdomains.json`.

## Debugging

| Symptom | Check |
| --- | --- |
| `name.saiakhil.dev` doesn't resolve | `dig +short name.saiakhil.dev CNAME` should print `saiakhil8.github.io.`; wait for DNS TTL. |
| GitHub 404 "There isn't a GitHub Pages site here" | Pages not enabled on the Pages repo, or its `CNAME` file is missing/different; run the deploy workflow again. |
| Custom domain keeps clearing in Settings | The workflow must write `CNAME` on every deploy (the template does). |
| HTTPS warning | Certificate still being issued; Enforce HTTPS unavailable until then. Remove and re-add the custom domain if stuck over a day. |
| Old version shows | The app's service worker serves its cache until it updates; reload twice, or bump the version (Life Quest uses the commit id). |
| Workflow fails at "Push to the Pages repo" | Deploy key missing, read-only, or added to the wrong repo; secret name must match the workflow. |
| Sign-in popup fails | The site's address must be an authorized JavaScript origin on the app's Web OAuth client. |
| Main site broke | Only `master` of this repo serves www; check `CNAME` still says `www.saiakhil.dev`. |
