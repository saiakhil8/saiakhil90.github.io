// Settings for this app's Drive loader. Public by design: nothing here is a secret.
window.DRIVE_APP = {
  name: "__NAME__",              // folder name, saiakhil.dev/__NAME__/
  title: "__TITLE__",            // shown on the sign-in page
  icon: "🔒",
  googleClientId: "__CLIENT_ID__", // Web application client in the app's Google Cloud project
  driveFile: "__NAME__-site.json", // the packed app in the owner's Drive app-data folder
  storagePrefix: "__NAME__",     // browser storage keys: __NAME__.token, __NAME__.loader.bundle
  ownerEmailSha256: "",          // optional: only this account gets in (echo -n you@gmail.com | shasum -a 256)
};
