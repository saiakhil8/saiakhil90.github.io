// Drive loader for an owner-only app at www.saiakhil.dev/<name>/ (docs/SUBDOMAINS.md).
// Generic copy of Life Quest's loader (saiakhil8/life-quest, extension/src/loader/loader.ts).
//
// This page holds no app code. After Google sign-in it reads the app, packed as one JSON file
// { version, builtAt, js, css }, from the signed-in account's Drive app-data folder and runs it.
// Another account finds no such file. The last app run is kept on the device and opens offline.
// Settings come from config.js (window.DRIVE_APP). No build step: edit config.js only.
(function () {
  "use strict";
  var cfg = window.DRIVE_APP || {};
  var NAME = cfg.title || "App";
  var PREFIX = (cfg.storagePrefix || cfg.name || "app") + ".";
  var TOKEN_KEY = PREFIX + "token"; // { token, expiresAt }: the app can reuse it, so there's no second popup
  var CACHE_KEY = PREFIX + "loader.bundle";
  var FILE = cfg.driveFile || (cfg.name || "app") + "-site.json";
  var SCOPES = ["https://www.googleapis.com/auth/drive.appdata", "https://www.googleapis.com/auth/userinfo.email"].concat(cfg.extraScopes || []);
  var DRIVE = "https://www.googleapis.com/drive/v3";

  function HttpError(status, message) { this.status = status; this.message = message; }

  function root() { return document.getElementById("app"); }

  function show(message, button) {
    root().innerHTML = '<div class="dl-loader"><div class="dl-big"></div><h2></h2><p id="dl-msg"></p>' + (button ? '<button id="dl-btn"></button>' : "") + "</div>";
    root().querySelector(".dl-big").textContent = cfg.icon || "🔒";
    root().querySelector("h2").textContent = NAME;
    document.getElementById("dl-msg").textContent = message;
    if (button) {
      var b = document.getElementById("dl-btn");
      b.textContent = button.label;
      b.addEventListener("click", button.onClick);
    }
  }

  function readCache() { try { var v = localStorage.getItem(CACHE_KEY); return v ? JSON.parse(v) : undefined; } catch (e) { return undefined; } }
  function saveCache(b) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(b)); } catch (e) { /* full: still runs, just not offline */ } }
  function cachedToken() {
    try { var c = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null"); return c && c.expiresAt > Date.now() ? c.token : undefined; } catch (e) { return undefined; }
  }

  function get(url, token) {
    return fetch(url, { headers: { Authorization: "Bearer " + token } }).then(function (res) {
      if (!res.ok) throw new HttpError(res.status, "Google answered " + res.status + " for " + new URL(url).pathname);
      return res;
    });
  }

  function sha256(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.trim().toLowerCase())).then(function (buf) {
      return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    });
  }

  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.onload = resolve;
      s.onerror = function () { reject(new Error("Couldn't load Google sign-in. Check your connection.")); };
      document.head.appendChild(s);
    });
  }

  function requestToken() {
    if (!cfg.googleClientId) return Promise.reject(new Error("This page has no Google client ID yet (config.js)."));
    return loadGis().then(function () {
      return new Promise(function (resolve, reject) {
        google.accounts.oauth2.initTokenClient({
          client_id: cfg.googleClientId,
          scope: SCOPES.join(" "),
          callback: function (r) { r.access_token ? resolve({ token: r.access_token, expiresAt: Date.now() + (r.expires_in || 3600) * 1000 - 60000 }) : reject(new Error(r.error || "Google sign-in failed")); },
          error_callback: function (e) { reject(new Error((e && e.message) || "Google sign-in was closed")); },
        }).requestAccessToken({ prompt: "" });
      });
    });
  }

  function isOwner(token) {
    if (!cfg.ownerEmailSha256) return Promise.resolve(true);
    return get("https://www.googleapis.com/oauth2/v3/userinfo", token).then(function (r) { return r.json(); }).then(function (info) {
      return info.email ? sha256(info.email).then(function (h) { return h === cfg.ownerEmailSha256.toLowerCase(); }) : false;
    });
  }

  function fetchBundle(token, cached) {
    var q = encodeURIComponent("name='" + FILE + "' and trashed=false");
    return get(DRIVE + "/files?spaces=appDataFolder&q=" + q + "&fields=files(id,appProperties)&orderBy=modifiedTime desc", token)
      .then(function (r) { return r.json(); })
      .then(function (list) {
        var file = list.files && list.files[0];
        if (!file) return undefined;
        if (cached && file.appProperties && file.appProperties.version === cached.version) return cached;
        return get(DRIVE + "/files/" + file.id + "?alt=media", token).then(function (r) { return r.json(); });
      });
  }

  function run(b) {
    window.DRIVE_APP_VERSION = b.version;
    var style = document.createElement("style");
    style.textContent = b.css || "";
    document.head.appendChild(style);
    document.body.dataset.mode = "full";
    root().innerHTML = '<p style="padding:2rem">Loading…</p>';
    var s = document.createElement("script");
    s.src = URL.createObjectURL(new Blob([b.js], { type: "text/javascript" }));
    document.body.appendChild(s);
  }

  function open(token) {
    var cached = readCache();
    return isOwner(token).then(function (ok) {
      if (!ok) { sessionStorage.removeItem(TOKEN_KEY); return show("This page is private.", { label: "Use another account", onClick: signIn }); }
      return fetchBundle(token, cached).then(function (bundle) {
        if (!bundle) return show("There's nothing to open in this Google account.", { label: "Use another account", onClick: signIn });
        if (bundle !== cached) saveCache(bundle);
        run(bundle);
      });
    }).catch(function (e) {
      if (e instanceof HttpError && e.status === 401) { sessionStorage.removeItem(TOKEN_KEY); return show("Your Google sign-in expired.", { label: "Sign in with Google", onClick: signIn }); }
      if (cached && !(e instanceof HttpError)) return run(cached); // no connection: the copy on this device still works
      show("Couldn't open " + NAME + ": " + e.message, { label: "Try again", onClick: boot });
    });
  }

  function signIn() {
    requestToken().then(function (t) { sessionStorage.setItem(TOKEN_KEY, JSON.stringify(t)); return open(t.token); })
      .catch(function (e) { show(e.message, { label: "Sign in with Google", onClick: signIn }); });
  }

  function boot() {
    var cached = readCache();
    if (!navigator.onLine) return cached ? run(cached) : show("You're offline, and this device hasn't opened " + NAME + " before.", { label: "Try again", onClick: boot });
    var token = cachedToken();
    if (token) return open(token);
    show(cfg.signInText || "Sign in with Google to open it. The app and your data stay in your own Google Drive.", { label: "Sign in with Google", onClick: signIn });
  }

  boot();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
