// One-time: sign in as yourself and print a refresh token for the GitHub workflow, so it can put
// each new build of the website into your Drive (upload-to-drive.mjs). Run it on your computer:
//
//   GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... node drive-sign-in.mjs
//
// The client is the site's Web application client; add http://localhost:8765 to its
// "Authorized redirect URIs" first. Save the printed token as the GitHub secret
// GOOGLE_DRIVE_REFRESH_TOKEN, and nowhere else. It can only reach this app's hidden Drive folder.
import { createServer } from "node:http";

const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) {
  console.error("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (the site's Web application client).");
  process.exit(2);
}
const redirect = "http://localhost:8765";
const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
auth.search = new URLSearchParams({
  client_id: id,
  redirect_uri: redirect,
  response_type: "code",
  scope: "https://www.googleapis.com/auth/drive.appdata",
  access_type: "offline",
  prompt: "consent",
}).toString();

const server = createServer(async (req, res) => {
  const code = new URL(req.url, redirect).searchParams.get("code");
  if (!code) return res.end("No code in this request.");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: redirect, grant_type: "authorization_code" }),
  });
  const t = await r.json();
  res.end(t.refresh_token ? "Done. Go back to the terminal." : "No refresh token came back; see the terminal.");
  if (t.refresh_token) console.log(`\nRefresh token (save as the GitHub secret GOOGLE_DRIVE_REFRESH_TOKEN):\n\n${t.refresh_token}\n`);
  else console.error("Google answered:", t);
  server.close();
});
server.listen(8765, () => console.log(`Open this link and sign in as yourself:\n\n${auth}\n`));
