// Puts an app build into your Drive's app-data folder, where its Drive loader
// (saiakhil.dev/<name>/) reads it after you sign in. The app repo's workflow runs this on each push.
//   node upload-to-drive.mjs <bundle.json> <drive file name, e.g. mywallet-site.json>
//
// Needs (docs/SUBDOMAINS.md):
//   GOOGLE_CLIENT_ID      the site's OAuth client (Web application)
//   GOOGLE_CLIENT_SECRET  that client's secret
//   GOOGLE_REFRESH_TOKEN  from drive-sign-in.mjs or the OAuth Playground, signed in as you
// Only the drive.appdata scope is used: it can see this app's own hidden folder and nothing else in your Drive.
import { readFileSync } from "node:fs";

const FILE = process.argv[3] || process.env.DRIVE_FILE;
const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret, GOOGLE_REFRESH_TOKEN: refresh } = process.env;
const path = process.argv[2];

if (!path || !FILE) {
  console.error("Usage: node upload-to-drive.mjs <bundle.json> <drive file name>");
  process.exit(2);
}
if (!id || !secret || !refresh) {
  console.error("Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN (docs/SUBDOMAINS.md).");
  process.exit(2);
}

async function ok(res, what) {
  if (res.ok) return res;
  const body = await res.text();
  const hint = body.includes("unauthorized_client")
    ? `\nThe refresh token was made with a different OAuth client than ${id.slice(0, 12)}… Make it again with exactly this client ID and its secret (docs/SUBDOMAINS.md, Drive token).`
    : body.includes("invalid_grant")
      ? "\nThe saved sign-in was revoked or expired (Testing-mode apps expire it after 7 days). Make a new one (docs/SUBDOMAINS.md, Drive token)."
      : body.includes("invalid_client")
        ? "\nThe client secret doesn't match the client ID. Check GOOGLE_WEB_CLIENT_SECRET."
        : "";
  throw new Error(`${what}: ${res.status} ${body.slice(0, 300)}${hint}`);
}

const tokenRes = await ok(
  await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }),
  }),
  "Google sign-in (refresh token)",
);
const { access_token: token } = await tokenRes.json();
const auth = { Authorization: `Bearer ${token}` };

const content = readFileSync(path, "utf8");
const { version } = JSON.parse(content);
if (!version) throw new Error(`${path} has no version; see the bundle format in docs/SUBDOMAINS.md`);

const q = encodeURIComponent(`name='${FILE}' and trashed=false`);
const list = await (await ok(await fetch(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)`, { headers: auth }), "Find the file")).json();
const existing = list.files?.[0]?.id;

const meta = existing ? { appProperties: { version } } : { name: FILE, parents: ["appDataFolder"], mimeType: "application/json", appProperties: { version } };
const boundary = "lifequest" + Math.random().toString(36).slice(2);
const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${boundary}--`;
const url = existing
  ? `https://www.googleapis.com/upload/drive/v3/files/${existing}?uploadType=multipart&fields=id,modifiedTime`
  : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;
const res = await ok(await fetch(url, { method: existing ? "PATCH" : "POST", headers: { ...auth, "content-type": `multipart/related; boundary=${boundary}` }, body }), "Upload");
const done = await res.json();
console.log(`Uploaded version ${version} (${(content.length / 1024).toFixed(0)} KB) to your Drive app-data folder, file ${done.id}, at ${done.modifiedTime}.`);
