/* Rapid Septic Tank Pumping — site script (no dependencies) */
(function () {
  "use strict";

  /* ---------- Event tracking ----------
     Any element with data-track="event_name" is reported on click.
     Events go to window.dataLayer (Google Tag Manager) and gtag (GA4) when either is installed;
     with neither installed this is a no-op. */
  function track(name, params) {
    params = params || {};
    params.page_path = location.pathname;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, params));
    if (typeof window.gtag === "function") window.gtag("event", name, params);
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-track]") : null;
    if (!el) return;
    track(el.getAttribute("data-track"), { link_location: el.getAttribute("data-loc") || "" });
  });

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("mobile-nav");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.hidden = !open;
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) {
        setMenu(false);
        toggle.focus();
      }
    });
  }
})();

/* ---------- Pumpout videos: lightweight YouTube facade (loads the youtube-nocookie player only after a click) ---------- */
(function () {
  "use strict";
  var warmed = false;
  function warm() {
    if (warmed) return; warmed = true;
    ["https://www.youtube-nocookie.com", "https://i.ytimg.com"].forEach(function (h) {
      var l = document.createElement("link"); l.rel = "preconnect"; l.href = h; l.crossOrigin = ""; document.head.appendChild(l);
    });
  }
  document.addEventListener("pointerover", function (e) { if (e.target.closest && e.target.closest("a.yt[data-yt]")) warm(); }, { passive: true });
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a.yt[data-yt]") : null;
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    var id = a.getAttribute("data-yt"), f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&playsinline=1";
    f.title = a.getAttribute("data-title") || "YouTube video";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    f.allowFullscreen = true; f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    var w = document.createElement("div"); w.className = "yt yt-on"; w.appendChild(f); a.replaceWith(w); f.focus();
  });
})();

// --- Homepage complete pump-out cutaway: highlight a part of the diagram. ---
(function(){
  var root=document.querySelector('.pc[data-focus]');
  if(!root) return;
  document.documentElement.classList.add('js');
  var tabs=[].slice.call(root.querySelectorAll('.pc-tab'));
  function set(part){
    var cur=root.getAttribute('data-focus');
    var next=(cur===part)?'all':part;
    root.setAttribute('data-focus',next);
    tabs.forEach(function(t){t.setAttribute('aria-pressed',t.getAttribute('data-part')===next?'true':'false');});
  }
  root.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-part]'):null;
    if(!b||!root.contains(b)||b.classList.contains('pc-pill')) return;
    set(b.getAttribute('data-part'));
  });
})();
