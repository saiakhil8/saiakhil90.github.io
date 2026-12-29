// Adds an owner-only app at www.saiakhil.dev/<name>/ from templates/drive-app (docs/SUBDOMAINS.md).
//   node scripts/new-app.mjs <name> --title "My App" [--client-id ID] [--source owner/repo] [--stores "what it keeps"]
// Writes <name>/ (the loader page: no app code) and adds the app to apps.json. Review, then commit on a branch:
// pushing <name>/ to master puts the sign-in page live.
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [name, ...rest] = process.argv.slice(2);
const opt = (k, d = "") => { const i = rest.indexOf(`--${k}`); return i >= 0 ? rest[i + 1] : d; };
if (!name || !/^[a-z][a-z0-9-]{1,30}$/.test(name)) {
  console.error('Usage: node scripts/new-app.mjs <name: lowercase letters, digits, dashes> --title "Title" [--client-id ID] [--source owner/repo] [--stores "..."]');
  process.exit(2);
}
if (existsSync(name)) { console.error(`${name}/ already exists.`); process.exit(1); }
const title = opt("title", name);
const vars = {
  __NAME__: name,
  __TITLE__: title,
  __CLIENT_ID__: opt("client-id"),
  __DATE__: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  __WHAT_IT_STORES__: opt("stores", "TODO: say what the app keeps, in plain words."),
};
cpSync("templates/drive-app/loader", name, { recursive: true });
for (const f of readdirSync(name)) {
  const p = join(name, f);
  let s = readFileSync(p, "utf8");
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(k, v.replace(/[<>&"]/g, ""));
  writeFileSync(p, s);
}
const apps = JSON.parse(readFileSync("apps.json", "utf8"));
apps.paths.push({
  name,
  url: `https://www.saiakhil.dev/${name}/`,
  what: title,
  folder: `${name}/ (the Drive loader only; no app code)`,
  source: { repo: opt("source", "TODO"), workflow: ".github/workflows/publish-site.yml", driveFile: `${name}-site.json` },
  access: "owner-only: the app and data are in the owner's Drive app-data folder",
  status: "loader written; needs the app's web bundle, Google client, secrets, and a merge to master",
});
writeFileSync("apps.json", JSON.stringify(apps, null, 2) + "\n");
console.log(`Wrote ${name}/ and added it to apps.json.${vars.__CLIENT_ID__ ? "" : ` Fill googleClientId in ${name}/config.js.`}
Next: docs/SUBDOMAINS.md, "Adding another app" (the app repo's bundle, workflow and Google set-up).`);
