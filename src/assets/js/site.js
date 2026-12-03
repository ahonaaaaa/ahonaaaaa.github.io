// Light/dark toggle and writing filters. The site works without this script.
(function () {
  var btn = document.querySelector("[data-theme-toggle]");
  if (btn) btn.addEventListener("click", function () {
    var root = document.documentElement;
    var dark = root.dataset.theme === "dark";
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });

  var filters = document.querySelectorAll("[data-filter]");
  filters.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.filter;
      filters.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      document.querySelectorAll("[data-category]").forEach(function (card) {
        card.hidden = f !== "all" && card.dataset.category !== f;
      });
      var shown = document.querySelectorAll("[data-category]:not([hidden])").length;
      var c = document.querySelector("[data-count]");
      if (c) c.textContent = shown + (shown === 1 ? " piece" : " pieces");
    });
  });

  // Carousels: arrow buttons scroll one screen; position shown as "n / total".
  document.querySelectorAll("[data-carousel]").forEach(function (c) {
    var track = c.querySelector(".carousel-track");
    var slides = track.querySelectorAll(".slide");
    var pos = c.querySelector("[data-pos]");
    function update() {
      if (!pos || !slides.length) return;
      var w = slides[0].getBoundingClientRect().width + 14;
      var first = Math.round(track.scrollLeft / w) + 1;
      pos.textContent = Math.min(first, slides.length) + " / " + slides.length;
    }
    function go(dir) { track.scrollBy({ left: dir * track.clientWidth * 0.9, behavior: "smooth" }); }
    var p = c.querySelector("[data-prev]"), n = c.querySelector("[data-next]");
    if (p) p.addEventListener("click", function () { go(-1); });
    if (n) n.addEventListener("click", function () { go(1); });
    track.addEventListener("scroll", update, { passive: true });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    update();
  });

  // Atlas: alphabet language buttons.
  var af = document.querySelectorAll("[data-afilter]");
  af.forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.dataset.afilter;
      af.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      var match = f === "Urdu" ? ["Urdu", "Hindustani"] : [f];
      var shown = 0;
      document.querySelectorAll(".alpha").forEach(function (fig) {
        var langs = fig.dataset.langs.split(" ");
        fig.hidden = f !== "all" && !match.some(function (m) { return langs.indexOf(m) >= 0; });
        if (!fig.hidden) shown++;
      });
      var empty = document.querySelector("[data-aempty]");
      if (empty) empty.hidden = shown > 0;
    });
  });

  // Atlas: catalogue filters.
  var ex = document.querySelectorAll("[data-ex]");
  function filterRows() {
    var v = {};
    ex.forEach(function (s) { v[s.dataset.ex] = s.value; });
    var n = 0;
    document.querySelectorAll(".ex-table tbody tr").forEach(function (tr) {
      var ok = (!v.lang || tr.dataset.lang.split("|").indexOf(v.lang) > -1) &&
        (!v.kind || tr.dataset.kind === v.kind) &&
        (!v.lib || tr.dataset.lib === v.lib) &&
        (!v.cert || tr.dataset.cert === v.cert);
      tr.hidden = !ok; if (ok) n++;
    });
    var c = document.querySelector("[data-ex-count]");
    if (c) c.textContent = n + (n === 1 ? " item" : " items");
  }
  ex.forEach(function (s) { s.addEventListener("change", filterRows); });

  var print = document.querySelector("[data-print]");
  if (print) print.addEventListener("click", function () { window.print(); });
})();

// Home carousels: arrow buttons scroll one card at a time.
document.querySelectorAll("[data-hcarousel]").forEach((c) => {
  const track = c.querySelector(".car-track");
  const prev = c.querySelector("[data-car-prev]");
  const next = c.querySelector("[data-car-next]");
  if (!track || !prev || !next) return;
  const step = () => { const card = track.querySelector(".car-card"); return card ? card.getBoundingClientRect().width + 16 : track.clientWidth; };
  const update = () => { prev.disabled = track.scrollLeft < 4; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
  prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: "smooth" }));
  next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: "smooth" }));
  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
});

