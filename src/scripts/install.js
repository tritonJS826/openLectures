/* Project Open Lectures — "Install app" button + service-worker registration.
   The button is hidden in the markup and only revealed when the browser offers
   installation (beforeinstallprompt) or on iOS Safari, where no such event
   exists and we show Add-to-Home-Screen instructions instead. */
(function () {
  "use strict";

  var root = document.querySelector("[data-install]");
  var btn = root && root.querySelector("[data-install-btn]");
  var hint = root && root.querySelector("[data-install-hint]");

  var standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  var ua = window.navigator.userAgent || "";
  var isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (/macintosh/i.test(ua) && (window.navigator.maxTouchPoints || 0) > 1);

  var revealed = false;
  function reveal() {
    if (root && !revealed) {
      root.hidden = false;
      revealed = true;
    }
  }

  function closeHint() {
    if (!hint) return;
    hint.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  }

  var deferred = null;

  // Register the (pass-through) service worker in production so the browser
  // treats the site as installable. Skipped in dev to avoid stale-worker noise.
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }

  if (!root || !btn || standalone) return;

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferred = event;
    reveal();
  });

  window.addEventListener("appinstalled", function () {
    deferred = null;
    closeHint();
    root.hidden = true;
  });

  btn.addEventListener("click", function () {
    // Native install prompt (Chromium).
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
    // No native prompt — toggle the iOS instructions.
    if (hint && hint.hidden) {
      hint.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    } else {
      closeHint();
    }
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

  // iOS Safari never fires beforeinstallprompt — surface the button so tapping
  // it shows the Add-to-Home-Screen instructions.
  if (isIos) reveal();
})();
