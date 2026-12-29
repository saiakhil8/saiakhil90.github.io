"use strict";
(() => {
  // src/platform/gis.ts
  var TOKEN_KEY = "lifequest.token";
  function loadGis() {
    const g = globalThis;
    if (g.google?.accounts?.oauth2) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Couldn't load Google sign-in. Check your connection."));
      document.head.appendChild(s);
    });
  }
  async function requestToken(clientId, scopes) {
    if (!clientId) throw new Error("This site has no Google client ID yet (config.js).");
    await loadGis();
    const oauth2 = globalThis.google.accounts.oauth2;
    return new Promise((resolve, reject) => {
      const client = oauth2.initTokenClient({
        client_id: clientId,
        scope: scopes.join(" "),
        callback: (r) => r.access_token ? resolve({ token: r.access_token, expiresAt: Date.now() + (r.expires_in ?? 3600) * 1e3 - 6e4 }) : reject(new Error(r.error ?? "Google sign-in failed")),
        error_callback: (e) => reject(new Error(e?.message ?? "Google sign-in was closed"))
      });
      client.requestAccessToken({ prompt: "" });
    });
  }

  // src/loader/loader.ts
  var SITE_FILE = "life-quest-site.json";
  var CACHE_KEY = "lifequest.loader.bundle";
  var SCOPES = ["https://www.googleapis.com/auth/drive.appdata", "https://www.googleapis.com/auth/userinfo.email"];
  var DRIVE = "https://www.googleapis.com/drive/v3";
  var config = () => globalThis.LIFE_QUEST_CONFIG ?? { googleClientId: "" };
  var HttpError = class extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  };
  function root() {
    return document.getElementById("app");
  }
  function show(message, button) {
    root().innerHTML = `<div class="lq-loader"><div class="lq-big">\u{1F3AF}</div><h2>Life Quest</h2><p id="lq-msg"></p>${button ? `<button id="lq-btn"></button>` : ""}</div>`;
    document.getElementById("lq-msg").textContent = message;
    if (button) {
      const b = document.getElementById("lq-btn");
      b.textContent = button.label;
      b.addEventListener("click", button.onClick);
    }
  }
  function readCache() {
    try {
      const v = localStorage.getItem(CACHE_KEY);
      return v ? JSON.parse(v) : void 0;
    } catch {
      return void 0;
    }
  }
  function saveCache(b) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(b));
    } catch {
    }
  }
  function cachedToken() {
    try {
      const c = JSON.parse(sessionStorage.getItem(TOKEN_KEY) ?? "null");
      return c && c.expiresAt > Date.now() ? c.token : void 0;
    } catch {
      return void 0;
    }
  }
  async function get(url, token) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new HttpError(res.status, `Google answered ${res.status} for ${new URL(url).pathname}`);
    return res;
  }
  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.trim().toLowerCase()));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function isOwner(token) {
    const want = config().ownerEmailSha256;
    if (!want) return true;
    const info = await (await get("https://www.googleapis.com/oauth2/v3/userinfo", token)).json();
    return !!info.email && await sha256(info.email) === want.toLowerCase();
  }
  async function fetchBundle(token, cached) {
    const q = encodeURIComponent(`name='${SITE_FILE}' and trashed=false`);
    const list = await (await get(`${DRIVE}/files?spaces=appDataFolder&q=${q}&fields=files(id,appProperties)&orderBy=modifiedTime desc`, token)).json();
    const file = list.files?.[0];
    if (!file) return void 0;
    if (cached && file.appProperties?.version === cached.version) return cached;
    return await (await get(`${DRIVE}/files/${file.id}?alt=media`, token)).json();
  }
  function run(b) {
    globalThis.LIFE_QUEST_SITE_VERSION = b.version;
    const style = document.createElement("style");
    style.textContent = b.css;
    document.head.appendChild(style);
    document.body.dataset.mode = "full";
    root().innerHTML = `<p style="padding:2rem">Loading\u2026</p>`;
    const s = document.createElement("script");
    s.src = URL.createObjectURL(new Blob([b.js], { type: "text/javascript" }));
    document.body.appendChild(s);
  }
  async function open(token) {
    const cached = readCache();
    try {
      if (!await isOwner(token)) {
        sessionStorage.removeItem(TOKEN_KEY);
        return show("This page is private.", { label: "Use another account", onClick: signIn });
      }
      const bundle = await fetchBundle(token, cached);
      if (!bundle) return show("There's nothing to open in this Google account.", { label: "Use another account", onClick: signIn });
      if (bundle !== cached) saveCache(bundle);
      run(bundle);
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        return show("Your Google sign-in expired.", { label: "Sign in with Google", onClick: signIn });
      }
      if (cached && !(e instanceof HttpError)) return run(cached);
      show(`Couldn't open Life Quest: ${e.message}`, { label: "Try again", onClick: () => boot() });
    }
  }
  async function signIn() {
    try {
      const t = await requestToken(config().googleClientId, SCOPES);
      sessionStorage.setItem(TOKEN_KEY, JSON.stringify(t));
      await open(t.token);
    } catch (e) {
      show(e.message, { label: "Sign in with Google", onClick: signIn });
    }
  }
  async function boot() {
    const cached = readCache();
    if (!navigator.onLine) {
      return cached ? run(cached) : show("You're offline, and this device hasn't opened Life Quest before.", { label: "Try again", onClick: () => boot() });
    }
    const token = cachedToken();
    if (token) return open(token);
    show("Sign in with Google to open your goals. The app and your data stay in your own Google Drive.", { label: "Sign in with Google", onClick: signIn });
  }
  if (!globalThis.__LQ_LOADER_TEST__) {
    boot();
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {
    });
  }
})();