// Atlas welcome screen: click, Enter, Escape or scroll to go in.
(function () {
  var s = document.getElementById("splash");
  if (!s) return;
  var done = false;
  function enter() {
    if (done) return; done = true;
    s.classList.add("is-leaving");
    document.documentElement.classList.remove("splash-open");
    setTimeout(function () { s.hidden = true; }, 650);
    var h = document.querySelector("main h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }
  s.addEventListener("click", enter);
  document.addEventListener("keydown", function (e) { if (!done && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) { e.preventDefault(); enter(); } });
  s.addEventListener("wheel", enter, { passive: true });
  var b = s.querySelector("[data-splash-enter]"); if (b) b.focus();
})();

// Atlas welcome wall: shuffle on open (coloured charts spread apart), then pages
// sway, curl and drift away on the wind while new ones float in.
// The wall is still shuffled, but does not move, for visitors who prefer reduced motion.
(function () {
  var wall = document.querySelector(".splash-wall");
  var splash = document.getElementById("splash");
  if (!wall || !splash) return;
  var all = Array.prototype.slice.call(wall.querySelectorAll("img"));
  var shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var charts = shuffle(all.filter(function (t) { return t.classList.contains("chart"); }));
  var pages = shuffle(all.filter(function (t) { return !t.classList.contains("chart"); }));
  // Spread the charts evenly through the pages, with a little jitter, so no two sit together.
  var order = pages.slice(), gap = Math.floor(order.length / (charts.length + 1));
  charts.forEach(function (c, k) {
    var at = Math.min(order.length, (k + 1) * gap + k + Math.floor(Math.random() * Math.max(1, gap - 3)) - 1);
    order.splice(Math.max(0, at), 0, c);
  });
  order.forEach(function (t) { wall.appendChild(t); });
  // Size rows so a 2x2 chart tile matches a chart's shape, top the wall up with
  // more pages until it covers the screen (with room for the slow drift),
  // and pin the charts on a staggered lattice so no two touch.
  var GAP = 6, CHART_RATIO = 0.72, pageSrcs = pages.map(function (t) { return t; });
  var layout = function () {
    var cols = getComputedStyle(wall).gridTemplateColumns.split(" ").length;
    var colW = (wall.clientWidth - GAP * (cols - 1)) / cols;
    var rowH = Math.round(((2 * colW + GAP) / CHART_RATIO - GAP) / 2);
    wall.style.gridAutoRows = rowH + "px";
    var rows = Math.ceil((window.innerHeight * 1.45) / (rowH + GAP)) + 1;
    var need = cols * rows - charts.length * 4;
    var have = wall.querySelectorAll("img:not(.chart)").length, k = 0;
    while (have < need) { var c = pageSrcs[k % pageSrcs.length].cloneNode(); wall.appendChild(c); have++; k++; }
    var step = cols >= 7 ? 4 : 3, perBand = Math.max(1, Math.floor(cols / step));
    charts.forEach(function (c, k) {
      var band = Math.floor(k / perBand), slot = k % perBand;
      var col = (slot * step + (band % 2 ? Math.floor(step / 2) : 0)) % Math.max(1, cols - 1) + 1;
      c.style.gridColumn = col + " / span 2";
      c.style.gridRow = (band * 3 + 1 + (slot % 2)) + " / span 2";
    });
  };
  layout();
  window.addEventListener("resize", layout);
  if (!wall.animate || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  var tiles = Array.prototype.slice.call(wall.querySelectorAll("img"));
  var pools = { chart: [], page: [] };
  tiles.forEach(function (t) { var k = t.classList.contains("chart") ? "chart" : "page"; var src = t.getAttribute("src"); if (pools[k].indexOf(src) < 0) pools[k].push(src); });
  var r = function (a, b) { return a + Math.random() * (b - a); };
  var visible = function () {
    var vw = window.innerWidth, vh = window.innerHeight;
    return tiles.filter(function (t) { var b = t.getBoundingClientRect(); return b.right > 0 && b.left < vw && b.bottom > 0 && b.top < vh; });
  };
  // Pages fade in, unevenly, when the screen opens.
  tiles.forEach(function (t) { t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: r(900, 1600), delay: r(0, 1200), easing: "ease-out", fill: "backwards" }); });
  // Every few seconds one or two pages fade out and a different alphabet page fades in.
  function swap() {
    if (splash.hidden || splash.classList.contains("is-leaving")) return;
    var v = visible(), n = Math.random() < 0.4 ? 2 : 1;
    for (var g = 0; g < n && v.length; g++) {
      (function (t) {
        var pool = pools[t.classList.contains("chart") ? "chart" : "page"];
        var onWall = visible().map(function (x) { return x.getAttribute("src"); });
        var fresh = pool.filter(function (s) { return onWall.indexOf(s) < 0; });
        if (!fresh.length) return;
        var next = fresh[Math.floor(Math.random() * fresh.length)];
        var out = t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1400, easing: "ease-in-out", fill: "forwards" });
        out.onfinish = function () {
          t.setAttribute("src", next);
          var inn = t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, easing: "ease-in-out" });
          out.cancel();
          inn.onfinish = function () {};
        };
      })(v.splice(Math.floor(Math.random() * v.length), 1)[0]);
    }
    setTimeout(swap, r(2200, 3600));
  }
  setTimeout(swap, 3000);
})();

