// Runs in <head>, before the page paints, so the right theme is there from the
// first frame. It's a separate file because the CSP doesn't allow inline scripts.
//
// A saved choice wins; otherwise follow the system setting. Dark is the default.
(function () {
  var root = document.documentElement;
  var saved = null;

  try {
    saved = localStorage.getItem("theme");
  } catch (err) {
    // storage is blocked (private mode, strict settings): fall through
  }

  var theme = saved;
  if (theme !== "light" && theme !== "dark") {
    var prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    theme = prefersLight ? "light" : "dark";
  }

  root.setAttribute("data-theme", theme);
  root.classList.add("js"); // lets style.css show the controls that need script.js

  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta && theme === "light") meta.setAttribute("content", "#F5F3EF");
})();
