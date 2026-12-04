/* Page « Mon suivi » : lit l'historique enregistré par le minuteur (navigateur uniquement). */
(function () {
  var KEY = "minuteur-suivi", KEYG = "minuteur-objectif", GOAL = 3600;
  try { var gv = parseInt(localStorage.getItem(KEYG), 10); if (gv >= 0 && gv <= 86400) GOAL = gv; } catch (e) {}   // objectif par jour, en secondes (0 = aucun)
  var $ = function (id) { return document.getElementById(id); };
  var DAY = 86400000, WEEKS = 52, S = { data: [], per: {}, cnt: {}, star: {}, today: startOfDay(Date.now()) }, st = { w: 0, m: 0, d: 0, tab: "year" };
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function load() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a.filter(ok) : []; } catch (e) { return []; }
  }
  function fin(r) { return r[3] !== 0; }   // session menée jusqu'au bout (les anciennes entrées le sont toutes)
  /* Sessions arrêtées sans passer par « Réinitialiser » (page quittée, onglet fermé) : reprises ici aussi, pour apparaître tout de suite. */
  (function () {
    var KP = "minuteur-encours", o = null, now = Date.now(), keep = {}, k, add = [];
    try { o = JSON.parse(localStorage.getItem(KP) || "{}"); } catch (e) {}
    if (!o || typeof o !== "object" || Array.isArray(o)) return;
    for (k in o) { var e = o[k]; if (e && (e.closed || now - e.t > 180000)) { if (e.sec >= 30 && e.t) add.push([Math.round(e.t), Math.round(e.sec), String(e.name || "").slice(0, 40), 0]); } else keep[k] = e; }
    if (!add.length && Object.keys(keep).length === Object.keys(o).length) return;
    try {
      var cur = JSON.parse(localStorage.getItem(KEY) || "[]"); if (!Array.isArray(cur)) cur = [];
      cur = cur.concat(add).sort(function (a, b) { return a[0] - b[0]; }).slice(-5000);
      localStorage.setItem(KEY, JSON.stringify(cur));
      if (Object.keys(keep).length) localStorage.setItem(KP, JSON.stringify(keep)); else localStorage.removeItem(KP);
    } catch (e2) {}
  })();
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

  function glevel(v) { return v ? (GOAL ? (v >= GOAL ? 4 : Math.max(1, Math.ceil(3 * v / GOAL))) : 2) : 0; }   // jour : 4 = objectif atteint
  function wlevel(days, tot) { return !tot ? 0 : !GOAL ? Math.min(4, 1 + Math.ceil(days / 2)) : days >= 5 ? 4 : days >= 3 ? 3 : days >= 1 ? 2 : 1; }   // semaine : selon le nombre de jours où l'objectif est atteint
  function level(v, max) { return v ? Math.max(1, Math.min(4, Math.ceil(4 * v / max))) : 0; }
  function short(d) { return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", ""); }
  function arrows(prev, next, canNext) {   // met à jour les flèches ‹ › d'une vue
    $(next).disabled = !canNext; $(prev).disabled = false;
  }

  /* Semaine : 7 barres, du lundi au dimanche ; flèches pour remonter dans le temps */
  function drawWeek() {
    var per = S.per, today = S.today, week0 = addDays(mondayOf(today), -7 * st.w), i;
    $("wTitle").textContent = st.w === 0 ? "Cette semaine" : "Semaine du " + short(week0) + " au " + short(addDays(week0, 6));
    arrows("wPrev", "wNext", st.w > 0);
    var bars = $("bars"); bars.textContent = "";
    var wmax = GOAL || 1800, tot = 0;
    for (i = 0; i < 7; i++) { var q = per[dkey(addDays(week0, i))] || 0; tot += q; if (q > wmax) wmax = q; }
    $("wTotal").textContent = tot ? fmt(tot) + " au total" : "";
    var names = ["L", "M", "M", "J", "V", "S", "D"];
    for (i = 0; i < 7; i++) {
      var dd = addDays(week0, i), sv = per[dkey(dd)] || 0, col = el("div", "bcol" + (dkey(dd) === dkey(today) ? " now" : "") + (GOAL && sv >= GOAL ? " done" : ""));
      col.appendChild(el("span", "bval", sv ? fmt(sv) + (S.star[dkey(dd)] ? " ★" : "") : ""));
      var track = el("div", "btrack"), fill = el("i"); fill.style.height = (sv ? Math.min(100, Math.max(4, Math.round(100 * sv / wmax))) : 0) + "%";
      track.appendChild(fill); col.appendChild(track); col.appendChild(el("span", "bname", names[i]));
      col.title = cap(longDate(dd)) + " : " + fmt(sv);
      bars.appendChild(col);
    }
  }


  /* Carte « ma semaine » : une image à partager. Elle ne contient que les totaux par jour, jamais les titres des sessions. */
  function weekCard() {
    var per = S.per, week0 = addDays(mondayOf(S.today), -7 * st.w), W = 1080, H = 1350, i;
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    var cs = getComputedStyle(document.body), bg = "#0e1013", fg = "#f2f4f7", mu = "#8b93a1", ac = "#7fd1a8", tr = "#1d2128";
    var F = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var vals = [], tot = 0, days = 0, mx = GOAL || 1800;
    for (i = 0; i < 7; i++) { var v = per[dkey(addDays(week0, i))] || 0; vals.push(v); tot += v; if (v) days++; if (v > mx) mx = v; }
    g.textAlign = "left"; g.fillStyle = mu; g.font = "500 38px " + F;
    g.fillText(st.w === 0 ? "MA SEMAINE" : "SEMAINE DU " + short(week0).toUpperCase(), 90, 140);
    g.fillStyle = fg; g.font = "300 190px " + F; g.fillText(fmt(tot) || "0 min", 90, 360);
    g.fillStyle = mu; g.font = "400 42px " + F; g.fillText(days ? days + (days > 1 ? " jours" : " jour") + " de travail" : "Pas encore de séance", 90, 430);
    var x0 = 90, bw = 100, gap = (W - 180 - 7 * bw) / 6, top = 520, bh = 560, names = ["L", "M", "M", "J", "V", "S", "D"];
    for (i = 0; i < 7; i++) {
      var x = x0 + i * (bw + gap), h = vals[i] ? Math.max(14, Math.round(bh * Math.min(1, vals[i] / mx))) : 0;
      g.fillStyle = tr; g.beginPath(); g.roundRect ? g.roundRect(x, top, bw, bh, 18) : g.rect(x, top, bw, bh); g.fill();
      if (h) { g.fillStyle = GOAL && vals[i] >= GOAL ? ac : "#5f6b7d"; g.beginPath(); g.roundRect ? g.roundRect(x, top + bh - h, bw, h, 18) : g.rect(x, top + bh - h, bw, h); g.fill(); }
      g.fillStyle = mu; g.textAlign = "center"; g.font = "500 40px " + F; g.fillText(names[i], x + bw / 2, top + bh + 70);
      if (S.star[dkey(addDays(week0, i))]) { g.fillStyle = ac; g.font = "500 36px " + F; g.fillText("★", x + bw / 2, top + bh + 125); }
    }
    g.textAlign = "left"; g.fillStyle = mu; g.font = "400 36px " + F; g.fillText("leminuteur.fr", 90, H - 80);
    g.textAlign = "right"; g.fillText("★ session terminée", W - 90, H - 80);
    return c;
  }
  (function () {
    var b = $("wShare"); if (!b) return;
    b.addEventListener("click", function () {
      var c = weekCard();
      c.toBlob(function (blob) {
        if (!blob) return;
        var f; try { f = new File([blob], "ma-semaine.png", { type: "image/png" }); } catch (e) { f = null; }
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: "Ma semaine sur Minuteur" }).catch(function () {}); return; }
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ma-semaine.png"; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, "image/png");
    });
  })();

  /* Année en cours : un carré par semaine (du lundi au dimanche), rangé mois par mois, pour que tout tienne sans défiler */
  function drawYear() {
    var per = S.per, today = S.today, yr = today.getFullYear(), heat = $("heat"); heat.textContent = "";
    var jan1 = new Date(yr, 0, 1), dec31 = new Date(yr, 11, 31), weeks = [], mon = mondayOf(jan1), max = 7200, k;
    while (mon <= dec31) {
      var tot = 0, days = 0, j, day, m0 = mon < jan1 ? 0 : mon.getMonth();
      for (j = 0; j < 7; j++) {
        day = addDays(mon, j);
        if (day.getFullYear() !== yr || day > today) continue;
        k = per[dkey(day)] || 0; tot += k; if (k) days++;
      }
      weeks.push({ mon: mon, month: m0, tot: tot, days: days });
      if (tot > max) max = tot;
      mon = addDays(mon, 7);
    }
    var cur = mondayOf(today), box = el("div", "yflat");
    weeks.forEach(function (w) {
      var fut = w.mon > today, gd = 0, jj;
      if (!fut) for (jj = 0; jj < 7; jj++) { var dy = addDays(w.mon, jj); if (dy.getFullYear() === yr && dy <= today && GOAL && (per[dkey(dy)] || 0) >= GOAL) gd++; else if (dy.getFullYear() === yr && dy <= today && !GOAL && (per[dkey(dy)] || 0)) gd++; }
      var b = el("button", "c " + (fut ? "fut" : "l" + wlevel(gd, w.tot)));
      b.type = "button";
      if (!fut) {
        var end = addDays(w.mon, 6), txt = "Semaine du " + w.mon.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) + " au " + end.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }) + " : " + (w.tot ? fmt(w.tot) + " · " + (GOAL ? "objectif atteint " + gd + (gd > 1 ? " jours" : " jour") : w.days + (w.days > 1 ? " jours" : " jour")) : "rien");
        b.setAttribute("aria-label", txt); b.title = txt; b.setAttribute("data-t", txt);
        if (dkey(w.mon) === dkey(cur)) b.className += " today";
      } else { b.disabled = true; b.setAttribute("aria-hidden", "true"); }
      box.appendChild(b);
    });
    heat.appendChild(box);
    heat.onclick = heat.onfocusin = heat.onmouseover = function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute("data-t")) $("dayInfo").textContent = t.getAttribute("data-t"); };
  }

  /* Mois : calendrier du mois choisi */
  function drawMonth() {
    var per = S.per, cnt = S.cnt, today = S.today, ref = new Date(today.getFullYear(), today.getMonth() - st.m, 1);
    var last = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
    $("vTitle").textContent = cap(ref.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
    arrows("vPrev", "vNext", st.m > 0);
    var body = $("vBody"); body.textContent = "";
    var cal = el("div", "mcal"), tot = 0, days = 0, max = 1800, i, v;
    ["L", "M", "M", "J", "V", "S", "D"].forEach(function (t) { cal.appendChild(el("span", "mh", t)); });
    for (i = 1; i <= last; i++) { v = per[dkey(new Date(ref.getFullYear(), ref.getMonth(), i))] || 0; if (v > max) max = v; }
    for (i = 0; i < (ref.getDay() + 6) % 7; i++) cal.appendChild(el("span", "mc empty"));
    for (i = 1; i <= last; i++) {
      var d = new Date(ref.getFullYear(), ref.getMonth(), i), k = dkey(d); v = per[k] || 0; tot += v; if (v) days++;
      var cell = el("button", "mc l" + glevel(v) + (d > today ? " fut" : "") + (k === dkey(today) ? " today" : ""));
      cell.type = "button"; cell.appendChild(el("span", "n", String(i))); if (d > today) { cell.disabled = true; cell.setAttribute("aria-hidden", "true"); }
      if (d <= today) {
        var txt = cap(longDate(d)) + " : " + (v ? fmt(v) + ((cnt[k] || 0) > 1 ? " · " + cnt[k] + " sessions" : "") : "rien");
        cell.title = txt; cell.setAttribute("aria-label", txt); cell.setAttribute("data-t", txt);
        if (v) cell.appendChild(el("span", "v", fmt(v)));
      } else cell.disabled = true;
      cal.appendChild(cell);
    }
    cal.onclick = cal.onfocusin = cal.onmouseover = function (e) { var t = e.target.closest ? e.target.closest("[data-t]") : null; if (t) $("vInfo").textContent = t.getAttribute("data-t"); };
    body.appendChild(cal);
    $("vTotal").textContent = tot ? fmt(tot) + " au total, sur " + days + (days > 1 ? " jours" : " jour") : "Rien ce mois-ci.";
    $("vInfo").textContent = "";
  }

  /* Jour : heures de la journée choisie + liste des sessions */
  function drawDay() {
    var today = S.today, day = addDays(today, -st.d), t0 = day.getTime(), hours = [], i;
    for (i = 0; i < 24; i++) hours.push(0);
    var list = [];
    S.data.forEach(function (r) {
      var end = r[0], beg = end - r[1] * 1000;
      if (end < t0 || beg >= t0 + DAY) {
        if (!(end >= t0 && end < t0 + DAY)) return;
      }
      if (end >= t0 && end < t0 + DAY) list.push(r);
      for (var h = 0; h < 24; h++) {   // répartit la session sur les heures qu'elle recouvre
        var h0 = t0 + h * 3600000, o = Math.min(end, h0 + 3600000) - Math.max(beg, h0);
        if (o > 0) hours[h] += o / 1000;
      }
    });
    $("vTitle").textContent = st.d === 0 ? "Aujourd'hui" : st.d === 1 ? "Hier" : cap(longDate(day));
    arrows("vPrev", "vNext", st.d > 0);
    var body = $("vBody"); body.textContent = "";
    var max = 1800, tot = 0;
    hours.forEach(function (v) { tot += v; if (v > max) max = v; });
    var hg = el("div", "hbars");
    hours.forEach(function (v, h) {
      var col = el("button", "hb"); col.type = "button";
      var track = el("span", "ht"), f = el("i"); f.style.height = v ? Math.max(5, Math.min(100, Math.round(100 * v / 3600))) + "%" : "0";
      track.appendChild(f); col.appendChild(track);
      col.appendChild(el("span", "hl", h % 6 === 0 ? String(h) : ""));
      var txt = pad(h) + " h – " + pad((h + 1) % 24) + " h : " + (v ? fmt(v) : "rien");
      col.title = txt; col.setAttribute("aria-label", txt); col.setAttribute("data-t", txt); hg.appendChild(col);
    });
    hg.onclick = hg.onfocusin = hg.onmouseover = function (e) { var t = e.target.closest ? e.target.closest("[data-t]") : null; if (t) $("vInfo").textContent = t.getAttribute("data-t"); };
    body.appendChild(hg);
    var ul = el("ul", "recent day-list");
    list.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) {
      var e = new Date(r[0]), b = new Date(r[0] - r[1] * 1000), li = el("li");
      li.appendChild(el("span", "w", pad(b.getHours()) + ":" + pad(b.getMinutes()) + " – " + pad(e.getHours()) + ":" + pad(e.getMinutes())));
      li.appendChild(el("span", "n", (fin(r) ? "★ " : "") + (r[2] || ""))); li.appendChild(el("span", "d", fmt(r[1]))); ul.appendChild(li);
    });
    if (list.length) body.appendChild(ul);
    $("vTotal").textContent = list.length ? fmt(tot) + " au total, en " + list.length + (list.length > 1 ? " sessions" : " session") : "Rien ce jour-là.";
    $("vInfo").textContent = "";
  }

  var VNAMES = { year: "Année", month: "Mois", day: "Jour" };
  function drawMore() {
    var t = st.tab;
    $("yearBox").hidden = t !== "year"; $("vBody").hidden = t === "year";
    $("vPrev").hidden = $("vNext").hidden = t === "year";
    $("vSelTxt").textContent = VNAMES[t];
    Array.prototype.forEach.call(document.querySelectorAll("#vSel .vopts button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === t)); });
    if (t === "year") {
      $("vTitle").textContent = String(S.today.getFullYear()); $("vTotal").textContent = ""; $("vInfo").textContent = "";
      drawYear();
    } else if (t === "month") drawMonth(); else drawDay();
  }
  function step(dir) { if (st.tab === "month") st.m = Math.max(0, st.m + dir); else st.d = Math.max(0, st.d + dir); drawMore(); }
  $("wPrev").addEventListener("click", function () { st.w++; drawWeek(); });
  $("wNext").addEventListener("click", function () { if (st.w > 0) { st.w--; drawWeek(); } });
  $("vPrev").addEventListener("click", function () { step(1); });
  $("vNext").addEventListener("click", function () { step(-1); });
  Array.prototype.forEach.call(document.querySelectorAll("#vSel .vopts button"), function (b) {
    b.addEventListener("click", function () { st.tab = b.getAttribute("data-v"); $("vSel").open = false; drawMore(); });
  });
  document.addEventListener("click", function (e) { var d = $("vSel"); if (d.open && !d.contains(e.target)) d.open = false; });

  var recOpen = false;
  $("recMore").addEventListener("click", function () { recOpen = !recOpen; render(); });

  /* Objectif par jour */
  var gsel = $("goalSel");
  gsel.value = String(GOAL);
  if (gsel.value !== String(GOAL)) { var op = el("option", "", fmt(GOAL)); op.value = String(GOAL); gsel.appendChild(op); gsel.value = String(GOAL); }
  gsel.addEventListener("change", function () { GOAL = parseInt(gsel.value, 10) || 0; try { localStorage.setItem(KEYG, String(GOAL)); } catch (e) {} render(); });
  function drawGoal(todaySec) {
    var box = $("goalBar"), txt = $("goalTxt");
    if (!GOAL) { box.hidden = true; txt.textContent = "Aucun objectif : choisissez une durée pour suivre votre progression chaque jour."; return; }
    box.hidden = false;
    var pc = Math.min(100, Math.round(100 * todaySec / GOAL));
    box.style.width = pc + "%";
    $("goalBar").closest(".goal").classList.toggle("reached", todaySec >= GOAL);
    txt.textContent = todaySec >= GOAL ? "Objectif du jour atteint : " + fmt(todaySec) + " sur " + fmt(GOAL) + ". Bravo !" : "Aujourd'hui : " + fmt(todaySec) + " sur " + fmt(GOAL) + (todaySec ? ". Encore " + fmt(GOAL - todaySec) + "." : ".");
  }

  function render() {
    var data = load(), per = {}, cnt = {}, star = {}, nfin = 0, total = 0, byName = {}, today = startOfDay(Date.now());
    data.forEach(function (r) {
      var k = dkey(new Date(r[0]));
      if (fin(r)) { star[k] = (star[k] || 0) + 1; nfin++; }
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
    else if (star[dkey(today)] >= 3) cheer = star[dkey(today)] + " sessions menées jusqu'au bout aujourd'hui ★ Bravo !";
    else if (todaySec >= 3600) cheer = "Plus d'une heure aujourd'hui. Bien joué.";
    else if (todaySec > 0) cheer = "Une bonne session aujourd'hui. Chaque minute compte.";
    else cheer = "Content de vous revoir. Prêt pour une nouvelle session ?";
    $("cheer").textContent = cheer;

    // Cartes
    var week0 = mondayOf(today), weekSec = 0, i;
    for (i = 0; i < 7; i++) weekSec += per[dkey(addDays(week0, i))] || 0;
    var cards = $("cards"); cards.textContent = "";
    [[fmt(todaySec), "Aujourd'hui"], [fmt(weekSec), "Cette semaine"], [streak + (streak > 1 ? " jours" : " jour"), "Série en cours"], ["★ " + nfin + " / " + data.length, "Sessions menées au bout"]].forEach(function (c) {
      var card = el("div", "card"); card.appendChild(el("b", "", c[0])); card.appendChild(el("span", "", c[1])); cards.appendChild(card);
    });

    S = { data: data, per: per, cnt: cnt, star: star, today: today };
    drawGoal(todaySec);
    drawWeek(); drawMore();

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
    var recAll = data.slice(-30).reverse(), recN = recOpen ? recAll.length : 3;
    var more = $("recMore"); more.hidden = recAll.length <= 3; more.textContent = recOpen ? "Voir moins" : "Voir plus";
    recAll.slice(0, recN).forEach(function (r) {
      var t = new Date(r[0]), dayN = Math.round((today - startOfDay(t)) / DAY);
      var when = (dayN === 0 ? "Aujourd'hui" : dayN === 1 ? "Hier" : cap(t.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }).replace(".", ""))) + ", " + pad(t.getHours()) + ":" + pad(t.getMinutes());
      var li = el("li"); li.appendChild(el("span", "w", when)); li.appendChild(el("span", "n", (fin(r) ? "★ " : "") + (r[2] || ""))); li.appendChild(el("span", "d", fmt(r[1]))); rec.appendChild(li);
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
        inc = inc.filter(ok).map(function (r) { return [Math.round(r[0]), Math.round(r[1]), String(r[2] || "").slice(0, 40), r[3] === 0 ? 0 : 1]; });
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
  window.addEventListener("storage", function (e) { if (e.key === KEY || e.key === null) render(); });   // un autre onglet vient d'ajouter une session

  /* Bouton en haut à gauche : porte le nom du dernier outil utilisé et y ramène */
  (function () {
    var back = $("backTool"), nm = $("backName"); if (!back || !nm) return;
    var ok = { "/": "Minuteur", "/chronometre/": "Chronomètre", "/horloge/": "Horloge" };
    try {
      var d = JSON.parse(localStorage.getItem("minuteur-dernier") || "null");
      if (d && typeof d.n === "string" && typeof d.u === "string" && /^\/[a-z0-9\-\/]*$/.test(d.u) && d.u.indexOf("//") < 0 && d.n.length < 30) { nm.textContent = d.n; back.setAttribute("href", d.u); }
    } catch (e) {}
  })();
})();