// Margin border: tiles cut from the alphabet pages and charts, scattered down the
// right margin at slight angles, mixing coloured charts with black-and-white primers.
(function () {
  var rail = document.querySelector(".tile-rail");
  var tpl = rail && rail.querySelector("template");
  if (!rail || !tpl) return;
  var src = Array.prototype.slice.call(tpl.content.querySelectorAll("img"));
  var shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var col = shuffle(src.filter(function (i) { return i.dataset.colour === "y"; }));
  var bw = shuffle(src.filter(function (i) { return i.dataset.colour !== "y"; }));
  // Mix: roughly one black-and-white tile after every two coloured ones.
  var order = [], c = 0, b = 0;
  while (c < col.length || b < bw.length) {
    if (c < col.length) order.push(col[c++]);
    if (c < col.length) order.push(col[c++]);
    if (b < bw.length) order.push(bw[b++]);
  }
  var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  var mode = (new URLSearchParams(location.search).get("rail")) || rail.dataset.mode || "right";
  function band() {
    var foot = document.querySelector("footer");
    if (!foot) return;
    var strip = document.createElement("div"); strip.className = "tile-band"; strip.setAttribute("aria-hidden", "true");
    var k = 0, x = 0, vw = document.documentElement.clientWidth;
    while (x < vw) {
      var t = order[k % order.length].cloneNode(true); k++; t.removeAttribute("loading");
      var th = 86 + Math.round(rnd() * 34), tw = Math.round(th * (+t.getAttribute("width") / +t.getAttribute("height")));
      t.style.width = tw + "px"; t.style.transform = "rotate(" + (rnd() * 10 - 5).toFixed(1) + "deg)";
      strip.appendChild(t); x += tw + 22;
    }
    foot.parentNode.insertBefore(strip, foot);
  }
  if (mode === "band") { band(); return; }
  if (mode === "inner" && document.querySelector(".hero")) return;
  function draw() {
    rail.querySelectorAll("img").forEach(function (n) { n.remove(); });
    var wrap = document.querySelector(".wrap");
    var margin = wrap ? (document.documentElement.clientWidth - wrap.getBoundingClientRect().width) / 2 : 0;
    var w = Math.min(190, margin - 24);
    if (w < 110) { rail.style.width = "0"; return; }
    var head = document.querySelector(".site-head");
    var top = head ? head.offsetHeight + 16 : 24;
    var hero = document.querySelector(".hero");
    if (mode === "below" && hero) top = hero.getBoundingClientRect().bottom + scrollY + 40;
    if (mode === "left") { rail.style.left = "0"; rail.style.right = "auto"; } else { rail.style.left = ""; rail.style.right = ""; }
    var height = document.body.scrollHeight;
    rail.style.width = (w + 24) + "px";
    rail.style.height = height + "px";
    seed = 7;
    var y = top, k = 0;
    while (y < height - 80) {
      var t = order[k % order.length].cloneNode(true); k++;
      var tw = Math.round(w * (0.58 + rnd() * 0.3));
      var th = Math.round(tw * (+t.getAttribute("height") / +t.getAttribute("width")));
      t.style.width = tw + "px";
      t.style.left = Math.round(4 + rnd() * (w + 20 - tw - 4)) + "px";
      t.removeAttribute("loading");
      t.style.top = Math.round(y) + "px";
      t.style.transform = "rotate(" + (rnd() * 22 - 11).toFixed(1) + "deg)";
      t.style.zIndex = k % 3;
      rail.appendChild(t);
      y += th + 18 + rnd() * 60;
    }
  }
  var timer;
  window.addEventListener("load", draw);
  window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(draw, 200); });
  draw();
})();

