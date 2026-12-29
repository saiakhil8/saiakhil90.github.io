// Settings for this app's Drive loader. Public by design: nothing here is a secret.
window.DRIVE_APP = {
  name: "mywallet",              // folder name, saiakhil.dev/mywallet/
  title: "My Wallet",            // shown on the sign-in page
  icon: "🔒",
  googleClientId: "1071911176439-tfttale36da1pi47d4qsd58ou9t9rjee.apps.googleusercontent.com", // Web application client in the app's Google Cloud project
  driveFile: "mywallet-site.json", // the packed app in the owner's Drive app-data folder
  storagePrefix: "mywallet",     // browser storage keys: mywallet.token, mywallet.loader.bundle
  ownerEmailSha256: "",          // optional: only this account gets in (echo -n you@gmail.com | shasum -a 256)
};
