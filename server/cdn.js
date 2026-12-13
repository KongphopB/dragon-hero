// Static files from a free CDN (jsDelivr reads the public GitHub repo at the deployed commit), so the
// game's pictures and scripts do not count against the host's monthly bandwidth. The server answers
// those requests with a tiny redirect; pages (.html), the API and WebSocket stay here.
//   On when RENDER_GIT_COMMIT is set (Render sets it) and the CDN answers; CDN=off turns it off.
"use strict";
const REPO = process.env.CDN_REPO || "KongphopB/dragon-hero";

function base(commit) {
  return /^[0-9a-f]{7,40}$/.test(commit || "") ? "https://cdn.jsdelivr.net/gh/" + REPO + "@" + commit : null;
}

// The CDN address for one served path, or null to serve it here (pages and the CDN switched off).
function cdnUrl(cdnBase, rel) {
  // files only (a folder still gets its index.html here), and never a page
  if (!cdnBase || !rel || !/\/?[^/]+\.[a-z0-9]+$/i.test(rel) || /\.html?$/i.test(rel)) return null;
  return cdnBase + "/" + rel.split("/").map(encodeURIComponent).join("/");
}

// Turns itself on only after the CDN serves a known file at this commit, and checks again every 10 min,
// so a CDN outage (or a commit it cannot serve) falls back to serving everything here.
function start(probePath) {
  const state = { base: null };
  const b = process.env.CDN === "off" ? null : base(process.env.RENDER_GIT_COMMIT);
  if (!b || typeof fetch !== "function") return state;
  const check = () => fetch(cdnUrl(b, probePath), { method: "HEAD", signal: AbortSignal.timeout(15000) })
    .then((r) => r.ok, () => false)
    .then((ok) => {
      const was = state.base;
      state.base = ok ? b : null;
      if (was !== state.base || !state.logged) console.log("  CDN for static files: " + (state.base || "off (serving here)"));
      state.logged = true;
    });
  check();
  setInterval(check, 10 * 60 * 1000).unref();
  return state;
}

module.exports = { base, cdnUrl, start };