/* Owner-only site editor (loads only inside the claude.ai artifact runtime) */
(function () {
  var s = document.currentScript;
  if (!s || !window.claude || typeof window.claude.use !== "function") return;
  var e = document.createElement("script");
  e.src = new URL("editor.js", s.src).href;
  e.defer = true;
  document.head.appendChild(e);
})();

/* Share buttons under posts */
(function () {
  document.querySelectorAll("[data-share]").forEach(function (box) {
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".share-btn"); if (!b) return;
      var url = (document.querySelector('link[rel="canonical"]') || {}).href || location.href.split("#")[0];
      var t = box.dataset.title || document.title, u = encodeURIComponent(url), tt = encodeURIComponent(t);
      var links = {
        x: "https://twitter.com/intent/tweet?url=" + u + "&text=" + tt,
        linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + u,
        wordpress: "https://wordpress.com/press-this.php?u=" + u + "&t=" + tt,
        facebook: "https://www.facebook.com/sharer/sharer.php?u=" + u,
        bluesky: "https://bsky.app/intent/compose?text=" + encodeURIComponent(t + " " + url),
        whatsapp: "https://wa.me/?text=" + encodeURIComponent(t + " " + url),
        email: "mailto:?subject=" + tt + "&body=" + u
      };
      var n = b.dataset.net;
      if (n === "copy") {
        try { navigator.clipboard.writeText(url).then(function () { b.textContent = "Link copied"; }); } catch (err) {}
        return;
      }
      if (links[n]) window.open(links[n], "_blank", "noopener");
    });
  });
})();

/* Gallery: album filter and lightbox */
(function () {
  var bs = document.querySelectorAll("[data-gfilter]");
  bs.forEach(function (b) { b.addEventListener("click", function () {
    bs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    document.querySelectorAll("[data-album]").forEach(function (s) { s.hidden = b.dataset.gfilter !== "all" && s.dataset.group !== b.dataset.gfilter; });
  }); });
  var lb = document.querySelector("[data-lb]"); if (!lb) return;
  var img = lb.querySelector("img"), cap = lb.querySelector("figcaption"), list = [], i = 0, last = null;
  function show(k) { i = (k + list.length) % list.length; var a = list[i]; img.src = a.getAttribute("href"); img.alt = a.querySelector("img").alt; cap.textContent = a.dataset.caption || ""; }
  function open(a) { last = a; list = Array.prototype.filter.call(document.querySelectorAll("[data-lightbox]"), function (x) { return !x.closest("[hidden]"); }); show(list.indexOf(a)); lb.hidden = false; lb.querySelector("[data-lb-close]").focus(); }
  function close() { lb.hidden = true; if (last) last.focus(); }
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-lightbox]"); if (!a || document.body.classList.contains("se-editing")) return; e.preventDefault(); open(a); });
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
  lb.querySelector("[data-lb-close]").addEventListener("click", close);
  lb.querySelector("[data-lb-prev]").addEventListener("click", function () { show(i - 1); });
  lb.querySelector("[data-lb-next]").addEventListener("click", function () { show(i + 1); });
  document.addEventListener("keydown", function (e) { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
})();

/* No right-click save on pages marked no_download */
document.querySelectorAll(".no-download").forEach(function (el) { el.addEventListener("contextmenu", function (e) { e.preventDefault(); }); });
