/* Project Open Lectures — "Install app" button + service-worker registration.

   The button is always visible on the home page so visitors can install the
   app. A page can't open the native install dialog by itself, so on click we
   try Plan A first — the deferred beforeinstallprompt event (Chromium) — and
   fall back to Plan B: step-by-step Add-to-Home-Screen instructions. The
   button hides itself only when the site is already running as an app. */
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
  if (!root || !btn) return;

  var hint = root.querySelector("[data-install-hint]");
  var hintText = root.querySelector("[data-install-hint-text]");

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
    closeHint();
    root.hidden = true;
  });

  function closeHint() {
    if (!hint) return;
    hint.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  }

  function openHint() {
    if (!hint) return;
    if (hintText) {
      var text = isIos
        ? root.getAttribute("data-hint-ios")
        : root.getAttribute("data-hint");
      if (text) hintText.textContent = text;
    }
    hint.hidden = false;
    btn.setAttribute("aria-expanded", "true");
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
    // Plan B — no native prompt available: show the instructions.
    if (hint && hint.hidden) openHint();
    else closeHint();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && hint && !hint.hidden) {
      closeHint();
      btn.focus();
    }
  });

  document.addEventListener("click", function (event) {
    if (!hint || hint.hidden) return;
    if (root.contains(event.target)) return;
    closeHint();
  });
})();
