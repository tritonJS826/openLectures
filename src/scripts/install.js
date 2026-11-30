/* Project Open Lectures — "Install app" button + service-worker registration.

   The button is always visible on the home page so visitors can install the
   app. A page can't open the native install dialog by itself, so on click we
   try Plan A first — the deferred beforeinstallprompt event (Chromium) — and
   fall back to Plan B: a modal dialog with Add-to-Home-Screen instructions.
   The button hides itself only when the site is already running as an app. */
(function () {
  "use strict";

  // Register the (pass-through) service worker in production so the browser
  // treats the site as installable. Skipped in dev to avoid stale-worker noise.
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }

  var root = document.querySelector("[data-install]");
  var btn = root && root.querySelector("[data-install-btn]");
  var dialog = document.getElementById("install-dialog");
  if (!root || !btn || !dialog) return;

  var dialogText = dialog.querySelector("[data-install-hint-text]");

  // Already running as an installed app — nothing to install.
  var installed =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  if (installed) {
    root.hidden = true;
    return;
  }

  var ua = window.navigator.userAgent || "";
  var isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (/macintosh/i.test(ua) && (window.navigator.maxTouchPoints || 0) > 1);

  var deferred = null;

  // Plan A source: remember the event so a later click can open the prompt.
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferred = event;
  });

  window.addEventListener("appinstalled", function () {
    deferred = null;
    if (dialog.open) dialog.close();
    root.hidden = true;
  });

  function openDialog() {
    if (dialogText) {
      var text = isIos
        ? dialog.getAttribute("data-hint-ios")
        : dialog.getAttribute("data-hint");
      if (text) dialogText.textContent = text;
    }
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  btn.addEventListener("click", function () {
    // Plan A — native install prompt (Chromium).
    if (deferred) {
      var promptEvent = deferred;
      deferred = null;
      promptEvent.prompt();
      if (promptEvent.userChoice && promptEvent.userChoice.then) {
        promptEvent.userChoice.then(function (choice) {
          if (choice && choice.outcome === "accepted") root.hidden = true;
        });
      }
      return;
    }
    // Plan B — no native prompt available: open the instructions dialog.
    openDialog();
  });

  dialog.querySelectorAll("[data-install-dialog-close]").forEach(function (el) {
    el.addEventListener("click", function () {
      dialog.close();
    });
  });

  // Clicking the backdrop (the dialog element itself, not the panel) closes it.
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });
})();
