# Adding an owner-only app (saiakhil.dev/name or name.saiakhil.dev)

Two ways. Prefer the first: it needs no new repo or DNS, and no app code becomes public.

| | A path with a Drive loader | A subdomain |
| --- | --- | --- |
| Address | `www.saiakhil.dev/<name>/` | `<name>.saiakhil.dev` |
| Where the public files live | Folder `<name>/` in this repo | A separate public Pages repo `saiakhil8/<name>` |
| What's public | Only a sign-in page (a few KB) | The whole built app |
| App updates | The app's workflow uploads the build to the owner's Drive | The app's workflow pushes the build to the Pages repo |
| Owner set-up | Google Web client, one saved sign-in, 2 secrets | Pages repo, DNS record, deploy key, Google Web client |
| Example | questgame (Life Quest) | (none yet) |

## A path with a Drive loader (preferred)

```
app repo (private)                                  owner's Google Drive                 this repo (public)
  push -> workflow: test, build, pack one file  -->  app-data folder: <name>-site.json
                                                                ^ read after sign-in
                                     www.saiakhil.dev/<name>/  (loader: sign-in page) <-- folder <name>/ on master
```

How it keeps the app private: the loader page signs in with Google (scope `drive.appdata`) and reads the packed
app from that account's hidden app-data folder, which only the app's Google Cloud project can open. Anyone else
who signs in has no such file and gets nothing. The last app run is cached on the device, so it opens offline.

Worked example, to copy: `saiakhil8/life-quest`, branch `google-drive`: `extension/src/loader/` (page, script,
service worker), `extension/scripts/upload-site.mjs`, `extension/scripts/drive-sign-in.mjs`,
`.github/workflows/site.yml`, and its guide `docs/SITE.md` (set-up steps and debugging).

Steps, marked **(agent)** or **(owner)**:

1. **(agent) Build the app to static files and pack it** as one JSON file `{ version, builtAt, js, css }`
   (Life Quest: `npm run build:web` → `dist-web/site-bundle.json`). One script bundle and one stylesheet; no other
   files it fetches at runtime from the site.
2. **(agent) Copy the loader** and rename its constants: the Drive file name (`<name>-site.json`), the cache key,
   the title. Keep its rules: no app code in it, `noindex`, run the cached copy only when the network fails.
3. **(agent) Add the workflow** to the app repo: test, build, upload to Drive (skip with a notice while the
   secrets are missing, so it stays green), and optionally sync `dist-loader/` into this repo's `<name>/` folder.
4. **(owner) Google Cloud** (same project as the app): a Web application OAuth client with JavaScript origin
   `https://www.saiakhil.dev` and redirect URI `http://localhost:8765`; consent screen **In production** (only
   non-sensitive scopes, no review; Testing would expire the saved sign-in every 7 days).
5. **(owner) Saved sign-in:** run the app's `drive-sign-in` script on their computer and store the refresh token and
   client secret as Actions secrets in the app repo; the client ID as an Actions variable.
6. **(owner) Publish the folder:** merge the `<name>/` folder into `master` here (an agent prepares it on a branch).
   Optional auto-sync: a deploy key with write access on this repo, private half as secret `SITE_DEPLOY_KEY` in the
   app repo, variable `SITE_REPO` = `saiakhil8/saiakhil90.github.io`.
7. **(agent) Register it** in [subdomains.json](../subdomains.json) under `paths`. Don't link it from the main site.

Things to know:
- The path shares the `www.saiakhil.dev` origin with the main site and every other path, so they share browser
  storage. Keep keys prefixed per app (Life Quest uses `lifequest.`), and never add third-party scripts to this repo.
- The folder is served by this repo's GitHub Pages (Jekyll). Don't start file or folder names with `_`.

## A subdomain

Pattern: **the app's own repo builds the site and pushes the built files to a small Pages repo** that serves
`name.saiakhil.dev`. The site is always the app's code; nobody edits the Pages repo by hand. The whole built app is public.

```
app repo (private, e.g. saiakhil8/life-quest)      Pages repo (saiakhil8/name)           DNS
  push -> .github/workflows/site.yml  --deploy key-->  index.html, *.js, CNAME  <-- GitHub Pages <-- name CNAME saiakhil8.github.io
```

Use this only when an app must have its own hostname. No app uses it yet; life-quest's git history (before the
Drive loader) has a working example of this workflow.

### Steps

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
| No app code in the files (Drive loader) | Strangers get a sign-in page and nothing else. | Path apps only: the app is in the owner's Drive. |
| No data in the files | The page is an empty shell without the owner's sign-in. | Data lives in the owner's **Google Drive app-data folder** (scope `drive.appdata`), which only that app can read, plus the browser's local storage. Never commit data or secrets to the app's build. |
| Google refuses other accounts | Nobody else can sign in at all. | Subdomain apps: the OAuth consent screen stays in **Testing** with only the owner as a test user. (Drive loader apps publish it instead, see above: the missing Drive file already keeps others out.) |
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
| Path app: "There's nothing to open in this Google account" | The app's build hasn't been uploaded to that account's Drive yet; see the app's own guide (Life Quest: docs/SITE.md > Debugging). |
| Path app: 404 at saiakhil.dev/name/ | The `<name>/` folder isn't on `master` yet, or a name starts with `_` (Jekyll hides it). |
| Main site broke | Only `master` of this repo serves www; check `CNAME` still says `www.saiakhil.dev`. |
