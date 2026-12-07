(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "minuteur-ecoule", timer = 0, start = null;
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function plur(n, w, p) { return n + " " + (n > 1 ? (p || w + "s") : w); }
  function dkey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fmtDate(d) { try { return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return dkey(d); } }
  function parse() {   // date + heure saisies → Date locale, ou null
    var v = $("ecDate").value, t = $("ecTime").value || "00:00";
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v), h = /^(\d{2}):(\d{2})$/.exec(t);
    if (!m || !h) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +h[1], +h[2], 0, 0);
    return isNaN(d.getTime()) || d.getFullYear() < 1900 ? null : d;
  }
  function diff(a, b) {   // a < b : années, mois, jours, h, min, s (calendrier)
    var y = b.getFullYear() - a.getFullYear(), mo = b.getMonth() - a.getMonth();
    var d = b.getDate() - a.getDate(), h = b.getHours() - a.getHours(), mi = b.getMinutes() - a.getMinutes(), s = b.getSeconds() - a.getSeconds();
    if (s < 0) { s += 60; mi--; } if (mi < 0) { mi += 60; h--; } if (h < 0) { h += 24; d--; }
    if (d < 0) { d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); mo--; }
    if (mo < 0) { mo += 12; y--; }
    return { y: y, mo: mo, d: d, h: h, mi: mi, s: s };
  }
  function nf(n) { return Math.floor(n).toLocaleString("fr-FR"); }
  function render() {
    var now = new Date();
    if (!start) return;
    if (start > now) { $("ecRes").hidden = true; $("ecErr").textContent = "Cette date est dans le futur : pour compter jusqu'à elle, utilisez le compte à rebours."; return; }
    $("ecErr").textContent = ""; $("ecRes").hidden = false;
    var df = diff(start, now), parts = [];
    if (df.y) parts.push(plur(df.y, "an")); if (df.mo) parts.push(df.mo + " mois"); if (df.d) parts.push(plur(df.d, "jour"));
    var big = parts.length ? parts.join(", ") : "Moins d'un jour";
    $("ecMain").textContent = big;
    $("ecSub").textContent = pad(df.h) + " h " + pad(df.mi) + " min " + pad(df.s) + " s de plus";
    var ms = now - start, sec = ms / 1000;
    var cards = [[nf(sec / 86400), "jours au total"], [nf(sec / 604800), "semaines"], [nf(sec / 3600), "heures"], [nf(sec / 60), "minutes"], [nf(sec), "secondes"]];
    var box = $("ecCards"); if (box.children.length !== cards.length) { box.textContent = ""; cards.forEach(function () { var c = document.createElement("div"); c.className = "card"; c.appendChild(document.createElement("b")); c.appendChild(document.createElement("span")); box.appendChild(c); }); }
    cards.forEach(function (c, i) { box.children[i].firstChild.textContent = c[0]; box.children[i].lastChild.textContent = c[1]; });
    $("ecSince").textContent = "Depuis le " + fmtDate(start) + " à " + pad(start.getHours()) + " h " + pad(start.getMinutes()) + ".";
    var nm = $("ecName").value.trim(); $("ecNameOut").textContent = nm; $("ecNameOut").hidden = !nm;
    document.title = big + (nm ? " · " + nm : "") + " – Temps écoulé";
  }
  function save() {
    var o = { d: $("ecDate").value, t: $("ecTime").value, n: $("ecName").value.trim().slice(0, 40) };
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
    try { history.replaceState(null, "", o.d ? "#d=" + o.d + "&t=" + (o.t || "00:00").replace(":", "") + (o.n ? "&n=" + encodeURIComponent(o.n) : "") : location.pathname); } catch (e) {}
  }
  function update() {
    start = parse(); clearInterval(timer);
    if (!start) { $("ecRes").hidden = true; $("ecErr").textContent = $("ecDate").value ? "Date non valide." : ""; return; }
    save(); render(); timer = setInterval(render, 1000);
  }
  var EX = [["J'ai arrêté de fumer", "Arrêt du tabac"], ["L'âge de mon enfant", "Mon enfant"], ["Ensemble depuis", "Notre couple"], ["Depuis le début de l'année", "Cette année"]];
  EX.forEach(function (e) {
    var b = document.createElement("button"); b.type = "button"; b.className = "act"; b.textContent = e[0];
    b.addEventListener("click", function () {
      $("ecName").value = e[1];
      if (e[0].indexOf("année") > 0) { $("ecDate").value = new Date().getFullYear() + "-01-01"; $("ecTime").value = "00:00"; }
      update(); if (!$("ecDate").value) $("ecDate").focus();
    });
    $("ecEx").appendChild(b);
  });
  $("ecDate").max = dkey(new Date());
  ["ecDate", "ecTime", "ecName"].forEach(function (id) { $(id).addEventListener("input", update); });
  $("ecForm").addEventListener("submit", function (e) { e.preventDefault(); update(); });
  $("ecCopy").addEventListener("click", function () {
    var m = $("ecMsg"), u = location.href;
    function fb() { m.textContent = "Copiez le lien dans la barre d'adresse."; }
    try { navigator.clipboard.writeText(u).then(function () { m.textContent = "Lien copié : il garde votre date."; }, fb); } catch (e) { fb(); }
  });
  $("ecFs").addEventListener("click", function () {
    var on = !document.body.classList.contains("ec-fs"); document.body.classList.toggle("ec-fs", on);
    $("ecFs").textContent = on ? "Quitter le plein écran" : "Plein écran";
    try { if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
  });
  document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement && document.body.classList.contains("ec-fs")) { document.body.classList.remove("ec-fs"); $("ecFs").textContent = "Plein écran"; } });
  (function init() {   // le lien prime, sinon la dernière date
    var o = null, h = location.hash.replace(/^#/, "");
    if (/^d=/.test(h)) {
      var q = {}; h.split("&").forEach(function (p) { var k = p.split("="); try { q[k[0]] = decodeURIComponent(k.slice(1).join("=")); } catch (e) {} });
      if (/^\d{4}-\d{2}-\d{2}$/.test(q.d || "")) o = { d: q.d, t: /^\d{4}$/.test(q.t || "") ? q.t.slice(0, 2) + ":" + q.t.slice(2) : "00:00", n: (q.n || "").slice(0, 40) };
    }
    if (!o) { try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {} }
    if (o && o.d) { $("ecDate").value = o.d; $("ecTime").value = o.t || "00:00"; $("ecName").value = o.n || ""; update(); }
  })();
})();
