/* Page « Mon suivi » : lit l'historique enregistré par le minuteur (navigateur uniquement). */
(function () {
  var KEY = "minuteur-suivi";
  var $ = function (id) { return document.getElementById(id); };
  var DAY = 86400000, WEEKS = 26;
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function load() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a.filter(ok) : []; } catch (e) { return []; }
  }
  function ok(r) { return r && r.length >= 2 && isFinite(r[0]) && isFinite(r[1]) && r[1] > 0; }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } }
  function fmt(sec) {
    var m = Math.round(sec / 60), h = Math.floor(m / 60);
    if (sec <= 0) return "0 min";
    if (sec < 60) return Math.round(sec) + " s";
    return h ? h + " h" + (m % 60 ? " " + pad(m % 60) : "") : m + " min";
  }
  function dkey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function startOfDay(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function mondayOf(d) { return addDays(startOfDay(d), -((d.getDay() + 6) % 7)); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function longDate(d) { return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function render() {
    var data = load(), per = {}, cnt = {}, total = 0, byName = {}, today = startOfDay(Date.now());
    data.forEach(function (r) {
      var k = dkey(new Date(r[0]));
      per[k] = (per[k] || 0) + r[1]; cnt[k] = (cnt[k] || 0) + 1; total += r[1];
      var n = (r[2] || "").trim(), nk = n.toLowerCase();
      if (!byName[nk]) byName[nk] = { n: n, s: 0, c: 0 };
      byName[nk].s += r[1]; byName[nk].c++;
    });
    var days = Object.keys(per).length;

    // Total et phrase d'encouragement
    $("bigTotal").textContent = fmt(total);
    $("bigLabel").textContent = data.length ? "de travail au total, sur " + days + (days > 1 ? " jours" : " jour") : "pour l'instant";
    var todaySec = per[dkey(today)] || 0;
    // Série : jours consécutifs avec au moins une session (si rien aujourd'hui, la série d'hier continue)
    var streak = 0, d = per[dkey(today)] ? today : addDays(today, -1);
    while (per[dkey(d)]) { streak++; d = addDays(d, -1); }
    var cheer = "";
    if (!data.length) cheer = "Lancez un minuteur et laissez-le aller jusqu'au bout : il apparaîtra ici.";
    else if (streak >= 3) cheer = streak + " jours d'affilée. Beau rythme, continuez ainsi.";
    else if (todaySec >= 3600) cheer = "Plus d'une heure aujourd'hui. Bien joué.";
    else if (todaySec > 0) cheer = "Une bonne session aujourd'hui. Chaque minute compte.";
    else cheer = "Content de vous revoir. Prêt pour une nouvelle session ?";
    $("cheer").textContent = cheer;

    // Cartes
    var week0 = mondayOf(today), weekSec = 0, i;
    for (i = 0; i < 7; i++) weekSec += per[dkey(addDays(week0, i))] || 0;
    var cards = $("cards"); cards.textContent = "";
    [[fmt(todaySec), "Aujourd'hui"], [fmt(weekSec), "Cette semaine"], [streak + (streak > 1 ? " jours" : " jour"), "Série en cours"], [String(data.length), data.length > 1 ? "Sessions terminées" : "Session terminée"]].forEach(function (c) {
      var card = el("div", "card"); card.appendChild(el("b", "", c[0])); card.appendChild(el("span", "", c[1])); cards.appendChild(card);
    });

    // Calendrier : 26 semaines, une colonne par semaine, du lundi au dimanche
    var heat = $("heat"); heat.textContent = "";
    var first = addDays(week0, -7 * (WEEKS - 1)), max = 3600, k;
    for (k in per) if (per[k] > max) max = per[k];
    var months = el("div", "months"), grid = el("div", "grid"), wd = el("div", "wdays");
    ["Lun", "", "Mer", "", "Ven", "", ""].forEach(function (t) { wd.appendChild(el("span", "", t)); });
    var lastMonth = -1;
    for (var w = 0; w < WEEKS; w++) {
      var mon = addDays(first, 7 * w), lab = "";
      if (mon.getMonth() !== lastMonth && (w === 0 || mon.getDate() <= 7)) { lab = mon.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""); lastMonth = mon.getMonth(); }
      months.appendChild(el("span", "", lab));
      for (var j = 0; j < 7; j++) {
        var day = addDays(mon, j), v = per[dkey(day)] || 0, c = cnt[dkey(day)] || 0;
        var b = el("button", "c " + (day > today ? "fut" : "l" + (v ? Math.max(1, Math.min(4, Math.ceil(4 * v / max))) : 0)));
        b.type = "button";
        if (day <= today) {
          var txt = cap(longDate(day)) + " : " + (v ? fmt(v) + (c > 1 ? " · " + c + " sessions" : "") : "rien");
          b.setAttribute("aria-label", txt); b.title = txt; b.setAttribute("data-t", txt);
          if (dkey(day) === dkey(today)) b.className += " today";
        } else b.disabled = true;
        grid.appendChild(b);
      }
    }
    var left = el("div", "heat-left"); left.appendChild(el("span", "sp")); left.appendChild(wd);
    var right = el("div", "heat-right"); right.appendChild(months); right.appendChild(grid);
    heat.appendChild(left); heat.appendChild(right);
    heat.onclick = heat.onfocusin = heat.onmouseover = function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute("data-t")) $("dayInfo").textContent = t.getAttribute("data-t"); };

    // Cette semaine : 7 barres
    var bars = $("bars"); bars.textContent = "";
    var wmax = 1800;
    for (i = 0; i < 7; i++) { var q = per[dkey(addDays(week0, i))] || 0; if (q > wmax) wmax = q; }
    var names = ["L", "M", "M", "J", "V", "S", "D"];
    for (i = 0; i < 7; i++) {
      var dd = addDays(week0, i), s = per[dkey(dd)] || 0, col = el("div", "bcol" + (dkey(dd) === dkey(today) ? " now" : ""));
      col.appendChild(el("span", "bval", s ? fmt(s) : ""));
      var track = el("div", "btrack"), fill = el("i"); fill.style.height = (s ? Math.max(4, Math.round(100 * s / wmax)) : 0) + "%";
      track.appendChild(fill); col.appendChild(track); col.appendChild(el("span", "bname", names[i]));
      col.title = cap(longDate(dd)) + " : " + fmt(s);
      bars.appendChild(col);
    }

    // Par titre
    var list = Object.keys(byName).map(function (x) { return byName[x]; }).sort(function (a, b) { return b.s - a.s; });
    var named = list.filter(function (x) { return x.n; });
    var box = $("byTitleBox"), ul = $("byTitle"); ul.textContent = "";
    box.hidden = !named.length;
    if (named.length) {
      var top = list.slice(0, 6), tmax = top[0].s;
      top.forEach(function (x) {
        var li = el("li"), row = el("div", "rrow");
        row.appendChild(el("span", "rn", x.n || "Sans titre")); row.appendChild(el("span", "rt", fmt(x.s)));
        var bar = el("div", "rbar"), f = el("i"); f.style.width = Math.max(3, Math.round(100 * x.s / tmax)) + "%"; bar.appendChild(f);
        li.appendChild(row); li.appendChild(bar); ul.appendChild(li);
      });
    }

    // Dernières sessions
    var rec = $("recent"); rec.textContent = "";
    $("recentBox").hidden = !data.length;
    data.slice(-10).reverse().forEach(function (r) {
      var t = new Date(r[0]), dayN = Math.round((today - startOfDay(t)) / DAY);
      var when = (dayN === 0 ? "Aujourd'hui" : dayN === 1 ? "Hier" : cap(t.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }).replace(".", ""))) + ", " + pad(t.getHours()) + ":" + pad(t.getMinutes());
      var li = el("li"); li.appendChild(el("span", "w", when)); li.appendChild(el("span", "n", r[2] || "")); li.appendChild(el("span", "d", fmt(r[1]))); rec.appendChild(li);
    });
  }

  function msg(t) { $("msg").textContent = t; }

  $("expBtn").addEventListener("click", function () {
    var data = load();
    if (!data.length) { msg("Rien à exporter pour l'instant."); return; }
    var blob = new Blob([JSON.stringify({ app: "minuteur", version: 1, sessions: data })], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "minuteur-suivi-" + dkey(new Date()) + ".json";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    msg("Suivi exporté.");
  });
  $("impBtn").addEventListener("click", function () { $("impFile").click(); });
  $("impFile").addEventListener("change", function () {
    var f = this.files && this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var j = JSON.parse(rd.result), inc = (j && j.sessions) || (Array.isArray(j) ? j : []);
        inc = inc.filter(ok).map(function (r) { return [Math.round(r[0]), Math.round(r[1]), String(r[2] || "").slice(0, 40)]; });
        var cur = load(), seen = {}, added = 0;
        cur.forEach(function (r) { seen[r[0] + "|" + r[1]] = 1; });
        inc.forEach(function (r) { if (!seen[r[0] + "|" + r[1]]) { cur.push(r); seen[r[0] + "|" + r[1]] = 1; added++; } });
        cur.sort(function (a, b) { return a[0] - b[0]; });
        if (cur.length > 5000) cur = cur.slice(-5000);
        save(cur); render();
        msg(added ? added + (added > 1 ? " sessions importées." : " session importée.") : "Rien de nouveau dans ce fichier.");
      } catch (e) { msg("Ce fichier n'est pas un suivi valide."); }
    };
    rd.readAsText(f); this.value = "";
  });
  $("clrBtn").addEventListener("click", function () { $("clrBtn").hidden = true; $("clrConfirm").hidden = false; $("clrNo").focus(); });
  $("clrNo").addEventListener("click", function () { $("clrConfirm").hidden = true; $("clrBtn").hidden = false; $("clrBtn").focus(); });
  $("clrYes").addEventListener("click", function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    $("clrConfirm").hidden = true; $("clrBtn").hidden = false; render(); msg("Suivi effacé.");
  });
  render();
})();
