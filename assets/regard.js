(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var HKEY = "minuteur-regard", LKEY = "minuteur-suivi", PKEY = "minuteur-regard-prefs";
  var LADDER = [1, 2, 3, 5, 8, 10, 15, 20, 30, 45, 60];
  var hist = [], prefs = { min: 0, scene: "noir", log: true };
  try { var h = JSON.parse(localStorage.getItem(HKEY) || "[]"); if (Array.isArray(h)) hist = h.filter(function (x) { return x && x.p > 0; }).slice(-300); } catch (e) {}
  try { var pf = JSON.parse(localStorage.getItem(PKEY) || "{}"); if (pf && typeof pf === "object") { prefs.min = +pf.min || 0; if (pf.scene) prefs.scene = String(pf.scene); if (pf.log === false) prefs.log = false; } } catch (e) {}
  function savePrefs() { try { localStorage.setItem(PKEY, JSON.stringify(prefs)); } catch (e) {} }
  function saveHist() { try { localStorage.setItem(HKEY, JSON.stringify(hist.slice(-300))); } catch (e) {} }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function fmtMin(sec) { sec = Math.round(sec); if (sec < 60) return sec + " s"; var m = Math.floor(sec / 60), s = sec % 60; return m + " min" + (s && m < 10 ? " " + s + " s" : ""); }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function plur(n, w) { return n + " " + w + (n > 1 ? "s" : ""); }

  /* ---------- progression ---------- */
  function good(x) { return x.d && x.x <= 1; }
  function capacity() {   // plus longue durée tenue jusqu'au bout, au moins 2 fois, avec au plus 1 sortie
    var recent = hist.slice(-40), best = 0;
    LADDER.forEach(function (m) { if (recent.filter(function (x) { return good(x) && x.p >= m * 60; }).length >= 2) best = m; });
    return best;
  }
  function suggested() {
    var c = capacity(); if (!c) return LADDER[0] === 1 && !hist.length ? 3 : 1;
    var i = LADDER.indexOf(c); return LADDER[Math.min(LADDER.length - 1, i + 1)];
  }
  function avg(a, f) { return a.length ? a.reduce(function (s, x) { return s + f(x); }, 0) / a.length : 0; }

  /* ---------- paysages dessinés ici (aucune photo, aucun droit à régler) ---------- */
  var NS = "http://www.w3.org/2000/svg";
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function sv(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function grad(defs, id, stops, vertical) {
    var g = sv("linearGradient", { id: id, x1: 0, y1: 0, x2: vertical === false ? 1 : 0, y2: vertical === false ? 0 : 1 });
    stops.forEach(function (s) { g.appendChild(sv("stop", { offset: s[0], "stop-color": s[1] })); }); defs.appendChild(g);
  }
  function ridge(seed, base, amp, step, rough) {   // ligne de crête douce
    var r = rnd(seed), pts = [], x, y = base, d;
    for (x = -100; x <= 1700; x += step) { y = base + (r() - 0.5) * amp * rough + Math.sin(x / 260 + seed) * amp * 0.5; pts.push([x, y]); }
    d = "M" + pts[0][0] + "," + pts[0][1];
    for (var i = 1; i < pts.length; i++) { var p = pts[i - 1], q = pts[i], mx = (p[0] + q[0]) / 2; d += " Q" + p[0] + "," + p[1] + " " + mx + "," + (p[1] + q[1]) / 2; }
    return d + " L1700,900 L-100,900 Z";
  }
  var SCENES = {
    noir: { name: "Écran noir", prev: "#000" },
    montagnes: { name: "Montagnes", prev: "linear-gradient(#2b3a5c, #c99a8a)" },
    lac: { name: "Lac au crépuscule", prev: "linear-gradient(#1a2748, #d59a7c 55%, #26364f 56%, #121b2e)" },
    dunes: { name: "Dunes", prev: "linear-gradient(#e7b98c, #a8643b)" },
    foret: { name: "Forêt de nuit", prev: "linear-gradient(#0b1626, #1c3b3a)" }
  };
  function drawScene(id) {
    if (id === "noir" || !SCENES[id]) return null;
    var svg = sv("svg", { viewBox: "0 0 1600 900", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true", "class": "rg-svg" }), defs = sv("defs", {});
    svg.appendChild(defs);
    var bl = sv("filter", { id: "bl", x: "-20%", y: "-200%", width: "140%", height: "500%" }); bl.appendChild(sv("feGaussianBlur", { stdDeviation: 26 })); defs.appendChild(bl);
    function rect(f) { svg.appendChild(sv("rect", { x: 0, y: 0, width: 1600, height: 900, fill: f })); }
    function path(d, f, op, cls) { var p = sv("path", { d: d, fill: f }); if (op != null) p.setAttribute("opacity", op); if (cls) p.setAttribute("class", cls); svg.appendChild(p); return p; }
    function fog(y, op, cls) { var g = sv("g", { "class": cls }); g.appendChild(sv("ellipse", { cx: 400, cy: y, rx: 700, ry: 38, fill: "#fff", opacity: op, filter: "url(#bl)" })); g.appendChild(sv("ellipse", { cx: 1250, cy: y + 20, rx: 620, ry: 30, fill: "#fff", opacity: op * 0.8, filter: "url(#bl)" })); svg.appendChild(g); }
    if (id === "montagnes") {
      grad(defs, "gs", [[0, "#1d2a47"], [0.55, "#6b6f94"], [1, "#e2b09b"]]); rect("url(#gs)");
      path(ridge(3, 520, 150, 40, 0.9), "#5d5f84", 1); fog(560, 0.16, "rg-drift");
      path(ridge(7, 620, 130, 36, 0.8), "#3e4565", 1); fog(650, 0.14, "rg-drift2");
      path(ridge(11, 730, 100, 32, 0.7), "#262c47", 1); path(ridge(19, 820, 70, 30, 0.6), "#161a2e", 1);
    } else if (id === "lac") {
      grad(defs, "gs", [[0, "#141e3d"], [0.7, "#8e6e8c"], [1, "#e8a982"]]); rect("url(#gs)");
      grad(defs, "gw", [[0, "#3b4a6e"], [1, "#0e1628"]]);
      path(ridge(5, 470, 120, 38, 0.9), "#2b3350", 1);
      svg.appendChild(sv("rect", { x: 0, y: 520, width: 1600, height: 380, fill: "url(#gw)" }));
      for (var i = 0; i < 9; i++) svg.appendChild(sv("rect", { x: 200 + i * 130 + (i % 2) * 40, y: 560 + i * 34, width: 360 - i * 20, height: 2, rx: 1, fill: "#e8c3a6", opacity: 0.16, "class": i % 2 ? "rg-drift" : "rg-drift2" }));
      fog(515, 0.12, "rg-drift");
    } else if (id === "dunes") {
      grad(defs, "gs", [[0, "#f1c9a0"], [1, "#d98e5a"]]); rect("url(#gs)");
      svg.appendChild(sv("circle", { cx: 1180, cy: 280, r: 70, fill: "#fff2d8", opacity: 0.85 }));
      path(ridge(2, 560, 90, 80, 0.2), "#c0774a", 1); path(ridge(9, 660, 80, 80, 0.2), "#a65e39", 1); path(ridge(13, 770, 70, 80, 0.2), "#7f4529", 1);
    } else {
      grad(defs, "gs", [[0, "#07101d"], [1, "#1e4140"]]); rect("url(#gs)");
      var r = rnd(21), st = sv("g", { "class": "rg-twinkle" });
      for (var k = 0; k < 70; k++) st.appendChild(sv("circle", { cx: r() * 1600, cy: r() * 420, r: 0.6 + r() * 1.4, fill: "#e8f1ff", opacity: 0.35 + r() * 0.5 }));
      svg.appendChild(st);
      path(ridge(4, 640, 70, 40, 0.5), "#10272b", 1);
      [["#0b1c1f", 760, 1], ["#06120f", 860, 1.3]].forEach(function (L, li) {
        var rr = rnd(40 + li), d = "";
        for (var x = -40; x < 1640; x += 36 + rr() * 34) { var h = (70 + rr() * 90) * L[2]; d += "M" + x + "," + L[1] + " L" + (x + 22) + "," + (L[1] - h) + " L" + (x + 44) + "," + L[1] + " Z "; }
        path(d + "M-100,900 L1700,900 L1700," + L[1] + " L-100," + L[1] + " Z", L[0], 1);
      });
    }
    return svg;
  }

  /* ---------- écran de réglage ---------- */
  var chosen = 0, scene = prefs.scene in SCENES ? prefs.scene : "noir";
  var durRow = $("rgDur"), scRow = $("rgScenes"), logCb = $("rgLog"), startBtn = $("rgStart"), custom = $("rgCustom"), advice = $("rgAdvice");
  var DURS = [1, 3, 5, 10, 15, 20, 30];
  function markDur() { Array.prototype.forEach.call(durRow.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String(+b.dataset.m === chosen)); }); startBtn.textContent = "Commencer " + chosen + " min"; }
  function pick(m) { chosen = Math.max(1, Math.min(120, Math.round(m) || 1)); prefs.min = chosen; savePrefs(); markDur(); custom.value = DURS.indexOf(chosen) < 0 ? chosen : ""; }
  DURS.forEach(function (m) { var b = el("button", "rg-chip", m + " min"); b.type = "button"; b.dataset.m = m; b.addEventListener("click", function () { pick(m); }); durRow.appendChild(b); });
  custom.addEventListener("input", function () { var v = parseInt(custom.value, 10); if (v >= 1) pick(v); });
  Object.keys(SCENES).forEach(function (id) {
    var b = el("button", "rg-scene"); b.type = "button"; b.dataset.s = id; b.setAttribute("aria-pressed", String(id === scene));
    var sw = el("span", "rg-sw"); sw.style.background = SCENES[id].prev; b.appendChild(sw); b.appendChild(el("span", "", SCENES[id].name));
    b.addEventListener("click", function () { scene = id; prefs.scene = id; savePrefs(); Array.prototype.forEach.call(scRow.children, function (c) { c.setAttribute("aria-pressed", String(c.dataset.s === id)); }); });
    scRow.appendChild(b);
  });
  logCb.checked = prefs.log; logCb.addEventListener("change", function () { prefs.log = logCb.checked; savePrefs(); });
  var sug = suggested();
  advice.textContent = hist.length ? "Durée conseillée : " + sug + " min (selon vos dernières sessions)." : "Pour une première fois, 3 minutes suffisent.";
  pick(prefs.min || sug);

  /* ---------- progression à l'écran ---------- */
  function renderStats() {
    var box = $("rgStats"); box.textContent = "";
    if (!hist.length) { box.appendChild(el("p", "rg-muted", "Vos sessions apparaîtront ici : durée tenue, sorties de la page et niveau atteint.")); return; }
    var cap = capacity(), rec = hist.filter(function (x) { return x.d; }).reduce(function (m, x) { return Math.max(m, x.p / 60); }, 0);
    var wk = hist.filter(function (x) { return x.t > Date.now() - 7 * 864e5; });
    var cards = el("div", "rg-cards");
    function card(v, l) { var c = el("div", "rg-card"); c.appendChild(el("b", "", v)); c.appendChild(el("span", "", l)); cards.appendChild(c); }
    card(cap ? cap + " min" : "—", "niveau : tenu sans décrocher");
    card(rec ? Math.round(rec) + " min" : "—", "plus longue session finie");
    card(String(wk.length), "sessions sur 7 jours");
    card(wk.length ? (avg(wk, function (x) { return x.x; })).toFixed(1).replace(".", ",") : "—", "sorties par session (7 jours)");
    box.appendChild(cards);
    var last = hist.slice(-5), prev = hist.slice(-10, -5);
    if (last.length >= 3 && prev.length >= 3) {
      var a = avg(last, function (x) { return x.h; }), b = avg(prev, function (x) { return x.h; }), xa = avg(last, function (x) { return x.x; }), xb = avg(prev, function (x) { return x.x; });
      var msg = [];
      if (a > b * 1.1) msg.push("Vous tenez plus longtemps : " + fmtMin(a) + " en moyenne sur les 5 dernières sessions, contre " + fmtMin(b) + " avant.");
      else if (a < b * 0.9) msg.push("Un peu moins longtemps en ce moment (" + fmtMin(a) + " contre " + fmtMin(b) + ") : essayez une durée plus courte.");
      else msg.push("Vous tenez en moyenne " + fmtMin(a) + ", c'est stable.");
      if (xa < xb - 0.2) msg.push("Vous quittez moins la page (" + xa.toFixed(1).replace(".", ",") + " sortie par session, contre " + xb.toFixed(1).replace(".", ",") + ").");
      else if (xa > xb + 0.2) msg.push("Vous quittez un peu plus la page (" + xa.toFixed(1).replace(".", ",") + " contre " + xb.toFixed(1).replace(".", ",") + ") : posez le téléphone.");
      box.appendChild(el("p", "rg-trend", msg.join(" ")));
    }
    var bars = el("div", "rg-bars"); bars.setAttribute("role", "img");
    var lastN = hist.slice(-14), mx = Math.max.apply(null, lastN.map(function (x) { return x.p; }));
    bars.setAttribute("aria-label", "Vos " + lastN.length + " dernières sessions : " + lastN.map(function (x) { return fmtMin(x.h) + (x.d ? "" : " (arrêtée)") + ", " + plur(x.x, "sortie"); }).join(" ; "));
    lastN.forEach(function (x) {
      var c = el("div", "rg-bcol"), bar = el("div", "rg-bar" + (x.d ? "" : " stop")); bar.style.height = Math.max(6, Math.round(x.h / mx * 100)) + "%";
      c.appendChild(bar); var xs = el("div", "rg-x", x.x ? "•".repeat(Math.min(x.x, 4)) : ""); c.appendChild(xs); bars.appendChild(c);
    });
    box.appendChild(bars); box.appendChild(el("p", "rg-muted", "Chaque barre est une session (durée tenue). Les points dessous sont les sorties de la page."));
  }
  renderStats();
  var rst = $("rgReset"), rstOk = false;
  rst.addEventListener("click", function () {
    if (!rstOk) { rstOk = true; rst.textContent = "Cliquez encore pour effacer"; setTimeout(function () { rstOk = false; rst.textContent = "Effacer ma progression"; }, 4000); return; }
    hist = []; saveHist(); rstOk = false; rst.textContent = "Effacer ma progression"; renderStats();
  });

  /* ---------- la session ---------- */
  var st = null, wake = null;
  function chime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; var ac = new AC();
      [[523.25, 0], [659.25, 0.45], [783.99, 0.9]].forEach(function (n) {
        var o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = n[0]; o.connect(g); g.connect(ac.destination);
        var t = ac.currentTime + n[1]; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); o.start(t); o.stop(t + 2.3);
      });
    } catch (e) {}
  }
  function lockOn() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { wake = w; }, function () {}); } catch (e) {} }
  function lockOff() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
  function start() {
    if (st) return;
    var total = chosen * 60;
    var ov = el("div", "rg-ov"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Pause de concentration en cours");
    var sc = drawScene(scene); if (sc) ov.appendChild(sc);
    var hud = el("div", "rg-hud"), ring = sv("svg", { viewBox: "0 0 44 44", width: 44, height: 44, "aria-hidden": "true" });
    ring.appendChild(sv("circle", { cx: 22, cy: 22, r: 19, fill: "none", stroke: "rgba(255,255,255,.18)", "stroke-width": 2 }));
    var arc = sv("circle", { cx: 22, cy: 22, r: 19, fill: "none", stroke: "rgba(255,255,255,.75)", "stroke-width": 2, "stroke-linecap": "round", transform: "rotate(-90 22 22)", "stroke-dasharray": "119.4", "stroke-dashoffset": "0" });
    ring.appendChild(arc);
    var tx = el("span", "rg-t", ""), stop = el("button", "rg-stop", "Arrêter"); stop.type = "button";
    hud.appendChild(ring); hud.appendChild(tx); hud.appendChild(stop); ov.appendChild(hud);
    var live = el("p", "rg-sr", "Regardez l'écran et laissez venir le calme. Un minuteur est en cours."); ov.appendChild(live);
    document.body.appendChild(ov); document.body.classList.add("rg-on");
    try { if (ov.requestFullscreen) ov.requestFullscreen().catch(function () {}); } catch (e) {}
    lockOn();
    st = { total: total, t0: Date.now(), end: Date.now() + total * 1000, exits: 0, ov: ov, arc: arc, tx: tx, idle: 0, tick: 0, done: false };
    function wakeHud() { ov.classList.add("show"); clearTimeout(st.idle); st.idle = setTimeout(function () { ov.classList.remove("show"); }, 3500); }
    st.wakeHud = wakeHud; ["mousemove", "touchstart", "keydown", "pointerdown"].forEach(function (ev) { ov.addEventListener(ev, wakeHud, { passive: true }); });
    stop.addEventListener("click", function () { finish(false); });
    function tick() {
      var left = Math.max(0, st.end - Date.now()), m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60;
      tx.textContent = pad(m) + ":" + pad(s); arc.setAttribute("stroke-dashoffset", String(119.4 * (1 - left / (total * 1000))));
      if (left <= 0) finish(true);
    }
    st.tick = setInterval(tick, 250); tick(); wakeHud(); stop.focus({ preventScroll: true });
  }
  function onVis() { if (st && !st.done && document.visibilityState === "hidden") st.exits++; }
  document.addEventListener("visibilitychange", onVis);
  document.addEventListener("keydown", function (e) { if (st && !st.done && e.key === "Escape") { try { if (document.fullscreenElement) return; } catch (x) {} finish(false); } });
  function finish(done) {
    if (!st || st.done) return; st.done = true; clearInterval(st.tick); clearTimeout(st.idle); lockOff();
    var held = Math.min(st.total, (Date.now() - st.t0) / 1000), ov = st.ov, ex = st.exits, total = st.total;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    if (done) chime();
    var rec = null;
    if (held >= 10) {
      rec = { t: Date.now(), p: total, h: Math.round(held), x: ex, d: done ? 1 : 0, s: scene };
      hist.push(rec); saveHist();
      if (prefs.log && (done || held >= 60)) {
        try { var a = JSON.parse(localStorage.getItem(LKEY) || "[]"); if (!Array.isArray(a)) a = []; a.push([Date.now(), Math.round(held), "Pause de concentration", done ? 1 : 0]); if (a.length > 5000) a = a.slice(-5000); localStorage.setItem(LKEY, JSON.stringify(a)); } catch (e) {}
      }
    }
    ov.textContent = ""; ov.classList.add("show", "end");
    var card = el("div", "rg-end");
    card.appendChild(el("h2", "", done ? "Session terminée" : "Session arrêtée"));
    card.appendChild(el("p", "rg-big", fmtMin(held) + " sur " + fmtMin(total)));
    card.appendChild(el("p", "", ex ? "Vous avez quitté la page " + plur(ex, "fois") + " pendant la session." : "Vous n'avez pas quitté la page : bravo."));
    var cap = capacity(), next = suggested();
    if (done && rec) card.appendChild(el("p", "", cap ? "Niveau actuel : " + cap + " min. Prochaine durée conseillée : " + next + " min." : "Encore une ou deux sessions réussies pour fixer votre niveau."));
    if (rec && prefs.log && (done || held >= 60)) card.appendChild(el("p", "rg-muted", "Ajoutée à votre suivi du temps de travail."));
    var again = el("button", "rg-btn", "Fermer"); again.type = "button"; card.appendChild(again); ov.appendChild(card);
    again.focus({ preventScroll: true });
    again.addEventListener("click", function () { ov.remove(); document.body.classList.remove("rg-on"); st = null; var s2 = suggested(); advice.textContent = "Durée conseillée : " + s2 + " min (selon vos dernières sessions)."; renderStats(); startBtn.focus(); });
  }
  startBtn.addEventListener("click", start);
  document.addEventListener("fullscreenchange", function () { if (st && !st.done && !document.fullscreenElement && st.wakeHud) st.wakeHud(); });
})();
