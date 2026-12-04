/* Page « téléphone posé » : reste ouverte sur le téléphone et signale à l'ordinateur si elle est quittée. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var topic = (location.hash || "").replace(/^#/, "");
  if (!window.MinuteurLink || !MinuteurLink.valid(topic)) { $("app").hidden = true; $("top").hidden = true; $("nocode").hidden = false; return; }

  var HB = window.MINUTEUR_HB || 10000;
  var pc = { s: "idle", end: 0, rem: 0, lab: "", sw: false }, seen = false, released = false, ended = false;
  var leaves = 0, awayAt = 0, wake = null, hbTimer = 0, tickTimer = 0, lastT = 0;

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function fmt(ms) {
    var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h > 0 ? h + ":" + pad(m) + ":" + pad(r) : pad(m) + ":" + pad(r);
  }
  function send(a) { MinuteurLink.send(topic, { f: "ph", a: a, t: Date.now() }); }
  function visible() { return document.visibilityState !== "hidden" && !document.hidden; }

  function render() {
    var app = $("app");
    app.className = pc.s === "paused" ? "paused" : pc.s === "done" ? "done" : "";
    var t;
    if (ended) t = "--:--";
    else if (pc.sw) t = "Chrono";
    else if (pc.s === "running" && pc.end) t = fmt(pc.end - Date.now());
    else if (pc.s === "done") t = "00:00";
    else t = fmt(pc.rem || 0);
    $("time").textContent = t;
    $("lab").textContent = ended ? "" : pc.lab || "";
    var msg;
    if (ended) msg = "Liaison terminée. Vous pouvez fermer cette page et reprendre votre téléphone.";
    else if (!seen) msg = "En attente de l'ordinateur… Laissez cette page ouverte.";
    else if (pc.s === "done") msg = "Terminé. Vous pouvez reprendre votre téléphone.";
    else if (pc.s === "running") msg = "Éteignez l'écran : le temps avance tant qu'il reste éteint. Rallumé, il s'arrête.";
    else if (pc.s === "paused") msg = "Minuteur en pause. Éteignez l'écran du téléphone pour qu'il reprenne.";
    else msg = "Lancez le minuteur sur l'ordinateur, puis éteignez l'écran du téléphone.";
    $("msg").textContent = msg;
    $("end").textContent = ended ? "Fermer" : "Terminer";
    var c = $("count"); c.hidden = !leaves || ended;
    if (leaves) c.textContent = "Écran rallumé : " + leaves + (leaves > 1 ? " fois" : " fois");
    $("net").textContent = ended ? "Liaison terminée" : seen ? "Lié à l'ordinateur" : "En attente de l'ordinateur";
    $("top").className = "top " + (ended ? "" : seen ? "on" : "");
  }

  /* Pas de verrou d'écran : le téléphone doit pouvoir se mettre en veille, c'est ce qui fait avancer le minuteur. */
  function wantWake() {}
  function dropWake() {}
  function note(t) { var n = $("note"); n.hidden = !t; n.textContent = t || ""; }

  function onPc(m) {
    if (!m || m.f !== "pc") return;
    if (m.t && m.t < lastT) return; if (m.t) lastT = m.t;
    if (m.a === "end") { ended = true; dropWake(); clearInterval(hbTimer); render(); return; }
    seen = true;
    if (m.a === "ping") { send(visible() ? "on" : "off"); return; }
    if (m.a === "st") {
      pc = { s: m.s || "idle", end: m.end || 0, rem: m.rem || 0, lab: m.lab || "", sw: !!m.sw };
      if (pc.s === "done") { released = true; dropWake(); } else if (released) { released = false; wantWake(); }
    }
    render();
  }

  var net = MinuteurLink.listen(topic, onPc, function (on) { if (on && !ended) send(visible() ? "hello" : "off"); });

  document.addEventListener("visibilitychange", function () {
    if (ended) return;
    if (!visible()) { awayAt = Date.now(); send("off"); }
    else { if (awayAt && pc.s !== "done") leaves++; send("on"); render(); }
  });
  window.addEventListener("pagehide", function () { if (!ended) send("off"); });
  window.addEventListener("pageshow", function (e) { if (e.persisted && !ended) { send("on"); wantWake(); } });

  hbTimer = setInterval(function () { if (!ended && visible()) send("hb"); }, HB);
  tickTimer = setInterval(render, 250);

  $("end").addEventListener("click", function () {
    if (ended) { try { window.close(); } catch (e) {} return; }
    send("bye"); ended = true; dropWake(); clearInterval(hbTimer); net.close(); render();
  });

  wantWake(); render();
})();
