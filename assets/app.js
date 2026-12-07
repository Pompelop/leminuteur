(function () {
  var $ = function (id) { return document.getElementById(id); };
  var APP_SRC = (document.currentScript && document.currentScript.src) || "";
  var focus = { topic: "", listener: null, phone: "none", auto: false, armed: false, lastT: 0, lastSeen: 0, key: "", net: false, timer: 0, ui: null, line: null };
  var stage = $("stage"), digits = $("digits"), ringFg = $("ringFg");
  var CIRC = 2 * Math.PI * 92;
  var pip = { win: null, video: null, canvas: null, timer: 0, ui: null, n: 0, lastKey: "" };

  /* Icône de l'onglet : un petit anneau qui se vide avec le minuteur. */
  var iconEl = $("favicon"), iconCanvas = document.createElement("canvas"), lastIconKey = "";
  iconCanvas.width = iconCanvas.height = 64;
  function drawIcon(ratio) {
    var key = Math.round(ratio * 100) + "-" + state;
    if (key === lastIconKey) return;
    lastIconKey = key;
    try {
      var c = iconCanvas.getContext("2d");
      if (!c) return;
      c.clearRect(0, 0, 64, 64);
      c.fillStyle = "#0e1013";
      c.beginPath();
      if (c.roundRect) c.roundRect(0, 0, 64, 64, 14); else c.rect(0, 0, 64, 64);
      c.fill();
      var on = state === "paused" ? "#7d8593" : "#9dbbd8";
      c.fillStyle = on;
      c.beginPath();
      if (c.roundRect) c.roundRect(27, 5, 10, 6, 2); else c.rect(27, 5, 10, 6);
      c.fill();
      c.lineWidth = 6; c.lineCap = "round";
      c.strokeStyle = "#2b313a";
      c.beginPath(); c.arc(32, 36, 20, 0, Math.PI * 2); c.stroke();
      if (ratio > 0.002) {
        c.strokeStyle = on;
        c.beginPath(); c.arc(32, 36, 20, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2); c.stroke();
      }
      c.lineWidth = 4; c.strokeStyle = "#c9d3de";
      c.beginPath(); c.moveTo(32, 36); c.lineTo(32, 24); c.moveTo(32, 36); c.lineTo(40, 41); c.stroke();
      iconEl.type = "image/png";
      iconEl.href = iconCanvas.toDataURL("image/png");
    } catch (e) {}
  }
  var durEl = $("dur"), tip = $("tip"), startBtn = $("startBtn"), resetBtn = $("resetBtn"), titleEl = $("titleEl");
  var fsBtn = $("fsBtn") || document.createElement("button"), presets = $("presets");

  var state = "idle";   // idle | running | paused | done
  var interacted = false;   // avant toute action, l'onglet garde son titre et son icône d'origine
  var total = 300000, remaining = total, endAt = 0, tick = null, audio = null, wake = null;
  var DEFAULT_TIP = "";

  /* ===== Mode avancé : moteur d'enchaînement d'étapes (la fenêtre de réglage est plus bas) ===== */
  var KEY_ADV = "minuteur-avance";
  var SOUNDS = [["soft", "Douce"], ["bell", "Cloche"], ["bip", "Bips"], ["none", "Aucun"]];
  function defaultAdv() {
    return { on: false, steps: [{ n: "Travail", d: "10", snd: "soft", wait: false }, { n: "Pause", d: "10", snd: "bell", wait: false }],
      cycles: 1, loop: false, auto: true, prep: 0, warn: 0, over: false, notif: false, vol: 0.25, mute: false };
  }
  function cleanAdv(o) {
    var d = defaultAdv();
    if (!o || typeof o !== "object") return d;
    if (Array.isArray(o.steps)) {
      d.steps = o.steps.slice(0, 30).map(function (s) {
        s = s || {};
        var snd = String(s.snd || "soft");
        return { n: String(s.n == null ? "" : s.n).slice(0, 24), d: String(s.d == null ? "" : s.d).slice(0, 8),
          snd: SOUNDS.some(function (x) { return x[0] === snd; }) ? snd : "soft" };
      });
    }
    var c = parseInt(o.cycles, 10); d.cycles = c >= 1 && c <= 99 ? c : 1;
    d.loop = !!o.loop; d.auto = o.auto !== false; d.over = !!o.over; d.notif = !!o.notif; d.mute = !!o.mute; d.on = !!o.on;
    d.prep = [0, 3, 5, 10].indexOf(+o.prep) >= 0 ? +o.prep : 0;
    d.warn = [0, 10, 60].indexOf(+o.warn) >= 0 ? +o.warn : 0;
    var v = parseFloat(o.vol); d.vol = v >= 0 && v <= 1 ? v : 0.25;
    return d;
  }
  var adv;
  try { adv = cleanAdv(JSON.parse(load(KEY_ADV) || "null")); } catch (e) { adv = defaultAdv(); }
  // Une page « minuteur N minutes » reste un simple minuteur de N minutes.
  if (document.body.hasAttribute("data-default-min")) adv.on = false;
  function advCore() { return { steps: adv.steps, cycles: adv.cycles, loop: adv.loop, auto: adv.auto, prep: adv.prep, warn: adv.warn, over: adv.over }; }

  // Séquence reçue par un lien de partage (#seq=...) : elle est chargée et activée.
  (function () {
    var m = /^#seq=([A-Za-z0-9_\-]+)$/.exec(location.hash);
    if (!m) return;
    try {
      var o = cleanAdv(JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))))));
      o.on = true; o.notif = adv.notif; o.vol = adv.vol; o.mute = adv.mute;
      adv = o;
      store(KEY_ADV, JSON.stringify(adv));
    } catch (e) {}
  })();

  var seq = [], seqIdx = 0, phase = "step", overAt = 0, warned = false, lastSec = -1, lastLabel = "";
  var stepLabelEl = document.createElement("div");
  stepLabelEl.className = "step-label"; stepLabelEl.hidden = true;
  titleEl.parentNode.appendChild(stepLabelEl);
  var advBtnEl = $("advBtn");

  // Durée d'une étape : « 25 », « 2,30 » (minutes) ou « 15h30 » (jusqu'à cette heure, aujourd'hui ou demain).
  function untilMs(t) {
    var m = /^(\d{1,2})\s*h\s*(\d{1,2})?$/i.exec(String(t).trim());
    if (!m) return null;
    var h = +m[1], mi = m[2] ? +m[2] : 0;
    if (h > 23 || mi > 59) return null;
    var n = new Date(), g = new Date(n.getFullYear(), n.getMonth(), n.getDate(), h, mi, 0, 0);
    if (g.getTime() <= n.getTime() + 1000) g.setDate(g.getDate() + 1);
    return g.getTime() - n.getTime();
  }
  function stepMs(s) { var u = untilMs(s.d); return u !== null ? u : parse(s.d); }
  function buildSeq() { seq = adv.steps.filter(function (s) { var m = stepMs(s); return m !== null && m > 0; }); }
  function posStep(p) { return seq[p % seq.length]; }
  function seqTotal() { return adv.loop ? Infinity : seq.length * adv.cycles; }
  function advName() {
    if (!adv.on || !seq.length) return "";
    if (phase === "prep") return "Préparation";
    return posStep(seqIdx).n || "Étape " + (seqIdx % seq.length + 1);
  }
  function advRender() {
    document.body.classList.toggle("adv", adv.on);
    modeUi();
    if (!adv.on) { stepLabelEl.hidden = true; return; }
    startBtn.disabled = seq.length === 0;
    var a = seq.length ? advName() : "Ajoutez une étape", b = "";
    if (seq.length && phase === "step") {
      var n = seq.length, c = Math.floor(seqIdx / n) + 1;
      b = (seqIdx % n + 1) + "/" + n;
      if (adv.loop) b += " · tour " + c; else if (adv.cycles > 1) b += " · tour " + c + "/" + adv.cycles;
    }
    var key = a + "|" + b;
    if (key !== lastLabel) {
      lastLabel = key;
      stepLabelEl.textContent = "";
      var s1 = document.createElement("span"); s1.className = "nm"; s1.textContent = a; stepLabelEl.appendChild(s1);
      if (b) { var s2 = document.createElement("small"); s2.textContent = b; stepLabelEl.appendChild(s2); }
    }
    stepLabelEl.hidden = false;
  }

  // Son : volume du mode avancé (1 en mode simple).
  function volK() { return adv.mute ? 0 : adv.vol / 0.6; }
  function tone(f, t, g, att, dur) {
    var k = volK();
    if (!audio || k <= 0) return;
    try {
      var osc = audio.createOscillator(), gn = audio.createGain();
      osc.type = "sine"; osc.frequency.value = f;
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.linearRampToValueAtTime(g * k, t + att);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gn); gn.connect(audio.destination);
      osc.start(t); osc.stop(t + dur + 0.1);
    } catch (e) {}
  }
  function bell() { if (!audio) return; var t = audio.currentTime; tone(880, t, 0.16, 0.01, 2.4); tone(1320, t, 0.05, 0.01, 1.6); }
  function bip() { if (!audio) return; var t = audio.currentTime; tone(740, t, 0.1, 0.01, 0.2); tone(740, t + 0.3, 0.1, 0.01, 0.2); }
  function tick1() { if (!audio) return; tone(600, audio.currentTime, 0.07, 0.01, 0.15); }
  function play(kind) {
    ensureAudio();
    if (kind === "none") return;
    if (kind === "bell") bell(); else if (kind === "bip") bip(); else chime();
  }
  function notify(body) {
    try {
      if (adv.notif && document.hidden && window.Notification && Notification.permission === "granted") new Notification("Minuteur", { body: body });
    } catch (e) {}
  }

  // Déroulement
  function advPrepare() {   // repos, au début de la séquence
    clearInterval(tick); releaseWake();
    overAt = 0; seqIdx = 0; phase = "step"; buildSeq();
    state = "idle";
    total = seq.length ? stepMs(seq[0]) : 0; remaining = total;
  }
  function runFor() {
    endAt = Date.now() + remaining; state = "running";
    clearInterval(tick); tick = setInterval(loop, 200);
    requestWake(); render();
  }
  function advBegin() {
    buildSeq();
    if (!seq.length) return;
    seqIdx = 0; overAt = 0; ensureAudio();
    if (adv.prep > 0) { phase = "prep"; total = remaining = adv.prep * 1000; lastSec = -1; runFor(); }
    else beginStep(0, true);
  }
  function beginStep(p, go) {
    seqIdx = p; phase = "step"; warned = false;
    total = remaining = stepMs(posStep(p)) || 0;
    if (total <= 0) { advEnd(); return; }
    if (go) runFor();
    else { clearInterval(tick); releaseWake(); state = "paused"; render(); }
  }
  function advEnd() {   // fin de toute la séquence
    clearInterval(tick); releaseWake();
    remaining = 0; state = "done";
    if (adv.over) { overAt = Date.now(); tick = setInterval(loop, 500); }
    render();
  }
  function advFinish() {
    if (phase === "prep") { beginStep(0, true); return; }
    var st = posStep(seqIdx), next = seqIdx + 1, last = next >= seqTotal();
    if (!/^\s*(pause|repos|break|rest|r[ée]cup)/i.test(st.n || "")) logSession(total / 1000, st.n || titleEl.value, true);
    play(st.snd);
    notify(last ? "Séquence terminée" : "Étape suivante : " + (posStep(next).n || "Étape " + (next % seq.length + 1)));
    if (last) { advEnd(); return; }
    beginStep(next, adv.auto);
  }
  function advTicks() {   // signaux : compte à rebours de départ (3, 2, 1) et alerte avant la fin
    var sec = Math.ceil(remaining / 1000);
    if (phase === "prep") {
      if (sec !== lastSec && sec >= 1 && sec <= 3) tick1();
      lastSec = sec;
    } else if (adv.warn > 0 && !warned && remaining <= adv.warn * 1000 && total > adv.warn * 1000 + 2000) {
      warned = true; tick1();
    }
  }
  function advAdjust(ms) {   // avancer ou reculer pendant le décompte
    if (state !== "running" && state !== "paused") return;
    var rem = state === "running" ? Math.max(0, endAt - Date.now()) : remaining;
    var r = Math.max(1000, rem + ms);
    if (r > total) total = r;
    remaining = r;
    if (state === "running") endAt = Date.now() + r;
    render();
  }
  function advSkip(dir) {
    if (!adv.on || (state !== "running" && state !== "paused")) return;
    var go = state === "running", rem = go ? Math.max(0, endAt - Date.now()) : remaining;
    ensureAudio();
    var p = phase === "prep" ? 0 : seqIdx + dir;
    if (phase !== "prep" && dir < 0 && total - rem > 3000) p = seqIdx;   // « Précédent » recommence d'abord l'étape en cours
    if (p < 0) p = 0;
    if (phase !== "prep") flushPartial();
    if (p >= seqTotal()) { advEnd(); return; }
    beginStep(p, go);
  }

  /* ===== Chronomètre : le temps monte, avec des tours ===== */
  var sw = { on: false, state: "idle", t0: 0, acc: 0, laps: [], timer: null, prevAdv: false };
  var swMain = document.createTextNode(""), swCs = document.createElement("span");
  swCs.className = "cs";
  var swWrap = document.createElement("span");
  swWrap.className = "swwrap"; swWrap.appendChild(swMain); swWrap.appendChild(swCs);
  var lapBtn = document.createElement("button");
  lapBtn.type = "button"; lapBtn.className = "btn"; lapBtn.id = "lapBtn"; lapBtn.textContent = "Tour";
  resetBtn.parentNode.insertBefore(lapBtn, resetBtn);
  var lapsEl = document.createElement("ol");
  lapsEl.className = "laps"; lapsEl.hidden = true; lapsEl.setAttribute("aria-label", "Tours");
  stage.appendChild(lapsEl);
  var swLogBtn = document.createElement("button");   // à l'arrêt : ajoute la session de travail au suivi
  swLogBtn.type = "button"; swLogBtn.className = "btn swlog"; swLogBtn.id = "swLog"; swLogBtn.hidden = true;
  stage.appendChild(swLogBtn);
  var swBigBtn = document.createElement("button");   // style Horloge : chrono en grand ou en petit
  swBigBtn.type = "button"; swBigBtn.className = "chip swbig-btn"; swBigBtn.id = "swBig"; swBigBtn.setAttribute("aria-pressed", "false"); swBigBtn.textContent = "Masquer le chrono";
  stage.appendChild(swBigBtn);
  swBigBtn.addEventListener("click", function () {
    var on = !document.body.classList.contains("swhide");   // le chrono continue de tourner, seul l'affichage disparaît
    document.body.classList.toggle("swhide", on); swBigBtn.setAttribute("aria-pressed", String(on));
    swBigBtn.textContent = on ? "Afficher le chrono" : "Masquer le chrono";
    store("minuteur-chrono-cache", on ? "1" : "0");
  });
  if (load("minuteur-chrono-cache") === "1") { document.body.classList.add("swhide"); swBigBtn.setAttribute("aria-pressed", "true"); swBigBtn.textContent = "Afficher le chrono"; }
  swLogBtn.addEventListener("click", function () {
    var sec = swElapsed() / 1000;
    logSession(sec, titleEl.value, true, 0, 1);   // le temps ajouté est exactement celui du chronomètre
    swReset();
  });
  function swLogUi() {
    var show = sw.on && swOpt.work && !live.viewer && sw.state === "paused" && swElapsed() >= 1000;
    swLogBtn.hidden = !show;
    if (show) swLogBtn.textContent = "Ajouter " + fmtWork(swElapsed() / 1000) + " à mon suivi";
  }
  function swElapsed() { return sw.acc + (sw.state === "running" ? Date.now() - sw.t0 : 0); }
  function swParts(ms) {
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return { main: (h > 0 ? h + ":" + pad(m) : pad(m)) + ":" + pad(r), cs: pad(Math.floor(ms / 10) % 100) };
  }
  function swText(ms) { var p = swParts(ms); return p.main + "." + p.cs; }
  var swOpt = { sig: 0, cs: true, work: false };   // signal sonore régulier (minutes, 0 = aucun) ; centièmes affichés
  try { var so = JSON.parse(localStorage.getItem("minuteur-chrono") || "{}"); if ([0, 1, 5, 10, 15, 30].indexOf(so.sig) >= 0) swOpt.sig = so.sig; if (so.cs === false) swOpt.cs = false; if (so.work === true) swOpt.work = true; } catch (e) {}
  var swLastSig = 0;
  var swTurn = 1;   // durée d'un tour complet du rond, en minutes
  try { var tt = parseInt(localStorage.getItem("minuteur-tour"), 10); if ([1, 5, 10, 15, 30, 60].indexOf(tt) >= 0) swTurn = tt; } catch (e) {}
  function swTurnUi() {
    var box = $("turns"), sum = $("turnSum"); if (!box) return;
    if (!box.firstChild) [1, 5, 10, 15, 30, 60].forEach(function (m) {
      var b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.setAttribute("data-m", m);
      b.textContent = m === 60 ? "1 heure" : m + (m === 1 ? " minute" : " minutes");
      b.addEventListener("click", function () {
        swTurn = m; try { localStorage.setItem("minuteur-tour", String(m)); } catch (e) {}
        swTurnUi(); if (sw.on) swRender();
      });
      box.appendChild(b);
    });
    Array.prototype.forEach.call(box.children, function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-m") === swTurn)); });
    if (sum) sum.textContent = "Durée de l'anneau : " + (swTurn === 60 ? "1 heure" : swTurn + " min");
  }
  /* Style horloge : les aiguilles partent de 0 (midi) et mesurent le temps écoulé : secondes, minutes, heures */
  function swClockHands() {   // chronomètre en style Horloge : les aiguilles donnent la vraie heure, le chrono tourne en petit dessous
    var n = new Date(), s2 = n.getSeconds() + n.getMilliseconds() / 1000, m2 = n.getMinutes(), h2 = n.getHours() % 12;
    rot(sHand, s2 * 6); applyHand();
    rot(mHand, (m2 + s2 / 60) * 6);
    rot(hHand, (h2 + m2 / 60) * 30);
  }
  function swRender() {
    var ms = swElapsed(), p = swParts(ms), turn = swTurn * 60000, ratio = (ms % turn) / turn;
    swMain.nodeValue = p.main; swCs.textContent = swOpt.cs ? "." + p.cs : "";
    if (look === "flip") {
      var sg = p.main.split(":");
      if (digits.firstChild !== cdFlipEl) { digits.textContent = ""; digits.appendChild(cdFlipEl); }
      cdFlipSet(sg, sg.length > 2 ? ["h", "min", "sec"] : ["min", "sec"], swOpt.cs ? "." + p.cs : "");
    } else if (digits.firstChild !== swWrap) { digits.textContent = ""; digits.appendChild(swWrap); }
    if (swOpt.sig > 0 && sw.state === "running") {
      var kk = Math.floor(ms / (swOpt.sig * 60000));
      if (kk > swLastSig) { swLastSig = kk; ensureAudio(); bell(); }
    }
    digits.classList.toggle("long", p.main.length > 5);
    stage.setAttribute("data-state", sw.state);
    ringFg.style.strokeDashoffset = String(CIRC * (1 - ratio));
    ringFg.style.opacity = ms > 0 ? "1" : "0";
    if (look === "ticks") renderTicks(ratio);
    if (look === "clock") swClockHands(ms);
    if (interacted) document.title = p.main + " · Chronomètre";
    startBtn.textContent = sw.state === "running" ? "Pause" : sw.state === "paused" ? "Reprendre" : "Démarrer";
    startBtn.disabled = false;
    lapBtn.disabled = sw.state !== "running";
    resetBtn.disabled = ms === 0 && sw.state === "idle";
    swLogUi();
    pipSync();
    focusSync();    liveSync();
  }
  function renderLaps() {
    lapsEl.textContent = "";
    lapsEl.hidden = !sw.laps.length;
    var best = Infinity, worst = -1;
    if (sw.laps.length >= 3) sw.laps.forEach(function (l) { if (l.lap < best) best = l.lap; if (l.lap > worst) worst = l.lap; });
    sw.laps.forEach(function (l) {
      var li = document.createElement("li");
      if (l.lap === best) li.className = "best"; else if (l.lap === worst) li.className = "worst";
      [["n", "Tour " + l.n], ["lt", swText(l.lap)], ["tt", swText(l.total)]].forEach(function (c) {
        var sp = document.createElement("span"); sp.className = c[0]; sp.textContent = c[1]; li.appendChild(sp);
      });
      lapsEl.appendChild(li);
    });
  }
  function swToggle() {
    if (live.viewer) return;
    swLastSig = swOpt.sig > 0 ? Math.floor(swElapsed() / (swOpt.sig * 60000)) : 0;
    if (sw.state === "running") {
      sw.acc += Date.now() - sw.t0; sw.state = "paused";
      clearInterval(sw.timer); releaseWake();
    } else {
      sw.t0 = Date.now(); sw.state = "running";
      clearInterval(sw.timer); sw.timer = setInterval(swRender, 40);
      requestWake();
    }
    swRender();
  }
  function swLap() {
    if (live.viewer) return;
    if (sw.state !== "running") return;
    var t = swElapsed(), prev = sw.laps.length ? sw.laps[0].total : 0;
    sw.laps.unshift({ n: sw.laps.length + 1, lap: t - prev, total: t });
    renderLaps();
  }
  function swReset() {
    clearInterval(sw.timer); releaseWake();
    sw.state = "idle"; sw.acc = 0; sw.laps = []; swLastSig = 0;
    renderLaps(); lastLit = -1; swRender();
  }
  function swSet(on) {
    if (on === sw.on) return;
    if (on && hr.on) hrSet(false);
    if (on) {
      sw.prevAdv = adv.on; adv.on = false;
      clearInterval(tick); releaseWake(); state = "idle";
      sw.on = true;
      document.body.classList.remove("adv"); document.body.classList.add("sw");
      stepLabelEl.hidden = true;
      digits.textContent = ""; digits.appendChild(swWrap);
      swReset();
    } else {
      sw.on = false;
      clearInterval(sw.timer); releaseWake();
      sw.state = "idle"; sw.acc = 0; sw.laps = []; renderLaps();
      adv.on = sw.prevAdv;
      document.body.classList.remove("sw");
      lastLit = -1;
      reset();
    }
    modeUi();
  }
  lapBtn.addEventListener("click", swLap);

  /* ===== Mode horloge : l'heure qu'il est, avec les mêmes styles que le minuteur ===== */
  var hr = { on: false, sec: true, date: true, timer: null, prevAdv: false, prevLook: "ring", grid: null, flip: null, wordsKey: "", dateKey: "", lastRatio: 0 };
  (function () { try { var o = JSON.parse(localStorage.getItem("minuteur-horloge") || "{}"); if (o.sec === false) hr.sec = false; if (o.date === false) hr.date = false; } catch (e) {} })();
  var hrMain = document.createTextNode(""), hrSecEl = document.createElement("span");
  hrSecEl.className = "cs";
  var hrWrap = document.createElement("span"); hrWrap.className = "swwrap"; hrWrap.appendChild(hrMain); hrWrap.appendChild(hrSecEl);
  var hrWords = document.createElement("div"); hrWords.className = "hrwords";
  var HR_UN = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
  var HR_DIZ = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante" };
  function frNum(n) { if (n < 20) return HR_UN[n]; var d = Math.floor(n / 10), u = n % 10; return HR_DIZ[d] + (u === 0 ? "" : u === 1 ? " et un" : "-" + HR_UN[u]); }
  function frCap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  /* Style « Mots » : une grille de lettres fixe ; les mêmes mots s'allument et s'éteignent en fondu. */
  var HR_ROWS = ["LILENBESTCTD", "MUBSGBCOOCHC", "QUATRETONEUF", "UNECINQDIXBU", "TROISMIDISIX", "SEPTDEUXHUIT", "ONZEMINUITDH", "UBUUNBHBTEJO", "HEURESEMOINS", "TDUJTFDUUETG", "VINGTDIXCINQ", "LEDEMIEQUART"];   // aucune paire de mots allumés en même temps ne se touche (vérifié pour les 288 heures)
  var HR_W = {   // [ligne, colonne, longueur]
    il: [0, 1, 2],
    est: [0, 6, 3],
    midi: [4, 5, 4],
    minuit: [6, 4, 6],
    une: [3, 0, 3],
    deux: [5, 4, 4],
    trois: [4, 0, 5],
    quatre: [2, 0, 6],
    cinq: [3, 3, 4],
    six: [4, 9, 3],
    sept: [5, 0, 4],
    huit: [5, 8, 4],
    neuf: [2, 8, 4],
    dix: [3, 7, 3],
    onze: [6, 0, 4],
    heure: [8, 0, 5],
    s: [8, 5, 1],
    et: [9, 9, 2],
    moins: [8, 7, 5],
    le: [11, 0, 2],
    dixm: [10, 5, 3],
    quart: [11, 7, 5],
    demi: [11, 2, 4],
    e: [11, 6, 1],
    vingt: [10, 0, 5],
    cinqm: [10, 8, 4]
  };
  var HR_HOURS = ["minuit", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze"];
  function hrGrid(h, m) {   // renvoie 144 booléens (12 lignes × 12 colonnes) et le nombre de points (0 à 4)
    var on = [], i; for (i = 0; i < 144; i++) on.push(false);
    function lit(k) { var w = HR_W[k]; for (var c = 0; c < w[2]; c++) on[w[0] * 12 + w[1] + c] = true; }
    var m5 = m - m % 5, H = (h + (m5 >= 35 ? 1 : 0)) % 24, hw;
    lit("il"); lit("est");
    if (H === 12) { hw = "midi"; } else if (H === 0) { hw = "minuit"; } else { hw = HR_HOURS[H % 12]; }
    lit(hw);
    if (H !== 0 && H !== 12) { lit("heure"); if (H % 12 !== 1) lit("s"); }
    if (m5 >= 35) lit("moins");
    var k = m5 >= 35 ? 60 - m5 : m5;   // minutes avant ou après l'heure, par pas de 5
    if (m5 === 30 || k === 15) { if (m5 < 35) lit("et"); }
    if (m5 === 30) { lit("demi"); if (H !== 0 && H !== 12) lit("e"); }
    else if (k === 15) { if (m5 >= 35) lit("le"); lit("quart"); }
    else if (k === 10) lit("dixm");
    else if (k === 20 || k === 25) { lit("vingt"); if (k === 25) lit("cinqm"); }
    else if (k === 5) lit("cinqm");
    return { on: on, dots: m % 5 };
  }
  (function () {   // construction unique de la grille
    var g = document.createElement("div"); g.className = "hrg"; g.setAttribute("aria-hidden", "true");
    HR_ROWS.forEach(function (row) { for (var c = 0; c < row.length; c++) { var e = document.createElement("span"); e.textContent = row.charAt(c); g.appendChild(e); } });
    hrWords.appendChild(g);
    var dots = document.createElement("div"); dots.className = "hrdots";
    for (var i = 0; i < 4; i++) dots.appendChild(document.createElement("i"));
    hrWords.appendChild(dots);
    var sr = document.createElement("span"); sr.className = "sr-only"; sr.id = "hrSr"; hrWords.appendChild(sr);
  })();
  function hrSay(h, m) {   // la même heure, écrite pour les lecteurs d'écran
    var t = (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m; return t;
  }
  /* Style « Flip » : des cartes à volets, comme une horloge à palettes. Chaque carte se retourne quand son nombre change. */
  var hrFlip = document.createElement("div"); hrFlip.className = "hrflip"; hrFlip.setAttribute("aria-hidden", "true");
  function flipCard(cls) {
    var el = document.createElement("div"); el.className = "fc " + cls;
    function half(c) { var h = document.createElement("div"); h.className = "fh " + c; var b = document.createElement("b"); h.appendChild(b); el.appendChild(h); return b; }
    var t = half("t"), bt = half("bt"), ft = half("ft"), fb = half("fb"), cur = null, timer = 0;
    function all(v) { t.textContent = bt.textContent = ft.textContent = fb.textContent = v; }
    function done() { clearTimeout(timer); timer = 0; el.classList.remove("go"); bt.textContent = cur; ft.textContent = cur; }
    return {
      el: el,
      set: function (v) {
        if (v === cur) return;
        if (cur === null) { cur = v; all(v); return; }
        if (timer) done();
        ft.textContent = cur; fb.textContent = v; t.textContent = v; cur = v;
        void el.offsetWidth; el.classList.add("go");
        timer = setTimeout(done, 650);
      }
    };
  }
  var hrFl = { h: flipCard("fh2"), m: flipCard("fm2"), s: flipCard("fs2") };
  hrFlip.appendChild(hrFl.h.el); hrFlip.appendChild(hrFl.m.el); hrFlip.appendChild(hrFl.s.el);
  function hrRender() {
    if (cd.on) { cdRender(); return; }
    var d = new Date(), h = d.getHours(), m = d.getMinutes(), sec = d.getSeconds();
    if (look === "words") {
      var key = h + ":" + m;
      if (key !== hr.wordsKey) {
        hr.wordsKey = key; hr.grid = hrGrid(h, m);
        var cells = hrWords.querySelector(".hrg").children, ds = hrWords.querySelector(".hrdots").children, q;
        for (q = 0; q < cells.length; q++) cells[q].classList.toggle("on", hr.grid.on[q]);
        for (q = 0; q < ds.length; q++) ds[q].classList.toggle("on", q < hr.grid.dots);
        hrWords.querySelector("#hrSr").textContent = hrSay(h, m);
      }
      if (digits.firstChild !== hrWords) { digits.textContent = ""; digits.appendChild(hrWords); }
      digits.classList.remove("long");
    } else if (look === "flip") {
      if (digits.firstChild !== hrFlip) { digits.textContent = ""; digits.appendChild(hrFlip); }
      hrFl.h.set(pad(h)); hrFl.m.set(pad(m)); hrFl.s.set(pad(sec));
      hrFl.s.el.style.display = hr.sec ? "" : "none";
      hr.flip = { h: pad(h), m: pad(m), s: hr.sec ? pad(sec) : null };
      digits.classList.remove("long");
    } else {
      if (digits.firstChild !== hrWrap) { digits.textContent = ""; digits.appendChild(hrWrap); }
      hrMain.nodeValue = pad(h) + ":" + pad(m);
      var ss = hr.sec ? ":" + pad(sec) : "";
      if (hrSecEl.textContent !== ss) hrSecEl.textContent = ss;
      digits.classList.toggle("long", hr.sec && (look === "ring" || look === "ticks"));
    }
    var ratio = (sec + 1) / 60;
    if (ratio < hr.lastRatio) { ringFg.style.transition = "none"; ringFg.style.strokeDashoffset = String(CIRC); void ringFg.getBoundingClientRect(); ringFg.style.transition = ""; }
    hr.lastRatio = ratio;
    ringFg.style.strokeDashoffset = String(CIRC * (1 - ratio)); ringFg.style.opacity = "1";
    if (look === "ticks") renderTicks(ratio);
    if (look === "clock") renderClock();
    stage.setAttribute("data-state", "running");
    var dk = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate() + (hr.date ? "d" : "");
    if (dk !== hr.dateKey) { hr.dateKey = dk; endTimeEl.textContent = hr.date ? frCap(d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })) : ""; }
    if (interacted) document.title = pad(h) + ":" + pad(m) + " · Horloge";   // titre de la page conservé tant qu'on n'a pas touché la page
    pipSync();
  }
  function hrSet(on) {
    if (on === hr.on) return;
    if (on) {
      if (sw.on) swSet(false);
      hr.prevAdv = adv.on; hr.prevLook = look; adv.on = false;
      clearInterval(tick); releaseWake(); state = "idle";
      hr.title = document.title; hr.on = true; hr.wordsKey = ""; hr.dateKey = ""; hr.lastRatio = 0;
      document.body.classList.remove("adv"); document.body.classList.add("hr");
      if (cd.on) document.body.classList.add("cd");
      stepLabelEl.hidden = true;
      var sl = load(cd.on ? "minuteur-style-compte" : "minuteur-style-horloge");
      setLook((cd.on ? ["ring", "ticks", "digits", "flip", "enlum"] : ["ring", "ticks", "clock", "digits", "words", "flip", "enlum"]).indexOf(sl) >= 0 ? sl : (cd.on ? "ring" : "digits"), false);
      clearInterval(hr.timer); hr.timer = setInterval(hrRender, 200);
      requestWake(); hrRender();
    } else {
      hr.on = false; cd.on = false; clearInterval(hr.timer);
      releaseWake(); document.body.classList.remove("hr", "cd");
      adv.on = hr.prevAdv;
      digits.textContent = ""; ringFg.style.transition = ""; endTimeEl.textContent = ""; lastLit = -1;
      if (hr.title) document.title = hr.title;
      setLook(adv.on && hr.prevLook === "clock" ? "ring" : hr.prevLook === "words" || hr.prevLook === "flip" ? "ring" : hr.prevLook, false);
      reset();
    }
    modeUi(); hrLabels();
  }
  function hrLabels() {   // en mode horloge, le style « Horloge » s'appelle « Aiguilles »
    var b = stylesEl.querySelector('.style-opt[data-id="clock"] span'); if (b) b.textContent = hr.on ? "Aiguilles" : "Horloge";
  }
  (function () {   // réglages propres à l'horloge : dans le menu, rubrique « Réglages »
    var panel = $("hrOpts"); if (!panel) return;
    panel.innerHTML = '<div class="bg-head"><span>Horloge</span><button class="chip" type="button" data-close>Terminé</button></div><div class="cd-body"></div>';
    var host = panel.querySelector(".cd-body");
    [["hrSec", "Secondes", "sec"], ["hrDate", "Date", "date"]].forEach(function (c) {
      var lab = document.createElement("label"); lab.className = "opt-line opt-" + c[2];
      var inp = document.createElement("input"); inp.type = "checkbox"; inp.id = c[0]; inp.checked = hr[c[2]];
      var sp = document.createElement("span"); sp.textContent = c[1];
      inp.addEventListener("change", function () {
        hr[c[2]] = inp.checked; hr.dateKey = "";
        try { localStorage.setItem("minuteur-horloge", JSON.stringify({ sec: hr.sec, date: hr.date })); } catch (e) {}
        if (hr.on) hrRender();
      });
      lab.appendChild(inp); lab.appendChild(sp); host.appendChild(lab);
    });
  })();

  /* ===== Compte à rebours jusqu'à une date : même écran que l'horloge, avec les jours restants ===== */
  var cd = { on: false, up: document.body.getAttribute("data-dir") === "up", ev: "", date: "", name: "", showDate: true, pipText: "", key: "" };   // up : « Temps écoulé », le compte à rebours dans l'autre sens
  var CDKEY = cd.up ? "minuteur-ecoule" : "minuteur-cd";
  function dAt(y, m, d) { return new Date(y, m, d, 0, 0, 0); }
  function nthDow(y, m, dow, n) { var d = new Date(y, m, 1); d.setDate(1 + (dow - d.getDay() + 7) % 7 + (n - 1) * 7); return d; }
  function easterOf(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return dAt(y, mo - 1, da);
  }
  function fixedAt(m, d) { return function (y) { return dAt(y, m, d); }; }
  function listAt(o) { return function (y) { return o[y] ? dAt(y, o[y][0], o[y][1]) : null; }; }   // dates officielles, à compléter chaque année
  var CD_EVENTS = [
    { id: "noel", name: "Noël", at: fixedAt(11, 25) },
    { id: "nouvel-an", name: "Nouvel An", at: fixedAt(0, 1) },
    { id: "saint-valentin", name: "Saint-Valentin", at: fixedAt(1, 14) },
    { id: "paques", name: "Pâques", at: easterOf },
    { id: "fete-des-meres", name: "Fête des mères", at: function (y) {
      var d = new Date(y, 5, 0); d.setDate(d.getDate() - d.getDay());   // dernier dimanche de mai
      var p = easterOf(y); p.setDate(p.getDate() + 49);                 // Pentecôte : la fête passe alors au premier dimanche de juin
      if (d.getTime() === p.getTime()) d = nthDow(y, 5, 0, 1);
      return d; } },
    { id: "fete-des-peres", name: "Fête des pères", at: function (y) { return nthDow(y, 5, 0, 3); } },
    { id: "fete-de-la-musique", name: "Fête de la musique", at: fixedAt(5, 21) },
    { id: "14-juillet", name: "Fête nationale", at: fixedAt(6, 14) },
    { id: "halloween", name: "Halloween", at: fixedAt(9, 31) },
    { id: "black-friday", name: "Black Friday", at: function (y) { var d = nthDow(y, 10, 4, 4); d.setDate(d.getDate() + 1); return d; } },
    { id: "vacances-noel", name: "Vacances de Noël", at: listAt({ 2026: [11, 19], 2027: [11, 18] }) },
    { id: "vacances-ete", name: "Vacances d'été", at: listAt({ 2027: [6, 3], 2028: [6, 4] }) },
    { id: "vacances-toussaint", name: "Vacances de la Toussaint", at: listAt({ 2026: [9, 17], 2027: [9, 23] }) },
    { id: "rentree", name: "Rentrée scolaire", at: listAt({ 2027: [8, 2] }) }
  ];
  function cdFind(id) { for (var i = 0; i < CD_EVENTS.length; i++) if (CD_EVENTS[i].id === id) return CD_EVENTS[i]; return null; }
  function cdNext(ev) {
    var Y = new Date().getFullYear(), now = Date.now();
    for (var y = Y; y <= Y + 3; y++) { var d = ev.at(y); if (d && d.getTime() > now) return d; }
    return null;
  }
  function cdSoonest() {
    var best = null, bt = Infinity;
    CD_EVENTS.forEach(function (e) { var d = cdNext(e); if (d && d.getTime() < bt) { bt = d.getTime(); best = e.id; } });
    return best || "noel";
  }
  function cdCustom() {
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(cd.date || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), 0) : null;
  }
  function cdTarget() { if (cd.ev === "date") return cdCustom(); var e = cdFind(cd.ev); return e ? cdNext(e) : null; }
  var cdFromHash = false;
  function cdSave() { try { localStorage.setItem(CDKEY, JSON.stringify({ ev: cd.ev, date: cd.date, name: cd.name, sd: cd.showDate ? 1 : 0 })); } catch (e) {} }
  (function () {   // réglage mémorisé, puis événement imposé par la page (ex. « Compte à rebours Noël »)
    var o = {}; try { o = JSON.parse(localStorage.getItem(CDKEY) || "{}") || {}; } catch (e) {}
    cd.ev = o.ev === "date" || cdFind(o.ev) ? o.ev : cdSoonest();
    if (cd.up) cd.ev = "date";
    cd.date = typeof o.date === "string" ? o.date : ""; cd.name = typeof o.name === "string" ? o.name.slice(0, 40) : ""; cd.showDate = o.sd !== 0;
    var pe = document.body.getAttribute("data-event");
    if (pe && (pe === "date" || cdFind(pe))) cd.ev = pe;
    var hm = /^#cd=(\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?)(?:&n=([^&]*))?$/.exec(location.hash);   // lien partagé : #cd=date&n=titre
    if (cd.up && !cd.date) { var d30 = new Date(Date.now() - 864e5 * 30); cd.date = d30.getFullYear() + "-" + pad(d30.getMonth() + 1) + "-" + pad(d30.getDate()); }
    if (hm) {
      cd.ev = "date"; cd.date = hm[1]; cd.showDate = true; cdFromHash = true;
      try { cd.name = decodeURIComponent(hm[2] || "").slice(0, 40); } catch (e) { cd.name = ""; }
      cdSave(); try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    }
  })();
  var cdWrap = document.createElement("div"); cdWrap.className = "cdwrap";
  var cdBig = document.createElement("div"), cdLab = document.createElement("div"), cdSub = document.createElement("div");
  cdBig.className = "cdd"; cdLab.className = "cdl"; cdSub.className = "cdt";
  cdWrap.appendChild(cdBig); cdWrap.appendChild(cdLab); cdWrap.appendChild(cdSub);
  function cdSetText(e, t) { if (e.textContent !== t) e.textContent = t; }
  /* Style Flip du compte à rebours : trois cartes. Loin de la date : jours, heures, minutes. Dans la dernière journée : heures, minutes, secondes. */
  var cdFlipEl = document.createElement("div"); cdFlipEl.className = "hrflip cdflip"; cdFlipEl.setAttribute("aria-hidden", "true");
  var cdFl = [0, 1, 2, 3, 4].map(function () {
    var col = document.createElement("div"), lab = document.createElement("span"), c = flipCard("fh2");
    col.className = "cdf"; lab.className = "cdfl"; col.appendChild(c.el); col.appendChild(lab); cdFlipEl.appendChild(col);
    return { card: c, lab: lab, col: col };
  });
  var cdTail = document.createElement("span"); cdTail.className = "cdtail"; cdFlipEl.appendChild(cdTail);
  function cdFlipSet(vals, labs, tail) {
    cdTail.textContent = tail || ""; cdTail.hidden = !tail;
    cdFlipEl.setAttribute("data-n", String(vals.length));
    cdFl.forEach(function (f, i) { f.col.hidden = i >= vals.length; });
    vals.forEach(function (v, i) {
      var f = cdFl[i], str = String(v);
      f.col.classList.toggle("d3", str.length >= 3);
      f.card.set(str.length < 2 ? "0" + str : str);
      if (f.lab.textContent !== labs[i]) f.lab.textContent = labs[i];
      f.lab.classList.toggle("unit", labs[i].length <= 3);   // h, min, s en minuscules
      f.col.classList.toggle("sec", i === vals.length - 1 && vals.length > 2);   // les secondes : carte plus petite
    });
  }
  /* « Choisir une date » : le texte sous le compte à rebours ouvre directement le calendrier, sans passer par le menu */
  var cdPick = document.createElement("input"); cdPick.type = "date"; cdPick.className = "cd-pick"; cdPick.setAttribute("aria-label", "Choisir la date du compte à rebours");
  cdPick.addEventListener("change", function () {
    var di = $("cdDate"); if (!di || !cdPick.value) return;
    di.value = cdPick.value; di.dispatchEvent(new Event("input", { bubbles: true })); cd.key = "";
  });
  cdPick.addEventListener("click", function (e) { e.stopPropagation(); try { if (cdPick.showPicker) cdPick.showPicker(); } catch (x) {} });
  var cdEditing = false;
  function cdEditTitle(span) {   // clic sur le titre : on le modifie sur place
    if (cdEditing) return; cdEditing = true;
    var inp = document.createElement("input"); inp.type = "text"; inp.className = "cd-tin"; inp.maxLength = 40; inp.value = cd.name; inp.placeholder = "Titre"; inp.setAttribute("aria-label", "Titre du compte à rebours");
    inp.style.width = Math.max(8, cd.name.length + 2) + "ch";
    span.replaceWith(inp); inp.focus(); inp.select();
    var done = false;
    function end(save) {
      if (done) return; done = true; cdEditing = false;
      if (save) { var v = inp.value.trim().slice(0, 40); var ni = $("cdName"); cd.name = v; if (ni) ni.value = v; cdSave(); }
      cd.key = ""; if (cd.on) cdRender();
    }
    inp.addEventListener("input", function () { inp.style.width = Math.max(8, inp.value.length + 2) + "ch"; });
    inp.addEventListener("keydown", function (e) { e.stopPropagation(); if (e.key === "Enter") end(true); else if (e.key === "Escape") end(false); });
    inp.addEventListener("blur", function () { end(true); });
  }
  document.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("#endTimeEl .cd-t"); if (t && cd.on) { e.stopPropagation(); cdEditTitle(t); } });
  document.addEventListener("keydown", function (e) { if (e.target.closest && e.target.closest("#endTimeEl") && (e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("cd-t")) { e.preventDefault(); cdEditTitle(e.target); } });
  function elDiff(a, b) {   // temps écoulé de a à b, au calendrier : ans, mois, jours, heures, minutes, secondes
    var y = b.getFullYear() - a.getFullYear(), mo = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    var h = b.getHours() - a.getHours(), mi = b.getMinutes() - a.getMinutes(), sc = b.getSeconds() - a.getSeconds();
    if (sc < 0) { sc += 60; mi--; } if (mi < 0) { mi += 60; h--; } if (h < 0) { h += 24; d--; }
    if (d < 0) { d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); mo--; }
    if (mo < 0) { mo += 12; y--; }
    return { y: y, mo: mo, d: d, h: h, mi: mi, s: sc };
  }
  function elAddMonths(t, n) { var d = new Date(t.getTime()), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d; }
  function cdRender() {
    var now = new Date(), t = cdTarget(), ev = cd.ev === "date" ? null : cdFind(cd.ev);
    var big = "", lab = "", sub = "", ratio = 0, state = "running", flipVals = null, flipLabs = null, flipTail = "";
    var d0 = ev ? ev.at(now.getFullYear()) : null;
    if (cd.up) {
      if (!t) { big = "—"; }
      else if (t > now) { big = "À venir"; lab = "choisissez une date passée"; state = "done"; }
      else {
        var df = elDiff(t, now), clk = pad(df.h) + " h " + pad(df.mi) + " min " + pad(df.s) + " s";
        var dj = df.d + (df.d > 1 ? " jours" : " jour"), nM = df.y * 12 + df.mo;
        if (df.y >= 1) { big = String(df.y); lab = (df.y > 1 ? "ans" : "an") + (df.mo ? " · " + df.mo + " mois" : "") + (df.d ? " · " + dj : ""); sub = clk; flipVals = [df.y, df.mo, df.d, df.h, df.mi]; flipLabs = [df.y > 1 ? "ans" : "an", "mois", df.d > 1 ? "jours" : "jour", "h", "min"]; }
        else if (df.mo >= 1) { big = String(df.mo); lab = "mois" + (df.d ? " · " + dj : ""); sub = clk; flipVals = [df.mo, df.d, df.h, df.mi, df.s]; flipLabs = ["mois", df.d > 1 ? "jours" : "jour", "h", "min", "s"]; }
        else if (df.d >= 1) { big = String(df.d); lab = df.d > 1 ? "jours" : "jour"; sub = clk; flipVals = [df.d, df.h, df.mi, df.s]; flipLabs = [df.d > 1 ? "jours" : "jour", "h", "min", "s"]; }
        else if (df.h >= 1) { big = pad(df.h) + " h"; sub = pad(df.mi) + " min " + pad(df.s) + " s"; flipVals = [df.h, df.mi, df.s]; flipLabs = ["h", "min", "s"]; }
        else { big = pad(df.mi) + " min"; sub = pad(df.s) + " s"; flipVals = [df.mi, df.s]; flipLabs = ["min", "s"]; }
        var a0 = elAddMonths(t, nM), a1 = elAddMonths(t, nM + 1);
        ratio = Math.max(0, Math.min(1, (now - a0) / (a1 - a0)));   // l'anneau se remplit jusqu'au prochain « anniversaire mensuel »
      }
    }
    else if (d0 && now >= d0 && now - d0 < 864e5) { big = "Jour J"; state = "done"; }
    else if (!t) { big = "—"; }
    else {
      var rem = t.getTime() - now.getTime();
      if (rem <= 0) { big = cd.ev === "date" && -rem < 864e5 ? "Jour J" : "Terminé"; state = "done"; }
      else {
        var days = Math.floor(rem / 864e5), r = rem % 864e5, hh = Math.floor(r / 36e5), mm = Math.floor(r % 36e5 / 6e4), ss = Math.floor(r % 6e4 / 1000);
        var clock = pad(hh) + " h " + pad(mm) + " min " + pad(ss) + " s";
        if (days >= 14) {   // loin de la date : semaines + jours restants (chaque durée écrite une seule fois)
          var wk = Math.floor(days / 7), rd = days % 7;
          big = String(wk); lab = (wk > 1 ? "semaines" : "semaine") + (rd ? " · " + rd + (rd > 1 ? " jours" : " jour") : ""); sub = clock;
          flipVals = [wk, rd, hh, mm, ss]; flipLabs = [wk > 1 ? "semaines" : "semaine", rd > 1 ? "jours" : "jour", "h", "min", "s"];
        } else if (days >= 1) { big = String(days); lab = days > 1 ? "jours" : "jour"; sub = clock; }
        else if (hh >= 1) { big = pad(hh) + " h"; sub = pad(mm) + " min " + pad(ss) + " s"; }
        else { big = pad(mm) + " min"; sub = pad(ss) + " s"; }   // dernière heure : minutes et secondes
        if (days < 14) { flipVals = days >= 1 ? [days, hh, mm, ss] : [hh, mm, ss]; flipLabs = days >= 1 ? [days > 1 ? "jours" : "jour", "h", "min", "s"] : ["h", "min", "s"]; }
        ratio = Math.min(1, rem / (30 * 864e5));   // l'anneau se vide pendant les 30 derniers jours
      }
    }
    if (look === "flip" && flipVals) {
      if (digits.firstChild !== cdFlipEl) { digits.textContent = ""; digits.appendChild(cdFlipEl); }
      cdFlipSet(flipVals, flipLabs, flipTail); digits.classList.remove("long");
    } else {
      if (digits.firstChild !== cdWrap) { digits.textContent = ""; digits.appendChild(cdWrap); }
      cdSetText(cdBig, big); cdSetText(cdLab, lab); cdSetText(cdSub, sub);
      cdLab.hidden = !lab; cdSub.hidden = !sub;
      digits.classList.toggle("long", big.length > 5);
    }
    cd.pipText = big + (lab ? " " + lab : "") + (sub ? " " + sub : "");
    ringFg.style.strokeDashoffset = String(CIRC * (1 - ratio)); ringFg.style.opacity = ratio > 0.002 ? "1" : "0";
    if (look === "ticks") renderTicks(ratio);
    stage.setAttribute("data-state", state);
    var nm = cd.up ? (cd.name || "Temps écoulé") : ev ? ev.name : (cd.name || "Date choisie"), custom = cd.ev === "date", showD = !custom || cd.showDate || !cd.name;
    var key = nm + "|" + (t ? t.getTime() : 0) + "|" + showD + "|" + (cd.date || "");
    if (key !== cd.key && !cdEditing) {
      cd.key = key;
      var dtx = "";
      if (t) {
        dtx = cd.up ? "Depuis le " + t.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : frCap(t.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
        if (custom && (t.getHours() || t.getMinutes())) dtx += " à " + pad(t.getHours()) + ":" + pad(t.getMinutes());
      }
      endTimeEl.textContent = ""; endTimeEl.classList.toggle("pickable", custom);
      if (!custom) {
        endTimeEl.textContent = t ? nm + " · " + dtx : "Dates officielles pas encore publiées"; endTimeEl.removeAttribute("title");
      } else {
        endTimeEl.removeAttribute("title");
        var tt = document.createElement("span"); tt.className = "cd-t edit"; tt.setAttribute("role", "button"); tt.tabIndex = 0;
        tt.setAttribute("title", cd.name ? "Changer le titre" : "Ajouter un titre");
        if (cd.name) tt.textContent = cd.name; else { tt.setAttribute("data-hint", "Ajouter un titre"); tt.classList.add("hint"); }
        if (cd.name || showD) endTimeEl.appendChild(tt);
        if (cd.name && showD) endTimeEl.appendChild(document.createTextNode(" · "));
        if (showD) {
          var dd = document.createElement("span"); dd.className = "cd-d edit"; dd.setAttribute("title", "Changer la date");
          dd.appendChild(document.createTextNode(t ? dtx : "Choisir une date")); dd.appendChild(cdPick); cdPick.value = (cd.date || "").slice(0, 10);
          endTimeEl.appendChild(dd);
        }
        if (!cd.name && !showD) endTimeEl.appendChild(tt);
      }
    }
    if (interacted) document.title = (cd.up ? big + (lab ? " " + lab.split(" · ")[0] : "") : (days1(t, now) || big)) + " · " + nm;
    pipSync();
  }
  function days1(t, now) { if (!t) return ""; var d = Math.floor((t - now) / 864e5); return d >= 1 ? "J-" + d : ""; }
  (function () {   // réglages du compte à rebours : dans le menu, rubrique « Réglages »
    var panel = $("cdOpts"); if (!panel) return;
    panel.innerHTML = '<div class="bg-head"><span>' + (cd.up ? "Temps écoulé" : "Compte à rebours") + '</span><button class="chip" type="button" data-close>Terminé</button></div><div class="cd-body"></div>';
    var host = panel.querySelector(".cd-body");
    function field(label, node) { var l = document.createElement("label"); l.className = "cd-field"; var s = document.createElement("span"); s.textContent = label; l.appendChild(s); l.appendChild(node); host.appendChild(l); return l; }
    var sel = document.createElement("select"); sel.id = "cdEvent";
    CD_EVENTS.concat([{ id: "date", name: "Une date de mon choix" }]).forEach(function (e) { var o = document.createElement("option"); o.value = e.id; o.textContent = e.name; sel.appendChild(o); });
    if (!cd.up) field("Jusqu'à", sel);
    var di = document.createElement("input"); di.type = "date"; di.id = "cdDate";
    var ti = document.createElement("input"); ti.type = "time"; ti.id = "cdTime";
    var ni = document.createElement("input"); ni.type = "text"; ni.id = "cdName"; ni.maxLength = 40; ni.placeholder = cd.up ? "Ex. : mon arrêt du tabac, ma fille…" : "Nom (facultatif)"; ni.autocomplete = "off";
    var f1 = field(cd.up ? "Depuis le" : "Date", di), f2 = field("Heure (facultatif)", ti), f3 = field("Nom", ni);
    var sdc = document.createElement("input"); sdc.type = "checkbox"; sdc.id = "cdShowDate";
    var f4 = field(cd.up ? "Afficher la date sous le compteur" : "Afficher la date sous le compte à rebours", sdc); f4.classList.add("cd-check");
    sdc.addEventListener("change", function () { cd.showDate = sdc.checked; cd.key = ""; cdSave(); if (cd.on) cdRender(); });
    function show() {
      sel.value = cd.ev;
      var c = cd.up || cd.ev === "date"; f1.hidden = f2.hidden = f3.hidden = f4.hidden = !c; sdc.checked = cd.showDate;
      var m = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?$/.exec(cd.date || "");
      di.value = m ? m[1] : ""; ti.value = m && m[2] ? m[2] : ""; ni.value = cd.name;
    }
    function upd() {
      cd.date = di.value ? di.value + (ti.value ? "T" + ti.value : "") : ""; cd.name = ni.value.trim().slice(0, 40); cd.key = "";
      cdSave(); if (cd.on) cdRender();
    }
    sel.addEventListener("change", function () {
      cd.ev = sel.value; cd.key = "";
      if (cd.ev === "date" && !cd.date) { var t = new Date(Date.now() + 864e5 * 30); cd.date = t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); }
      show(); cdSave(); if (cd.on) cdRender();
    });
    [di, ti, ni].forEach(function (i) { i.addEventListener("input", upd); });
    show();
  })();

  /* ===== Navigation entre les trois affichages : Minuteur, Chronomètre, Horloge =====
     Un seul bouton par affichage, dans le menu. L'horloge a sa propre page (/horloge/), le minuteur et le chronomètre
     partagent la page d'accueil. */
  var advApi = {};
  var burgerLabel = $("burger") && $("burger").lastElementChild;
  function modeUi() {
    var m = (typeof sw !== "undefined" && sw.on) ? "sw" : (typeof cd !== "undefined" && cd.on) ? (cd.up ? "el" : "cd") : (typeof hr !== "undefined" && hr.on) ? "hr" : "timer";
    [["tmBtn", "timer"], ["swBtn", "sw"], ["hrBtn", "hr"], ["cdBtn", "cd"], ["elBtn", "el"]].forEach(function (p) { var e = $(p[0]); if (e) e.setAttribute("aria-pressed", String(m === p[1])); });
    var toolName = m === "sw" ? "Chronomètre" : m === "hr" ? "Horloge" : m === "cd" ? "Compte à rebours" : m === "el" ? "Temps écoulé" : "Minuteur";
    if (burgerLabel && burgerLabel.textContent !== toolName) burgerLabel.textContent = toolName;   // le bouton en haut à gauche porte le nom de l'outil
    try { localStorage.setItem("minuteur-dernier", JSON.stringify({ n: toolName, u: m === "sw" ? "/chronometre/" : m === "hr" ? "/horloge/" : m === "cd" ? location.pathname : location.pathname })); } catch (e) {}
    var ss = $("setSum"); if (ss) ss.textContent = m === "sw" ? "Réglages" : "Réglages et étapes";
    if (advApi.mode) advApi.mode();
    var h = $("setHead"); if (h) h.textContent = "Réglages " + (m === "sw" ? "du chronomètre" : m === "hr" ? "de l'horloge" : m === "cd" ? "du compte à rebours" : m === "el" ? "du temps écoulé" : "du minuteur");
  }
  (function () {
    var onClockPage = document.body.getAttribute("data-start") === "horloge";
    var onChronoPage = document.body.getAttribute("data-start") === "chrono";
    var onCdPage = document.body.getAttribute("data-start") === "cdate";
    // Racine du site, déduite de l'adresse du script (« assets/app.js » est toujours à la racine) : ne dépend d'aucun autre lien.
    function root() {
      var sc = document.querySelector('script[src$="assets/app.js"]'), r = sc ? (sc.getAttribute("src") || "").replace(/assets\/app\.js.*$/, "") : "";
      return r || "./";
    }
    function clearHash() { try { if (location.hash) history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
    function go(url) {   // changement de page : le menu se rouvre tout seul sur la page d'arrivée
      try { sessionStorage.setItem("minuteur-menu", "1"); } catch (e) {}
      location.href = root() + url;
    }
    var t = $("tmBtn"), s = $("swBtn"), h = $("hrBtn"), c = $("cdBtn");
    if (c) c.addEventListener("click", function () { if (!(onCdPage && !cd.up)) go("compte-a-rebours/"); });
    var eb = $("elBtn"); if (eb) eb.addEventListener("click", function () { if (!(onCdPage && cd.up)) go("temps-ecoule/"); });
    if (t) t.addEventListener("click", function () {
      if (onClockPage || onChronoPage || onCdPage) { go(""); return; }
      if (hr.on) hrSet(false); if (sw.on) swSet(false); clearHash();
    });
    if (s) s.addEventListener("click", function () {
      if (onClockPage || onCdPage) { go("chronometre/"); return; }
      if (!sw.on) swSet(true);
    });
    if (h) h.addEventListener("click", function () {
      if (onCdPage) { go("horloge/"); return; }
      if (onClockPage || hr.on) return;
      go("horloge/");
    });
    var ho = $("handOpt");
    if (ho) ho.addEventListener("change", function () {
      handOn = ho.checked; try { localStorage.setItem("minuteur-aiguille", handOn ? "1" : "0"); } catch (e) {}
      applyHand(); pipSync();
    });
    applyHand(); swTurnUi();
  })();

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  /* Suivi : chaque minuteur mené jusqu'au bout est noté (date, durée, titre) dans le navigateur. */
  var KEY_LOG = "minuteur-suivi", loggedEl = null;
  function readLog() { try { var a = JSON.parse(load(KEY_LOG) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function fmtWork(sec) {
    var m = Math.round(sec / 60), h = Math.floor(m / 60);
    if (sec < 60) return Math.round(sec) + " s";
    return h ? h + " h" + (m % 60 ? " " + pad(m % 60) : "") : m + " min";
  }
  /* Une session menée jusqu'au bout vaut 1 (récompensée dans le suivi) ; une session arrêtée avant la fin compte quand même dans le temps travaillé (0). */
  /* Plusieurs onglets : chaque onglet garde SON avancement dans « minuteur-encours » (une entrée par onglet, avec un signe de vie).
     Une entrée n'est reprise dans le suivi que si son onglet est fermé ou muet depuis plus de 3 minutes : jamais deux fois, jamais un onglet encore actif. */
  var KEY_PROG = "minuteur-encours", progAt = 0, TAB = Math.random().toString(36).slice(2, 10);
  function progRead() { try { var o = JSON.parse(load(KEY_PROG) || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function progWrite(o) { if (Object.keys(o).length) store(KEY_PROG, JSON.stringify(o)); else try { localStorage.removeItem(KEY_PROG); } catch (e) {} }
  function progDrop() { var o = progRead(); if (o[TAB]) { delete o[TAB]; progWrite(o); } }
  var live = { topic: "", host: false, viewer: false, listener: null, key: "", hb: 0, bar: null, seen: {}, chip: null, cnt: 0 };   // minuteur partagé en direct
  function logSession(sec, name, done, at, min) {
    progDrop();
    if (live.viewer) return;
    if (!(sec >= (min || (done ? 10 : 30)))) return;   // les essais de quelques secondes ne comptent pas
    var a = readLog();
    a.push([at || Date.now(), Math.round(sec), String(name || "").trim().slice(0, 40), done === false ? 0 : 1]);
    if (a.length > 5000) a = a.slice(-5000);
    store(KEY_LOG, JSON.stringify(a));
    showLogged(a);
  }
  function curWork() {   // temps réellement passé sur le minuteur ou l'étape en cours
    if (hr.on || sw.on || (state !== "running" && state !== "paused")) return null;
    var nm = titleEl.value;
    if (adv.on) { if (phase === "prep") return null; var st = posStep(seqIdx); if (/^\s*(pause|repos|break|rest|r[ée]cup)/i.test(st.n || "")) return null; nm = st.n || nm; }
    var rem = state === "running" ? Math.max(0, endAt - Date.now()) : remaining;
    return { sec: Math.max(0, (total - rem) / 1000), name: nm };
  }
  function flushPartial() { var w = curWork(); if (w) logSession(w.sec, w.name, false); else progDrop(); }
  function progSave(force) {   // garde l'avancement : si l'onglet se ferme, le temps déjà travaillé n'est pas perdu
    if (live.viewer) return;
    var now = Date.now(); if (!force && now - progAt < 10000) return; progAt = now;
    var w = curWork(); if (!w) return;
    var o = progRead(); o[TAB] = { sec: Math.round(w.sec), name: String(w.name || "").trim().slice(0, 40), t: now };
    progWrite(o);
  }
  (function () {   // au chargement : les sessions d'onglets fermés (ou disparus) sont ajoutées au suivi
    var o = progRead(), now = Date.now(), keep = {}, k;
    for (k in o) {
      var e = o[k];
      if (k !== TAB && e && (e.closed || now - e.t > 180000)) { if (e.sec >= 30 && e.t) logSession(e.sec, e.name, false, e.t); }
      else keep[k] = e;
    }
    progWrite(keep);
  })();
  setInterval(function () {   // signe de vie (même en pause) tant que l'onglet a un avancement
    var o = progRead(); if (o[TAB]) { o[TAB].t = Date.now(); progWrite(o); }
  }, 20000);
  window.addEventListener("pagehide", function () { var o = progRead(); if (o[TAB]) { o[TAB].closed = true; progWrite(o); } });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { var o = progRead(); if (o[TAB]) { delete o[TAB].closed; o[TAB].t = Date.now(); progWrite(o); } } });
  function showLogged(a) {
    var link = $("suiviLink"); if (!link) return;
    if (!loggedEl) {
      loggedEl = document.createElement("p"); loggedEl.className = "logged"; loggedEl.setAttribute("role", "status");
      var er = document.querySelector(".endrow"); if (!er) return;
      er.parentNode.insertBefore(loggedEl, er.nextSibling);
    }
    var d0 = new Date(); d0.setHours(0, 0, 0, 0);
    var today = 0; a.forEach(function (r) { if (r[0] >= d0.getTime()) today += r[1]; });
    loggedEl.textContent = "";
    var l = document.createElement("a"); l.href = link.getAttribute("href");
    l.textContent = "Ajouté à Mon suivi · Aujourd'hui : " + fmtWork(today);
    loggedEl.appendChild(l); loggedEl.hidden = false;
  }
  function hideLogged() { if (loggedEl) loggedEl.hidden = true; }

  function format(ms) {
    var s = Math.ceil(ms / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h > 0 ? h + ":" + pad(m) + ":" + pad(r) : pad(m) + ":" + pad(r);
  }
  function format2(ms) {   // temps écoulé après la fin (+00:12)
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h > 0 ? h + ":" + pad(m) + ":" + pad(r) : pad(m) + ":" + pad(r);
  }
  function human(ms) {
    var s = Math.round(ms / 1000), parts = [];
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    if (h) parts.push(h + " h");
    if (m) parts.push(m + " min");
    if (r) parts.push(r + " s");
    return parts.join(" ") || "0 s";
  }

  /* Lecture du champ : « 5 » = 5 min, « 2,30 » ou « 2.30 » ou « 2:30 » = 2 min 30 s.
     Retourne la durée en ms, ou null si la saisie n'est pas reconnue. */
  function parse(str) {
    var t = String(str).trim();
    if (t === "") return null;
    var mt = /^(\d{1,4})?(?:[.,:](\d{0,2}))?$/.exec(t);
    if (!mt || (mt[1] === undefined && !mt[2])) return null;
    var m = mt[1] ? parseInt(mt[1], 10) : 0;
    var s = mt[2] ? parseInt(mt[2], 10) : 0;
    return (m * 60 + s) * 1000;
  }

  function readInput(keepTimer) {
    var raw = durEl.value;
    var ms = parse(raw);
    var hasSep = /[.,:]/.test(raw);
    if (!keepTimer) { total = ms || 0; remaining = total; }
    durEl.setAttribute("aria-invalid", String(ms === null && raw.trim() !== ""));
    if (ms === null) {
      tip.innerHTML = raw.trim() === "" ? DEFAULT_TIP : "Saisie non reconnue. Exemples : <b>5</b>, <b>2,30</b>";
    } else {
      tip.innerHTML = DEFAULT_TIP;
    }
    presets.querySelectorAll(".chip").forEach(function (c) {
      c.setAttribute("aria-pressed", String(ms !== null && ms === parseInt(c.getAttribute("data-min"), 10) * 60000));
    });
    if (!fixedMin && !untilStr) store("minuteur-duree", raw);
  }

  // Sur une page « minuteur N minutes », la durée de la page remplace la durée mémorisée, sans l'écraser.
  var fixedMin = document.body.getAttribute("data-default-min");
  var saved = load("minuteur-duree");
  if (fixedMin) durEl.value = fixedMin;
  else if (saved !== null && parse(saved) !== null && parse(saved) > 0) durEl.value = saved;

  function render() {
    if (hr.on) { hrRender(); return; }
    if (sw.on) { swRender(); return; }
    var over = state === "done" && overAt;
    var text = over ? "+" + format2(Date.now() - overAt) : format(remaining);
    var ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
    if (look === "flip") {   // cartes à volets : minutes | secondes (heures | minutes | secondes au-delà d'une heure)
      var g = text.replace("+", "").split(":"), hl = g.length > 2;
      if (digits.firstChild !== cdFlipEl) { digits.textContent = ""; digits.appendChild(cdFlipEl); }
      cdFlipSet(g, hl ? ["h", "min", "sec"] : ["min", "sec"], over ? "+" : "");
      digits.classList.remove("long");
    } else {
      digits.textContent = text;
      if (over || text.length > 5) digits.classList.add("long"); else digits.classList.remove("long");
    }
    stage.setAttribute("data-state", state);
    ringFg.style.strokeDashoffset = String(CIRC * (1 - ratio));
    ringFg.style.opacity = ratio > 0.002 ? "1" : "0";    if (interacted) {
      document.title = text + " · " + (advName() || titleEl.value.trim() || "Minuteur");
      drawIcon(ratio);
    }
    if (look === "ticks") renderTicks(ratio);
    if (look === "clock") renderClock();

    startBtn.textContent = state === "running" ? "Pause" : state === "paused" ? "Reprendre" : (state === "done" && overAt) ? "Arrêter" : "Démarrer";
    startBtn.disabled = total === 0 && !(parse(durEl.value) > 0);
    resetBtn.disabled = state === "idle" && remaining === total;
    advRender();
    pipSync();
    focusSync();
    liveSync();
  }

  /* Son */
  function ensureAudio() {
    try {
      if (!audio) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); }
      if (audio && audio.state === "suspended") audio.resume();
    } catch (e) {}
  }
  function chime() {
    if (!audio) return;
    try {
      var now = audio.currentTime;
      // Deux notes douces (mi puis do), jouées deux fois : attaque lente, longue résonance, volume bas.
      [[659.25, 0], [523.25, 0.6], [659.25, 3.0], [523.25, 3.6]].forEach(function (n) {
        tone(n[0], now + n[1], 0.15, 0.07, 1.8);
        tone(n[0] * 2, now + n[1], 0.035, 0.07, 1.8);
      });
    } catch (e) {}
  }

  /* Écran maintenu allumé pendant le décompte (facultatif) */
  function requestWake() {
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { wake = w; }, function () {}); } catch (e) {}
  }
  function releaseWake() { try { if (wake) { wake.release(); wake = null; } } catch (e) {} }

  /* Cycle de vie */
  function loop() {
    if (state === "done") { render(); return; }   // dépassement (mode avancé)
    remaining = Math.max(0, endAt - Date.now());
    if (adv.on) advTicks();
    else if (adv.warn > 0 && !warned && remaining <= adv.warn * 1000 && total > adv.warn * 1000 + 2000) { warned = true; ensureAudio(); tick1(); }
    if (remaining <= 0) { finish(); return; }
    progSave();
    render();
  }
  function start() {
    if (hr.on || live.viewer) return;
    if (focusBlocked()) { focusArm(); return; }
    focus.armed = false;
    hideLogged();
    if (state === "idle" || state === "done") { warned = false; overAt = 0; }
    if (adv.on && (state === "idle" || state === "done")) { advBegin(); return; }
    if ((state === "idle" || state === "done") && untilStr) { var uu = untilMs(untilStr); if (uu > 0) durEl.value = fmtDur(uu); }
    // À l'arrêt, on part de la durée écrite dans le champ ; après une pause, on reprend où on en était.
    if ((state === "idle" || state === "done") && parse(durEl.value) > 0) readInput();
    if (total === 0) return;
    ensureAudio();
    if (state === "done") remaining = total;
    endAt = Date.now() + remaining;
    state = "running";
    clearInterval(tick);
    tick = setInterval(loop, 200);
    requestWake();
    render();
  }
  function pause() {
    if (live.viewer) return;
    focus.auto = false; focus.armed = false;
    clearInterval(tick);
    remaining = Math.max(0, endAt - Date.now());
    state = "paused";
    releaseWake();
    progSave(true);
    render();
  }
  function finish() {
    clearInterval(tick);
    remaining = 0;
    if (adv.on) { advFinish(); return; }
    state = "done";
    releaseWake();
    chime();
    notify("Minuteur terminé");
    logSession(total / 1000, titleEl.value, true);
    if (adv.over) { overAt = Date.now(); tick = setInterval(loop, 500); }   // continuer en positif après la fin
    render();
  }
  function reset() {
    if (live.viewer) return;
    focus.auto = false; focus.armed = false;
    if (hr.on) return;
    if (sw.on) { swReset(); return; }
    flushPartial();
    clearInterval(tick);
    releaseWake();
    hideLogged();
    state = "idle";
    overAt = 0;
    if (adv.on) advPrepare(); else readInput();
    render();
  }
  function stopOver() {   // arrêt pendant le temps en positif : ce temps en plus compte dans le suivi
    var sec = (Date.now() - overAt) / 1000, ref = overAt;
    clearInterval(tick); releaseWake(); overAt = 0;
    if (sec >= 5 && !live.viewer) {
      var a = readLog(), i = a.length - 1;
      if (i >= 0 && a[i][3] && Math.abs(a[i][0] - ref) < 15000) { a[i][1] = Math.round(a[i][1] + sec); store(KEY_LOG, JSON.stringify(a)); showLogged(a); }
      else logSession(sec, titleEl.value, true);
    }
    state = "idle"; if (adv.on) advPrepare(); else readInput();
    render();
  }
  function toggle() {
    if (hr.on || live.viewer) return;
    if (state === "done" && overAt) { stopOver(); return; }
    if (sw.on) { if (sw.state !== "running" && focusBlocked()) { focusArm(); return; } focus.armed = false; swToggle(); return; }
    if (state === "running") pause(); else start();
  }

  /* Plein écran */
  var awakeTimer = null, wasAwake = false;
  function wakeUI() {
    if (!document.body.classList.contains("fs")) return;
    document.body.classList.add("awake");
    clearTimeout(awakeTimer);
    awakeTimer = setTimeout(function () { document.body.classList.remove("awake"); }, 2500);
  }
  function setFs(on) {
    document.body.classList.toggle("fs", on);
    fsBtn.textContent = on ? "Quitter le plein écran" : "Plein écran";
    if (on) wakeUI();
    else { clearTimeout(awakeTimer); document.body.classList.remove("awake"); }
  }
  ["mousemove", "pointerdown", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, wakeUI, { passive: true });
  });
  function toggleFullscreen() {
    var el = document.documentElement;
    try {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (el.requestFullscreen) {
        var p = el.requestFullscreen();
        if (p && p.catch) p.catch(function () { setFs(!document.body.classList.contains("fs")); });
      } else {
        setFs(!document.body.classList.contains("fs"));
      }
    } catch (e) { setFs(!document.body.classList.contains("fs")); }
  }
  document.addEventListener("fullscreenchange", function () { setFs(!!document.fullscreenElement); });

  /* Événements */
  startBtn.addEventListener("click", toggle);
  resetBtn.addEventListener("click", reset);
  fsBtn.addEventListener("click", toggleFullscreen);
  $("exitBtn").addEventListener("click", toggleFullscreen);
  if ($("fsCorner")) $("fsCorner").addEventListener("click", toggleFullscreen);

  /* Fenêtre flottante : le minuteur reste visible au-dessus des autres fenêtres.
     Ordinateur : « Picture-in-Picture de document » (Chrome, Edge) avec boutons.
     Sinon : petite vidéo flottante dessinée à partir d'un canevas (téléphones, Safari). */
  var pipBtn = $("pipCorner");
  var ICO = {
    play: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/></svg>',
    lap: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V4M6 5h11l-2.5 3.5L17 12H6"/></svg>'
  };
  function pipMode() {
    if (window.documentPictureInPicture && documentPictureInPicture.requestWindow) return "doc";
    if ((document.pictureInPictureEnabled || (window.HTMLVideoElement && HTMLVideoElement.prototype.webkitSetPresentationMode)) && window.MediaStream && window.HTMLCanvasElement && HTMLCanvasElement.prototype.captureStream) return "video";
    return "";
  }
  function pipOn() { return !!(pip.win || pip.video); }
  function pipAng(el) { var m = /rotate\((-?[\d.]+)/.exec(el.getAttribute("transform") || ""); return m ? parseFloat(m[1]) : 0; }
  function pipInfo() {
    var cs = getComputedStyle(document.body), dg = getComputedStyle(digits);
    var nm = stepLabelEl.querySelector(".nm"), sm = stepLabelEl.querySelector("small");
    var label = sw.on ? "Chronomètre" : cd.on ? (cd.up ? "Temps écoulé" : "Compte à rebours") : hr.on ? "Horloge"
      : (adv.on && !stepLabelEl.hidden && nm) ? nm.textContent + (sm && sm.textContent ? " · " + sm.textContent : "")
      : titleEl.value.trim();
    var off = parseFloat(ringFg.style.strokeDashoffset);
    var ratio = isNaN(off) || ringFg.style.opacity === "0" ? 0 : Math.max(0, Math.min(1, 1 - off / CIRC));
    return {
      style: document.body.getAttribute("data-style") || "ring", flip: hr.on && look === "flip" ? hr.flip : null, panel: cs.getPropertyValue("--panel").trim() || "#151920", words: hr.on && look === "words" && hr.grid ? { on: hr.grid.on.slice(), dots: hr.grid.dots } : null, endText: endTimeEl ? endTimeEl.textContent : "",
      noEnd: sw.on || hr.on, sw: sw.on, hand: handOn, ang: { s: pipAng(sHand), m: pipAng(mHand), h: pipAng(hHand), e: pipAng(endTick) },
      text: cd.on ? cd.pipText : digits.textContent, label: label, ratio: ratio, state: stage.getAttribute("data-state") || "idle",
      font: dg.fontFamily, weight: dg.fontWeight,
      bg: cs.getPropertyValue("--bg").trim(), fg: cs.getPropertyValue("--fg").trim(), muted: cs.getPropertyValue("--muted").trim(),
      accent: cs.getPropertyValue("--accent").trim(), ink: cs.getPropertyValue("--accent-ink").trim(), line: cs.getPropertyValue("--line").trim(),
      image: cs.backgroundImage, size: cs.backgroundSize, pos: cs.backgroundPosition, bgc: pipBgColor() || cs.backgroundColor
    };
  }
  function pipTick() {
    if (sw.on) { if (sw.state === "running") swRender(); else pipSync(); }
    else if (state === "running" || (state === "done" && overAt)) loop();
    else render();
  }
  function pipBtnState() {
    if (!pipBtn) return;
    pipBtn.setAttribute("aria-pressed", String(pipOn()));
    pipBtn.title = pipOn() ? "Fermer la fenêtre flottante" : "Fenêtre flottante";
  }
  function pipClosed() {
    if (pip.timer) { try { clearInterval(pip.timer); } catch (e) {} pip.timer = 0; }
    if (pip.video) {
      try { pip.video.pause(); if (pip.video.webkitPresentationMode === "picture-in-picture" && pip.video.webkitSetPresentationMode) pip.video.webkitSetPresentationMode("inline"); } catch (e) {}
      try { if (navigator.mediaSession) { ["play", "pause", "nexttrack", "previoustrack"].forEach(function (a) { navigator.mediaSession.setActionHandler(a, null); }); } } catch (e) {}
    }
    pipRestore();
    pip.win = null; pip.ui = null; pip.video = null; pip.canvas = null; pip.lastKey = "";
    pipBtnState();
    try { render(); } catch (e) {}
  }
  function pipSync() {
    if (!pipOn()) return;
    var i = pipInfo();
    if (pip.win && pip.ui) pipUpdateDoc(i); else if (pip.video) pipDrawCanvas(i);
  }

  /* --- fenêtre « document » : le vrai cadran est déplacé dans la fenêtre, avec les mêmes styles --- */
  var clockEl = document.querySelector(".stage .clock"), clockPh = null;
  function pipBuildDoc(w) {
    var d = w.document;
    d.title = "Minuteur";
    d.documentElement.lang = "fr";
    Array.prototype.forEach.call(document.querySelectorAll('link[rel~="stylesheet"]'), function (l) {
      var c = d.createElement("link"); c.rel = "stylesheet"; c.href = l.href; d.head.appendChild(c);
    });
    var st = d.createElement("style");
    st.textContent =
      "html,body{margin:0;height:100%;overflow:hidden}body{user-select:none}" +
      ".pipw{height:100%;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 12px 12px}" +
      ".pipw .clock{flex:1 1 0;min-height:0;width:100%}.pipw .title-input{pointer-events:auto}" +
      ".pipw .endtime{display:none;font-size:14px}body[data-style=clock] .pipw .endtime{display:block}" +
      ".row{display:flex;gap:10px;align-items:center}" +
      ".pipb{width:40px;height:40px;display:grid;place-items:center;padding:0;border-radius:50%;border:1px solid var(--line);background:transparent;color:var(--fg);cursor:pointer;font:inherit}" +
      ".pipb:hover:not(:disabled){border-color:var(--muted)}.pipb:focus-visible{outline:2px solid var(--accent);outline-offset:2px}" +
      ".pipb.p{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}.pipb:disabled{opacity:.35;cursor:default}.pipb[hidden]{display:none}";
    d.head.appendChild(st);
    function mk(tag, cls) { var e = d.createElement(tag); if (cls) e.className = cls; return e; }
    var root = mk("div", "pipw"), end = mk("p", "endtime"), row = mk("div", "row");
    var bLap = mk("button", "pipb"), bPlay = mk("button", "pipb p"), bReset = mk("button", "pipb");
    [bLap, bPlay, bReset].forEach(function (x) { x.type = "button"; });
    bLap.innerHTML = ICO.lap; bLap.setAttribute("aria-label", "Tour"); bLap.title = "Tour";
    bReset.innerHTML = ICO.reset; bReset.setAttribute("aria-label", "Réinitialiser"); bReset.title = "Réinitialiser";
    bLap.addEventListener("click", swLap);
    bPlay.addEventListener("click", toggle);
    bReset.addEventListener("click", reset);
    row.appendChild(bLap); row.appendChild(bPlay); row.appendChild(bReset);
    // Le cadran quitte la page principale, qui garde sa place avec un petit message.
    clockPh = document.createElement("section");
    clockPh.className = "clock pip-ph";
    clockPh.innerHTML = "<p>Le minuteur est dans la fenêtre flottante.</p>";
    clockEl.parentNode.insertBefore(clockPh, clockEl);
    root.appendChild(d.adoptNode(clockEl));
    root.appendChild(end); root.appendChild(row);
    d.body.appendChild(root);
    d.addEventListener("keydown", function (e) {
      if (e.target && e.target.tagName === "INPUT") return;
      if (e.code === "Space") { e.preventDefault(); toggle(); }
      else if ((e.key === "l" || e.key === "L") && sw.on) swLap();
    });
    pip.ui = { d: d, end: end, bLap: bLap, bPlay: bPlay, bReset: bReset, play: "", cls: null, sty: null };
  }
  function pipRestore() {
    if (clockPh && clockEl && clockEl.ownerDocument !== document) {
      try { document.adoptNode(clockEl); clockPh.parentNode.replaceChild(clockEl, clockPh); } catch (e) {}
    }
    if (clockPh && clockPh.parentNode) clockPh.parentNode.removeChild(clockPh);
    clockPh = null;
  }
  function pipUpdateDoc(i) {
    var u = pip.ui, d = u.d, b = document.body;
    // Même thème que la page : classes (clair, image…), style choisi, fond et couleurs
    var cls = b.className.replace(/\b(fs|nav-open|adv-open|awake)\b/g, "").replace(/\s+/g, " ").trim();
    if (cls !== u.cls) { u.cls = cls; d.body.className = cls; }
    var ds = b.getAttribute("data-style") || "";
    if (d.body.getAttribute("data-style") !== ds) d.body.setAttribute("data-style", ds);
    var sty = b.getAttribute("style") || "";
    if (sty !== u.sty) { u.sty = sty; d.body.setAttribute("style", sty); }
    d.body.setAttribute("data-state", i.state);
    var run = i.state === "running";
    if (u.play !== (run ? "pause" : "play")) { u.play = run ? "pause" : "play"; u.bPlay.innerHTML = ICO[u.play]; }
    u.bPlay.setAttribute("aria-label", startBtn.textContent); u.bPlay.title = startBtn.textContent;
    u.bPlay.disabled = startBtn.disabled; u.bReset.disabled = resetBtn.disabled;
    u.bLap.hidden = !sw.on || hr.on; u.bLap.disabled = lapBtn.disabled;
    u.bPlay.hidden = u.bReset.hidden = hr.on;
    var et = endTimeEl ? endTimeEl.textContent : "";
    if (u.end.textContent !== et) u.end.textContent = et;
  }

  /* --- repli : vidéo flottante --- */
  function pipDrawCanvas(i) {
    var c = pip.canvas, x = c.getContext("2d"), W = c.width, H = c.height, cx = W / 2, cy = H / 2 - (i.style === "clock" ? 14 : 4), R = i.style === "clock" ? 108 : 118, T = Math.PI * 2;
    x.fillStyle = i.bgc && i.bgc !== "rgba(0, 0, 0, 0)" ? i.bgc : i.bg; x.fillRect(0, 0, W, H);
    x.textAlign = "center"; x.textBaseline = "middle"; x.lineCap = "round";
    function seg(deg, r1, r2, col, w) {
      var a = (deg - 90) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(cx + ca * r1, cy + sa * r1); x.lineTo(cx + ca * r2, cy + sa * r2); x.stroke();
    }
    var st = i.style, lit = i.ratio > 0 ? Math.ceil(i.ratio * 60 - 1e-9) : 0, k;
    if (st === "ring") {
      x.lineWidth = 9; x.strokeStyle = i.line; x.beginPath(); x.arc(cx, cy, R - 6, 0, T); x.stroke();
      if (i.ratio > 0.002) { x.strokeStyle = i.accent; x.beginPath(); x.arc(cx, cy, R - 6, -Math.PI / 2, -Math.PI / 2 + T * i.ratio); x.stroke(); }
    } else if (st === "ticks") {
      for (k = 0; k < 60; k++) seg(k * 6, R - (k % 5 ? 16 : 22), R, k < lit ? i.accent : i.line, k % 5 ? 3 : 4.5);
    } else if (st === "clock") {
      x.lineWidth = 1.5; x.strokeStyle = i.line; x.beginPath(); x.arc(cx, cy, R, 0, T); x.stroke();
      for (k = 0; k < 60; k++) seg(k * 6, R - (k % 5 ? 10 : 18), R - 3, k % 5 ? i.line : i.fg, k % 5 ? 2 : 3.5);
      if (!i.noEnd) seg(i.ang.e, R - 24, R + 2, "#e5484d", 5);
      seg(i.ang.h, 0, R * 0.5, i.fg, 7); seg(i.ang.m, 0, R * 0.78, i.fg, 4.5); if (i.hand !== false) seg(i.ang.s, -12, R * 0.9, i.accent, 2);
      x.fillStyle = i.fg; x.beginPath(); x.arc(cx, cy, 5, 0, T); x.fill();
    }
    if (st === "flip" && i.flip) {
      var cw = W * 0.4, ch = cw * 1.05, gx2 = cx - cw - 6, gy2 = cy - ch / 2 - 8;
      [[i.flip.h, gx2], [i.flip.m, cx + 6]].forEach(function (c) {
        x.fillStyle = i.panel; x.beginPath(); x.roundRect ? x.roundRect(c[1], gy2, cw, ch, 14) : x.rect(c[1], gy2, cw, ch); x.fill();
        x.fillStyle = i.fg; x.font = "700 " + Math.round(ch * 0.62) + "px " + i.font; x.fillText(c[0], c[1] + cw / 2, gy2 + ch / 2 + 4);
        x.fillStyle = "rgba(0,0,0,0.55)"; x.fillRect(c[1], gy2 + ch / 2 - 1.5, cw, 3);
      });
      if (i.flip.s) { x.fillStyle = i.muted; x.font = "500 22px " + i.font; x.fillText(i.flip.s, cx, gy2 + ch + 26); }
    } else     if (st === "words" && i.words) {
      var gs = Math.min(W, H) * 0.092, gx = cx - gs * 5, gy = cy - gs * 4.5;
      x.font = "500 " + Math.round(gs * 0.62) + "px " + i.font; x.textAlign = "center"; x.textBaseline = "middle";
      var rows = ["ILAESTBMIDI", "MINUITPDEUX", "UNETROISVLR", "QUATRECINQK", "SIXSEPTHUIT", "NEUFDIXONZE", "HEURESETPNB", "MOINSLEDIXZ", "QUARTDEMIEF", "VINGTCINQXY"], rr, cc;
      for (rr = 0; rr < 10; rr++) for (cc = 0; cc < 11; cc++) {
        x.globalAlpha = i.words.on[rr * 11 + cc] ? 1 : 0.28; x.fillStyle = i.fg;
        x.fillText(rows[rr].charAt(cc), gx + cc * gs, gy + rr * gs);
      }
      x.globalAlpha = 1;
    } else if (st !== "clock") {
      var px = st === "digits" ? (i.text.length <= 5 ? 130 : i.text.length <= 7 ? 96 : 72) : (i.text.length <= 5 ? 76 : i.text.length <= 7 ? 56 : 44);
      x.font = i.weight + " " + px + "px " + i.font;
      /* Taille calculée sur un texte de référence (tous les chiffres = 0) et chiffres posés dans des cases de largeur fixe : rien ne bouge d'une seconde à l'autre */
      var ref = i.text.replace(/\d/g, "0");
      while (px > 20 && x.measureText(ref).width > W * (st === "digits" ? 0.86 : 0.38)) { px -= 3; x.font = i.weight + " " + px + "px " + i.font; }
      x.fillStyle = i.state === "paused" ? i.muted : i.state === "done" ? i.accent : i.fg;
      var dw = x.measureText("0").width, tw = 0, dc, cx0, k2;
      for (k2 = 0; k2 < i.text.length; k2++) { dc = i.text.charAt(k2); tw += /\d/.test(dc) ? dw : x.measureText(dc).width; }
      x.textAlign = "left"; cx0 = cx - tw / 2;
      for (k2 = 0; k2 < i.text.length; k2++) {
        dc = i.text.charAt(k2);
        if (/\d/.test(dc)) { x.fillText(dc, cx0 + (dw - x.measureText(dc).width) / 2, cy); cx0 += dw; } else { x.fillText(dc, cx0, cy); cx0 += x.measureText(dc).width; }
      }
      x.textAlign = "center";
      var lab = i.label;
      if (lab) {
        x.font = "500 18px " + i.font; x.fillStyle = i.muted;
        while (lab.length > 3 && x.measureText(lab).width > W * 0.5) lab = lab.slice(0, -2) + "…";
        x.fillText(lab, cx, st === "digits" ? cy - 78 : cy - 50);
      }
    } else if (i.sw) {
      var tp = 34; x.font = i.weight + " " + tp + "px " + i.font; x.fillStyle = i.state === "paused" ? i.muted : i.fg; x.fillText(i.text, cx, cy + R * 0.48);
    } else if (i.endText) {
      x.font = "500 18px " + i.font; x.fillStyle = i.muted; x.fillText(i.endText, cx, H - 12);
    }
    pip.drawn = Date.now();
    var v = pip.video, run = i.state === "running";
    if (v) {
      if (run && v.paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else if (!run && !v.paused && Date.now() - (pip.opened || 0) > 800) { try { v.pause(); } catch (e) {} }
    }
  }
  /* Fenêtre flottante par vidéo (Safari / Mac, anciens navigateurs) : la vidéo est préparée à l'avance, car ces navigateurs
     exigent que la demande soit faite directement dans le clic, sans attendre le chargement. */
  function pipPrep() {
    if (pip.vd) return;
    var c = document.createElement("canvas"); c.width = 480; c.height = 270;
    var v = document.createElement("video");
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.disablePictureInPicture = false;
    v.style.cssText = "position:fixed;left:0;bottom:0;width:160px;height:90px;opacity:0.01;pointer-events:none;z-index:-1";
    document.body.appendChild(v);
    pip.cv = c; pip.vd = v;
    c.getContext("2d").fillRect(0, 0, 1, 1);
    try { v.srcObject = c.captureStream(10); } catch (e) { pip.vd = null; return; }
    v.addEventListener("leavepictureinpicture", pipClosed);
    v.addEventListener("webkitpresentationmodechanged", function () { if (pip.video && v.webkitPresentationMode !== "picture-in-picture") pipClosed(); });
  }
  /* Commandes de la fenêtre vidéo : lecture / pause agissent vraiment sur le minuteur ou le chrono ; « suivant » = un tour (chrono), « précédent » = remise à zéro */
  function pipRunning() { return (sw.on ? sw.state : state) === "running"; }
  function pipMedia() {
    var ms = navigator.mediaSession; if (!ms) return;
    function set(a, f) { try { ms.setActionHandler(a, f); } catch (e) {} }
    set("play", function () { if (!pipRunning()) toggle(); });
    set("pause", function () { if (pipRunning()) toggle(); });
    set("nexttrack", function () { if (sw.on) swLap(); });
    set("previoustrack", function () { reset(); });
    try { ms.metadata = new MediaMetadata({ title: sw.on ? "Chronomètre" : cd.on ? (cd.up ? "Temps écoulé" : "Compte à rebours") : hr.on ? "Horloge" : "Minuteur", artist: sw.on ? "Suivant : enregistrer un tour" : "" }); } catch (e) {}
  }
  function pipFail() {
    pipClosed();
    if (pipBtn) { pipBtn.title = "Fenêtre flottante indisponible sur ce navigateur"; pipBtn.classList.add("err"); setTimeout(function () { pipBtn.classList.remove("err"); pipBtnState(); }, 2500); }
  }
  function pipOpenVideo() {
    pipPrep();
    var v = pip.vd;
    if (!v) { pipFail(); return; }
    pip.canvas = pip.cv; pip.video = v; pip.opened = Date.now();
    pipDrawCanvas(pipInfo());
    try {
      if (navigator.mediaSession) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: "Minuteur" });
        pipMedia();
      }
    } catch (e) {}
    var req = null;
    try {
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      if (v.requestPictureInPicture) req = v.requestPictureInPicture();   // dans le clic, sans attente
      else if (v.webkitSupportsPresentationMode && v.webkitSupportsPresentationMode("picture-in-picture")) { v.webkitSetPresentationMode("picture-in-picture"); req = Promise.resolve(); }
    } catch (e) { req = null; }
    if (!req) { pipFail(); return; }
    Promise.resolve(req).then(function () {
      pip.timer = setInterval(pipTick, 250);
      pipBtnState();
    }, pipFail);
  }
  function pipOpenDoc() {
    documentPictureInPicture.requestWindow(look === "digits" ? { width: 360, height: 220 } : { width: 340, height: 400 }).then(function (w) {
      pip.win = w;
      pipBuildDoc(w);
      w.addEventListener("pagehide", pipClosed);
      pip.timer = w.setInterval(pipTick, 200);   // la fenêtre flottante n'est pas ralentie en arrière-plan
      pipSync(); pipBtnState();
    }, function () { pipClosed(); });
  }
  function pipToggle() {
    if (pipOn()) {
      try { if (pip.win) pip.win.close(); else if (document.pictureInPictureElement) document.exitPictureInPicture(); else if (pip.video && pip.video.webkitSetPresentationMode) pip.video.webkitSetPresentationMode("inline"); } catch (e) {}
      pipClosed(); return;
    }
    var m = pipMode();
    if (m === "doc") pipOpenDoc(); else if (m === "video") pipOpenVideo();
  }
  if (pipBtn) {
    if (!pipMode()) pipBtn.hidden = true;
    else {
      pipBtn.addEventListener("click", pipToggle);
      if (pipMode() === "video") setTimeout(pipPrep, 0);
    }
  }
  window.addEventListener("pagehide", function () { try { if (pip.win) pip.win.close(); } catch (e) {} });

  /* Poser mon téléphone : le téléphone ouvre une page (code QR) et la garde ouverte.
     S'il quitte la page, le minuteur se met en pause ; il repart quand le téléphone revient. */
  var focusBtn = $("focusBtn");
  function focusLibs(cb) {
    if (window.QR && window.MinuteurLink) { cb(); return; }
    var base = APP_SRC.replace(/[^\/]*$/, ""), todo = 2;
    ["qr.js", "link.js"].forEach(function (f) {
      var sc = document.createElement("script"); sc.src = base + f;
      sc.onload = function () { if (--todo === 0) cb(); };
      sc.onerror = function () { focusSay("Impossible de charger la fonction. Vérifiez votre connexion."); };
      document.head.appendChild(sc);
    });
  }
  function focusUrl() { return new URL("../focus/index.html", APP_SRC || location.href).href + "#" + focus.topic; }
  /* Mode « téléphone posé » : le minuteur avance quand l'écran du téléphone est ÉTEINT (page cachée) et s'arrête dès qu'il est rallumé. */
  function focusBlocked() { return !!focus.topic && focus.phone === "on"; }
  function focusArm() { focus.armed = !focus.armed; focusUi(); }
  function focusState() {
    var s = sw.on ? sw.state : state;
    var o = { f: "pc", a: "st", s: s, t: Date.now(), lab: sw.on ? "Chronomètre" : adv.on ? (advName() || "") : titleEl.value.trim() };
    if (sw.on) o.sw = 1; else { o.end = state === "running" ? endAt : 0; o.rem = state === "running" ? Math.max(0, endAt - Date.now()) : remaining; }
    return o;
  }
  function focusSync(force) {
    if (!focus.topic || !window.MinuteurLink) return;
    var o = focusState(), k = o.s + "|" + (o.end || o.rem || 0) + "|" + o.lab + "|" + (o.sw || 0);
    if (!force && k === focus.key) return;
    focus.key = k; MinuteurLink.send(focus.topic, o);
  }
  function focusSay(t) { if (focus.ui && focus.ui.msg) focus.ui.msg.textContent = t; }
  function focusLine() {
    if (!focus.line) {
      var er = document.querySelector(".endrow"); if (!er) return null;
      var p = document.createElement("button"); p.type = "button"; p.className = "phone-line"; p.hidden = true;
      p.addEventListener("click", focusOpen);
      er.parentNode.insertBefore(p, er.nextSibling); focus.line = p;
    }
    return focus.line;
  }
  function focusUi() {
    var p = focus.phone, txt, cls;
    if (!focus.topic) txt = "";
    else if (p === "on") { txt = "Téléphone allumé" + (focus.armed ? " · éteignez son écran pour lancer le minuteur" : focus.auto ? " · minuteur en pause" : " · éteignez son écran pour que le temps avance"); cls = "off"; }
    else if (p === "off") { txt = "Téléphone éteint · le temps avance"; cls = "on"; }
    else { txt = "En attente du téléphone…"; cls = "wait"; }
    var ln = focusLine();
    if (ln) { ln.hidden = !txt; ln.textContent = txt; ln.className = "phone-line " + (cls || ""); }
    if (focus.ui) {
      focus.ui.status.textContent = !focus.topic ? "" : p === "on" ? "Téléphone lié : écran allumé. Éteignez-le pour que le minuteur avance." : p === "off" ? "Écran du téléphone éteint : le minuteur avance. Rallumez-le et il s'arrête." : "En attente du téléphone : ouvrez le lien dessus.";
      focus.ui.status.className = "f-status " + (cls || "");
      focus.ui.stop.hidden = !focus.topic;
    }
  }
  function focusSetPhone(p) {
    if (p === focus.phone) { focusUi(); return; }
    var was = focus.phone; focus.phone = p;
    if (live.viewer) { focusUi(); liveReport(false); return; }   // spectateur : on signale seulement l'état du téléphone
    if (p === "on" && was !== "on") {   // téléphone rallumé : le minuteur s'arrête
      if (sw.on) { if (sw.state === "running") { swToggle(); focus.auto = true; try { play("bip"); } catch (e) {} } }
      else if (state === "running") { pause(); focus.auto = true; try { play("bip"); } catch (e) {} }
    } else if (p === "off") {   // écran éteint : le minuteur démarre ou reprend
      var go = focus.auto || focus.armed;
      focus.auto = false; focus.armed = false;
      if (go) {
        if (sw.on) { if (sw.state !== "running") swToggle(); }
        else if (state === "paused" || state === "idle" || state === "done") start();
      }
    }
    focusUi();
  }
  function focusMsg(m) {
    if (!m || m.f !== "ph") return;
    if (m.t && m.t < focus.lastT) return;   // message arrivé dans le désordre
    if (m.t) focus.lastT = m.t;
    focus.lastSeen = Date.now();
    if (m.a === "bye") { focusStop(true); return; }
    if (m.a === "off") focusSetPhone("off");
    else { focusSetPhone("on"); if (m.a === "hello") focusSync(true); }
  }
  function focusConnect(topic) {
    focus.topic = topic; focus.phone = "wait"; focus.lastT = 0; focus.lastSeen = Date.now(); focus.key = "";
    try { sessionStorage.setItem("minuteur-focus", topic); } catch (e) {}
    focus.listener = MinuteurLink.listen(topic, focusMsg, function (on) { focus.net = on; focusUi(); });
    clearInterval(focus.timer);
    focus.timer = setInterval(function () {   // plus de nouvelles du téléphone depuis longtemps : il est parti
      if (focus.phone === "on" && Date.now() - focus.lastSeen > (window.MINUTEUR_LOST || 30000)) focusSetPhone("off");
    }, 3000);
    MinuteurLink.send(topic, { f: "pc", a: "ping", t: Date.now() });
    focusSync(true); focusUi();
  }
  function focusStop(fromPhone) {
    if (!focus.topic) return;
    if (!fromPhone && window.MinuteurLink) MinuteurLink.send(focus.topic, { f: "pc", a: "end", t: Date.now() });
    if (focus.listener) focus.listener.close();
    clearInterval(focus.timer); focus.listener = null; focus.topic = ""; focus.phone = "none"; focus.auto = false;
    try { sessionStorage.removeItem("minuteur-focus"); } catch (e) {}
    focusUi(); focusDraw();
  }
  function focusDraw() {
    var u = focus.ui; if (!u) return;
    u.qrBox.hidden = !focus.topic; u.linkRow.hidden = !focus.topic;
    if (focus.topic) {
      var url = focusUrl(); u.link.value = url;
      try { QR.draw(u.canvas, url, { scale: 6, ecl: "M" }); } catch (e) { focusSay("Impossible de créer le code."); }
    }
    u.start.hidden = !!focus.topic;
  }
  function focusDialog() {
    if (!focus.ui) {
      var dlg = document.createElement("dialog"); dlg.className = "focus-dlg"; dlg.setAttribute("aria-labelledby", "fTitle");
      dlg.innerHTML =
        '<h2 id="fTitle">Poser mon téléphone</h2>' +
        (live.viewer ? '<p>Scannez le code avec votre téléphone, puis posez-le, écran éteint. L\'organisateur du minuteur voit que votre téléphone est posé, et s\'il est rallumé.</p>' : '<p>Scannez le code avec votre téléphone, lancez le minuteur, puis posez le téléphone : le temps avance tant que son écran est éteint. Dès que vous le rallumez, le minuteur s\'arrête.</p>') +
        '<div class="f-qr" hidden><canvas width="10" height="10" aria-label="Code QR à scanner avec le téléphone"></canvas></div>' +
        '<div class="f-link" hidden><input type="text" readonly aria-label="Lien à ouvrir sur le téléphone"><button type="button" class="chip f-copy">Copier</button></div>' +
        '<p class="f-status" role="status"></p>' +
        '<p class="f-note">La page ne garde pas l\'écran allumé : le téléphone se met en veille normalement, et c\'est ce qui fait avancer le temps. Allumer l\'écran, ou quitter la page, arrête le minuteur ; il reprend quand l\'écran s\'éteint de nouveau.</p>' +
        '<p class="f-msg" role="status"></p>' +
        '<div class="f-actions"><button type="button" class="btn primary f-start">Afficher le code</button><button type="button" class="btn f-stop" hidden>Arrêter la liaison</button><button type="button" class="btn f-close">Fermer</button></div>';
      document.body.appendChild(dlg);
      var q = function (c) { return dlg.querySelector(c); };
      focus.ui = { dlg: dlg, qrBox: q(".f-qr"), canvas: q("canvas"), linkRow: q(".f-link"), link: q(".f-link input"), status: q(".f-status"), msg: q(".f-msg"), start: q(".f-start"), stop: q(".f-stop") };
      q(".f-close").addEventListener("click", function () { dlg.close ? dlg.close() : dlg.removeAttribute("open"); });
      q(".f-stop").addEventListener("click", function () { focusStop(false); focusSay("Liaison arrêtée."); });
      q(".f-start").addEventListener("click", function () { if (!focus.topic) focusConnect(MinuteurLink.newTopic()); focusDraw(); });
      q(".f-copy").addEventListener("click", function () {
        var inp = focus.ui.link;
        try { navigator.clipboard.writeText(inp.value).then(function () { focusSay("Lien copié."); }, function () { inp.select(); focusSay("Sélectionné : copiez-le (Ctrl+C)."); }); }
        catch (e) { inp.select(); focusSay("Sélectionné : copiez-le (Ctrl+C)."); }
      });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close && dlg.close(); });
    }
    focusSay(""); focusDraw(); focusUi();
    var d = focus.ui.dlg;
    if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute("open", ""); } }
  }
  function focusOpen() {
    focusLibs(function () {
      focusDialog();
      if (!focus.topic) { try { focus.ui.start.focus(); } catch (e) {} }
    });
  }
  if (focusBtn) {
    focusBtn.addEventListener("click", function () { focusOpen(); setNav(false); });
    var stored = null; try { stored = sessionStorage.getItem("minuteur-focus"); } catch (e) {}
    if (stored && /^mnt-[A-Za-z0-9_-]{22}$/.test(stored)) focusLibs(function () { focusConnect(stored); });
  }
  // Style Horloge : la case des minutes peut devenir une case d'heure de fin.
  var untilStr = "", endMode = false, endBtn = $("endBtn"), endPick = $("endPick"), unitEl = document.querySelector(".field-row .unit");
  function fmtDur(ms) { var t = Math.round(ms / 1000), m = Math.floor(t / 60), r = t % 60; return r ? m + "," + pad(r) : String(m); }
  function setEndMode(on) {
    endMode = !!on;
    if (!endBtn || !endPick) return;
    durEl.hidden = endMode; if (unitEl) unitEl.hidden = endMode;
    endPick.hidden = !endMode;
    endBtn.textContent = endMode ? "Utiliser une durée" : "Utiliser une heure de fin";
    if (endMode) { try { endPick.focus(); } catch (e) {} }
    else { endPick.value = ""; untilStr = ""; }
  }
  function clearUntil() { untilStr = ""; if (endMode) setEndMode(false); }
  if (endBtn && endPick) {
    endBtn.addEventListener("click", function () { setEndMode(!endMode); });
    endPick.addEventListener("change", function () {
      var m = /^(\d{2}):(\d{2})$/.exec(endPick.value);
      if (!m) return;
      var str = (+m[1]) + "h" + m[2], u = untilMs(str);
      if (u > 0) { durEl.value = fmtDur(u); reset(); untilStr = str; }
    });
  }
  // Style Horloge : l'heure de fin sous le cadran peut être cachée en plein écran.
  var fsEnd = $("fsEnd");
  if (fsEnd) {
    var hideEnd = load("minuteur-fin-plein-ecran") === "0";
    fsEnd.checked = !hideEnd;
    document.body.classList.toggle("hide-end-fs", hideEnd);
    fsEnd.addEventListener("change", function () {
      document.body.classList.toggle("hide-end-fs", !fsEnd.checked);
      store("minuteur-fin-plein-ecran", fsEnd.checked ? "1" : "0");
    });
  }

  // Titre facultatif, mémorisé dans le navigateur. Un clic dans le champ ne lance pas le minuteur.
  var savedTitle = load("minuteur-titre");
  if (savedTitle) titleEl.value = savedTitle;
  titleEl.addEventListener("click", function (e) { e.stopPropagation(); });
  titleEl.addEventListener("input", function () { store("minuteur-titre", titleEl.value); render(); });
  titleEl.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === "Escape") titleEl.blur(); });
  $("dial").addEventListener("pointerdown", function () {
    wasAwake = document.body.classList.contains("awake");
  }, true);
  $("dial").addEventListener("click", function () {
    // Un clic sur le cadran lance ou met en pause. En plein écran, le premier toucher ne fait qu'afficher le bouton Quitter.
    if (startBtn.disabled) return;
    if (document.body.classList.contains("fs") && !wasAwake) return;
    toggle();
  });
  // Applique la durée du champ : le minuteur s'arrête, affiche la nouvelle durée et attend « Démarrer ».
  function applyDuration() {
    if (!parse(durEl.value)) { render(); return; }
    reset();
  }
  // Taper dans le champ ne change pas le minuteur : la durée s'applique seulement avec Entrée.
  durEl.addEventListener("input", function () {
    clearUntil();
    readInput(true);
    render();
  });
  durEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); durEl.blur(); applyDuration(); }
  });
  presets.addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (!chip || chip.disabled) return;
    clearUntil();
    durEl.value = chip.getAttribute("data-min");
    reset();
  });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || ($("setMenu") && $("setMenu").open) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space") {
      if (tag === "BUTTON" || tag === "SUMMARY") return;
      e.preventDefault();
      if (!startBtn.disabled) toggle();
    }
    else if (e.key === "r" || e.key === "R") reset();
    else if ((e.key === "n" || e.key === "N") && adv.on) advSkip(1);
    else if ((e.key === "l" || e.key === "L") && sw.on) swLap();
    else if (e.key === "f" || e.key === "F") toggleFullscreen();
  });
  var menus = Array.prototype.slice.call(document.querySelectorAll("details.menu"));
  var burger = $("burger");
  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    if (!open) menus.forEach(function (m) { m.open = false; });
  }
  burger.addEventListener("click", function (e) { e.stopPropagation(); setNav(!document.body.classList.contains("nav-open")); });
  $("scrim").addEventListener("click", function () { setNav(false); });
  document.addEventListener("click", function (e) {
    if (document.body.classList.contains("nav-open") && e.target.isConnected && !$("side").contains(e.target) && !burger.contains(e.target)) setNav(false);
  });
  fsBtn.addEventListener("click", function () { setNav(false); });
  menus.forEach(function (m) {
    m.addEventListener("toggle", function () {
      if (m.open) menus.forEach(function (o) { if (o !== m) o.open = false; });
    });
  });
  document.addEventListener("click", function (e) {
    menus.forEach(function (m) { if (m.open && e.target.isConnected && !m.contains(e.target)) m.open = false; });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { menus.forEach(function (m) { m.open = false; }); setNav(false); }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && state === "running") { requestWake(); loop(); }
  });

  /* ----- Arrière-plan : couleurs, dessins intégrés, image personnelle ----- */
  var KEY_BG = "minuteur-fond", KEY_IMG = "minuteur-fond-image";
  var swatchesEl = $("swatches"), scenesEl = $("scenes"), bgMsg = $("bgMsg");
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-close]"); if (!b) return; var d = b.closest("details"); if (d) d.open = false; });
  if ($("bgDone")) $("bgDone").addEventListener("click", function () { $("bgMenu").open = false; });
  var bgUpload = $("bgUpload"), bgUse = null, bgClear = $("bgClear"), bgFile = $("bgFile");
  var userImage = load(KEY_IMG) || "";

  function storeOk(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function svgWrap(inner, defs) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">' +
      (defs ? "<defs>" + defs + "</defs>" : "") + inner + "</svg>";
  }
  function gradDef(id, a, b) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  }
  function cloud(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')" fill="#fff" opacity=".92"><ellipse rx="90" ry="30"/><ellipse cx="-40" cy="-22" rx="50" ry="30"/><ellipse cx="30" cy="-30" rx="44" ry="32"/></g>';
  }
  function flower(x, y, c, s) {
    var d = '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><path d="M0 0V110" stroke="#3f9b4f" stroke-width="10"/><path d="M0 80q-50-30-60-10q20 30 60 10z" fill="#4fb35c"/>';
    for (var i = 0; i < 5; i++) {
      var a = i * 72 * Math.PI / 180;
      d += '<circle cx="' + (24 * Math.cos(a)).toFixed(1) + '" cy="' + (24 * Math.sin(a)).toFixed(1) + '" r="19" fill="' + c + '"/>';
    }
    return d + '<circle r="14" fill="#ffd34d"/></g>';
  }
  function pine(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')"><rect x="-8" width="16" height="40" fill="#8a5a3a"/><path d="M0 -150L-60 -50H60zM0 -110L-75 0H75zM0 -60L-90 40H90z" fill="#2f8f5b"/></g>';
  }

  function sceneClasse() {
    var d = '<rect width="1600" height="1000" fill="#fdf0d2"/><rect y="740" width="1600" height="260" fill="#e9c9a0"/><rect y="736" width="1600" height="10" fill="#d4ac7c"/>';
    d += '<rect x="70" y="150" width="220" height="280" rx="10" fill="#cfe9fb" stroke="#fff" stroke-width="14"/><path d="M180 150V430M70 290H290" stroke="#fff" stroke-width="10"/><circle cx="130" cy="210" r="22" fill="#ffe27a"/>';
    d += '<rect x="340" y="110" width="920" height="400" rx="16" fill="#9a6a3e"/><rect x="360" y="130" width="880" height="360" rx="8" fill="#3f8069"/><rect x="400" y="496" width="800" height="16" rx="6" fill="#b88454"/>';
    d += '<g fill="none" stroke="#f6faf5" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".9"><path d="M430 200c60-30 120 30 180 0s120-30 170 0"/><path d="M430 280h300"/><path d="M430 340h220"/><circle cx="1050" cy="260" r="46"/><path d="M1050 196v-30M1050 324v30M986 260h-30M1114 260h30"/><path d="M900 420l30-60 30 60 30-60 30 60"/></g>';
    d += '<circle cx="1430" cy="230" r="72" fill="#fff" stroke="#9a6a3e" stroke-width="12"/><path d="M1430 230V185M1430 230l32 20" stroke="#35405a" stroke-width="8" stroke-linecap="round"/><circle cx="1430" cy="230" r="7" fill="#35405a"/>';
    [140, 660, 1180].forEach(function (x) {
      d += '<g><rect x="' + x + '" y="640" width="280" height="28" rx="8" fill="#e0a867"/><rect x="' + (x + 24) + '" y="668" width="14" height="110" fill="#b9854c"/><rect x="' + (x + 242) + '" y="668" width="14" height="110" fill="#b9854c"/>' +
        '<rect x="' + (x + 40) + '" y="604" width="70" height="36" rx="4" fill="#ef6f6c"/><rect x="' + (x + 48) + '" y="576" width="60" height="28" rx="4" fill="#4aa3df"/><rect x="' + (x + 150) + '" y="612" width="90" height="28" rx="3" fill="#fff" stroke="#c9b48f" stroke-width="4"/></g>';
    });
    return svgWrap(d);
  }
  function sceneVacances() {
    var d = '<rect width="1600" height="640" fill="url(#sk)"/><circle cx="1230" cy="200" r="130" fill="#ffe58a" opacity=".5"/><circle cx="1230" cy="200" r="84" fill="#ffcf4a"/>';
    d += cloud(360, 170, 1.2) + cloud(800, 110, 0.9) + cloud(1450, 380, 1);
    d += '<rect y="560" width="1600" height="260" fill="#4fc3d9"/><path d="M0 640q100-30 200 0t200 0t200 0t200 0t200 0t200 0t200 0t200 0V720H0z" fill="#7ad7e6" opacity=".7"/><path d="M0 730q100-30 200 0t200 0t200 0t200 0t200 0t200 0t200 0t200 0V820H0z" fill="#69cfe0" opacity=".8"/>';
    d += '<g transform="translate(640 560)"><path d="M0 0h140l-30 36H30z" fill="#e4572e"/><path d="M70 -6V-150l70 140z" fill="#fff"/><path d="M62 -6V-110L10 -6z" fill="#ffe9a8"/></g>';
    d += '<path d="M0 800q300-70 700-40t900-50V1000H0z" fill="#f7dfa8"/><path d="M0 900q400-50 800-20t800-30V1000H0z" fill="#f0cf8a"/>';
    d += '<path d="M300 810q-60-180 40-350" stroke="#a06b3b" stroke-width="26" fill="none" stroke-linecap="round"/><g transform="translate(340 460)" fill="#2fa36b">';
    [-35, 5, 45, 135, 175, 215].forEach(function (a) { d += '<ellipse cx="-100" rx="110" ry="26" transform="rotate(' + a + ')"/>'; });
    d += '<circle cx="-14" cy="22" r="14" fill="#8a5a3a"/><circle cx="16" cy="24" r="14" fill="#8a5a3a"/></g>';
    d += '<g transform="translate(1040 640)"><path d="M0 -110V170" stroke="#8a6a4a" stroke-width="10"/><path d="M-130 0Q-130 -120 0 -120T130 0z" fill="#ff6b6b"/><path d="M-44 0Q-44 -118 0 -120T44 0z" fill="#fff"/></g>';
    d += '<circle cx="1260" cy="880" r="40" fill="#fff"/><path d="M1260 840a40 40 0 0 1 40 40h-40z" fill="#ff6b6b"/><path d="M1260 920a40 40 0 0 1-40-40h40z" fill="#4aa3df"/>';
    return svgWrap(d, gradDef("sk", "#8fd8ff", "#fff1d0"));
  }
  function sceneMontagne() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/><circle cx="1180" cy="260" r="70" fill="#ffd88a"/>';
    d += '<path d="M0 640L260 330L420 520L640 260L900 560L1120 380L1380 600L1600 430V1000H0z" fill="#b8c7e8"/>';
    d += '<g fill="#fff"><path d="M260 330l-44 70q20 14 44-6q24 20 50-4z"/><path d="M640 260l-52 80q26 16 52-8q28 22 56-6z"/><path d="M1120 380l-40 60q20 12 40-6q22 16 44-4z"/></g>';
    d += '<path d="M0 720Q300 560 640 700T1300 680T1600 700V1000H0z" fill="#9fd9a8"/><path d="M0 840Q400 720 800 830T1600 800V1000H0z" fill="#6cc08a"/>';
    d += '<g transform="translate(760 810)"><rect x="-70" y="-60" width="140" height="80" fill="#f2c38b"/><path d="M-90 -58L0 -130L90 -58z" fill="#d9644f"/><rect x="-14" y="-18" width="28" height="38" fill="#8a5a3a"/><rect x="30" y="-40" width="26" height="26" fill="#fff6c8"/></g>';
    [[180, 860, 1.2], [300, 905, 0.9], [1380, 870, 1.3], [1500, 915, 1], [1220, 935, 0.8], [70, 930, 1]].forEach(function (p) { d += pine(p[0], p[1], p[2]); });
    return svgWrap(d, gradDef("sk", "#bfe3ff", "#ffe9d1"));
  }
  function sceneJardin() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/><circle cx="220" cy="180" r="110" fill="#ffe58a" opacity=".5"/><circle cx="220" cy="180" r="70" fill="#ffd34d"/>';
    d += cloud(700, 170, 1.1) + cloud(1200, 280, 0.9);
    d += '<path d="M0 640Q400 520 900 640T1600 600V1000H0z" fill="#a8e08f"/><path d="M0 780Q500 700 1000 790T1600 760V1000H0z" fill="#7fcf74"/>';
    for (var i = 0; i < 15; i++) { d += '<rect x="' + (50 + i * 108) + '" y="690" width="26" height="130" rx="8" fill="#fff" stroke="#e3e8dc" stroke-width="3"/>'; }
    d += '<rect y="720" width="1600" height="14" fill="#fff" stroke="#e3e8dc" stroke-width="3"/><rect y="772" width="1600" height="14" fill="#fff" stroke="#e3e8dc" stroke-width="3"/>';
    [[120, 800, "#ff7aa8", 1.1], [260, 860, "#ffd34d", 0.9], [400, 810, "#ffffff", 1], [540, 880, "#ff9f5a", 1.2], [700, 820, "#b18cff", 1], [840, 890, "#ff7aa8", 0.9], [980, 815, "#ffd34d", 1.1], [1120, 870, "#ffffff", 1], [1260, 805, "#ff9f5a", 1], [1400, 860, "#b18cff", 1.2], [1520, 820, "#ff7aa8", 0.9]].forEach(function (f) { d += flower(f[0], f[1], f[2], f[3]); });
    d += '<g transform="translate(1180 420)"><ellipse cx="-22" cy="-8" rx="24" ry="16" fill="#ff9ec7" transform="rotate(-25 -22 -8)"/><ellipse cx="22" cy="-8" rx="24" ry="16" fill="#ff9ec7" transform="rotate(25 22 -8)"/><ellipse cx="-16" cy="14" rx="16" ry="11" fill="#ffc3dc"/><ellipse cx="16" cy="14" rx="16" ry="11" fill="#ffc3dc"/><rect x="-3" y="-14" width="6" height="40" rx="3" fill="#6b4a57"/></g>';
    return svgWrap(d, gradDef("sk", "#d8f1ff", "#f2fbe0"));
  }
  function sceneVille() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/><circle cx="1260" cy="230" r="90" fill="#ffe49a" opacity=".8"/>' + cloud(300, 150, 1.1) + cloud(900, 210, 0.9) + cloud(1420, 120, 0.8);
    var cols = ["#ffb5a7", "#fcd5ce", "#bde0fe", "#a2d2ff", "#cdb4db", "#b7e4c7", "#ffe5a5", "#f4a6c0"];
    [[0, 150, 330], [160, 120, 420], [290, 170, 300], [470, 130, 460], [610, 160, 360], [780, 140, 500], [930, 170, 320], [1110, 130, 440], [1250, 160, 380], [1420, 180, 470]].forEach(function (b, i) {
      var y = 840 - b[2];
      d += '<rect x="' + b[0] + '" y="' + y + '" width="' + b[1] + '" height="' + b[2] + '" fill="' + cols[i % cols.length] + '"/>';
      for (var wy = y + 28; wy < 800; wy += 54) {
        d += '<rect x="' + (b[0] + 20) + '" y="' + wy + '" width="28" height="30" rx="4" fill="#fff8e1" opacity=".9"/><rect x="' + (b[0] + b[1] - 48) + '" y="' + wy + '" width="28" height="30" rx="4" fill="#fff8e1" opacity=".9"/>';
      }
    });
    d += '<rect y="840" width="1600" height="160" fill="#c6d3ea"/><rect y="900" width="1600" height="70" fill="#98a8c6"/>';
    for (var x = 20; x < 1600; x += 140) { d += '<rect x="' + x + '" y="930" width="70" height="8" rx="4" fill="#fff"/>'; }
    d += '<g transform="translate(430 250)"><circle r="110" fill="#ff7b7b"/><ellipse rx="50" ry="110" fill="#ffd34d"/><ellipse rx="20" ry="110" fill="#4aa3df"/><path d="M-62 90L-34 190M62 90L34 190" stroke="#8a5a3a" stroke-width="5"/><rect x="-34" y="190" width="68" height="44" rx="6" fill="#b9854c"/></g>';
    return svgWrap(d, gradDef("sk", "#ffd9e6", "#fff2c9"));
  }

  function sceneNuit() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/>';
    for (var i = 0; i < 70; i++) { d += '<circle cx="' + ((i * 241 + 37) % 1600) + '" cy="' + ((i * 97 + 20) % 430) + '" r="' + (1.4 + (i % 3) * 0.9) + '" fill="#fff" opacity="' + (0.45 + (i % 4) * 0.13).toFixed(2) + '"/>'; }
    d += '<circle cx="1270" cy="210" r="120" fill="#fff6d6" opacity=".12"/><circle cx="1270" cy="210" r="78" fill="#fff4cc"/><circle cx="1298" cy="190" r="70" fill="#1a2250"/>';
    var far = '', k;
    for (k = 0; k < 14; k++) { var fh = 190 + (k * 53) % 150; far += '<rect x="' + (k * 120 - 20) + '" y="' + (840 - fh) + '" width="100" height="' + fh + '" fill="#26306b"/>'; }
    d += far;
    var cols = ["#1b2253", "#222b63", "#171d47", "#2a3470"];
    [[0, 170, 380], [180, 130, 520], [320, 190, 330], [530, 140, 600], [690, 170, 420], [880, 150, 560], [1050, 180, 350], [1250, 130, 500], [1400, 200, 410]].forEach(function (b, i) {
      var y = 860 - b[2];
      d += '<rect x="' + b[0] + '" y="' + y + '" width="' + b[1] + '" height="' + b[2] + '" fill="' + cols[i % cols.length] + '"/>';
      var n = 0;
      for (var wy = y + 30; wy < 810; wy += 56) {
        for (var wx = b[0] + 22; wx < b[0] + b[1] - 30; wx += 44) {
          n++;
          if ((n * 7 + i * 3) % 5 < 3) d += '<rect x="' + wx + '" y="' + wy + '" width="24" height="32" rx="3" fill="' + ((n + i) % 4 === 0 ? "#ffd27a" : "#ffe9a8") + '" opacity="' + (0.7 + (n % 3) * 0.14).toFixed(2) + '"/>';
        }
      }
    });
    d += '<rect y="860" width="1600" height="140" fill="#10153a"/><rect y="905" width="1600" height="60" fill="#1c2250"/>';
    for (var x = 20; x < 1600; x += 140) { d += '<rect x="' + x + '" y="933" width="70" height="7" rx="3" fill="#d9deef" opacity=".7"/>'; }
    [160, 560, 960, 1360].forEach(function (lx) {
      d += '<circle cx="' + lx + '" cy="720" r="95" fill="#ffd98a" opacity=".16"/><rect x="' + (lx - 4) + '" y="720" width="8" height="140" fill="#0b0f2c"/><circle cx="' + lx + '" cy="716" r="14" fill="#ffe7a8"/>';
    });
    return svgWrap(d, gradDef("sk", "#0f1442", "#4b4a9a"));
  }
  function sceneNoel() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/>';
    for (var i = 0; i < 60; i++) { d += '<circle cx="' + ((i * 263 + 41) % 1600) + '" cy="' + ((i * 131 + 30) % 760) + '" r="' + (3 + (i % 3) * 2) + '" fill="#fff" opacity="' + (0.55 + (i % 3) * 0.15).toFixed(2) + '"/>'; }
    d += '<path d="M0 700Q420 600 900 690T1600 650V1000H0z" fill="#fff"/><path d="M0 800Q500 740 1000 810T1600 780V1000H0z" fill="#e8f1fb"/>';
    function fir(x, y, sc, deco) {
      var g = '<g transform="translate(' + x + " " + y + ") scale(" + sc + ')"><rect x="-24" y="0" width="48" height="70" fill="#7a4b2a"/>';
      g += '<path d="M0-330L150-130H-150z" fill="#2f8f5b"/><path d="M0-250L190-40H-190z" fill="#2a8253"/><path d="M0-160L230 40H-230z" fill="#247548"/>';
      g += '<path d="M-150-130Q-40-95 0-130 40-95 150-130" fill="none" stroke="#fff" stroke-width="10" opacity=".9"/>';
      if (deco) {
        g += '<path d="M0-370l14 32 35 4-26 24 8 34-31-18-31 18 8-34-26-24 35-4z" fill="#ffd34d"/>';
        [[-60, -150, "#ef4b4b"], [70, -170, "#4aa3df"], [-30, -60, "#ffd34d"], [100, -40, "#ef4b4b"], [-120, -20, "#4aa3df"], [20, 10, "#ffd34d"], [-80, -230, "#ffd34d"], [50, -250, "#ef4b4b"]].forEach(function (b) { g += '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="15" fill="' + b[2] + '"/><circle cx="' + (b[0] - 5) + '" cy="' + (b[1] - 5) + '" r="4" fill="#fff" opacity=".7"/>'; });
      }
      return g + "</g>";
    }
    d += fir(240, 800, 0.8, false) + fir(1380, 790, 0.9, false) + fir(1130, 830, 0.55, false);
    d += fir(800, 860, 1.55, true);
    d += '<g transform="translate(330 790)"><circle cy="30" r="86" fill="#fff"/><circle cy="-70" r="62" fill="#fff"/><circle cx="-20" cy="-82" r="7" fill="#223"/><circle cx="20" cy="-82" r="7" fill="#223"/><path d="M0-68l56 12-56 12z" fill="#ff8a3d"/><rect x="-70" y="-30" width="140" height="22" rx="10" fill="#ef4b4b"/><rect x="-58" y="-150" width="116" height="14" fill="#2b2f45"/><rect x="-38" y="-205" width="76" height="60" fill="#2b2f45"/></g>';
    [[560, 900, "#ef4b4b", "#ffd34d"], [640, 920, "#4aa3df", "#fff"], [1030, 905, "#ffd34d", "#ef4b4b"], [1110, 925, "#6cc08a", "#fff"], [1190, 905, "#b18cff", "#ffd34d"]].forEach(function (g) {
      d += '<rect x="' + (g[0] - 44) + '" y="' + (g[1] - 60) + '" width="88" height="70" rx="6" fill="' + g[2] + '"/><rect x="' + (g[0] - 7) + '" y="' + (g[1] - 60) + '" width="14" height="70" fill="' + g[3] + '"/><rect x="' + (g[0] - 44) + '" y="' + (g[1] - 33) + '" width="88" height="12" fill="' + g[3] + '"/><path d="M' + g[0] + " " + (g[1] - 60) + "q-30-34-40-10 14 12 40 10zM" + g[0] + " " + (g[1] - 60) + "q30-34 40-10-14 12-40 10z\" fill=\"" + g[3] + '"/>';
    });
    d += '<g transform="translate(1260 520)"><rect x="-120" y="40" width="240" height="190" fill="#c9a07a"/><path d="M-150 50L0-60L150 50z" fill="#b5483c"/><path d="M-150 50L0-60L150 50" fill="none" stroke="#fff" stroke-width="16"/><rect x="-80" y="90" width="50" height="60" rx="4" fill="#ffd27a"/><rect x="30" y="90" width="50" height="60" rx="4" fill="#ffd27a"/><rect x="-24" y="150" width="48" height="80" rx="4" fill="#7a4b2a"/></g>';
    for (var l = 0; l < 20; l++) { d += '<circle cx="' + (60 + l * 80) + '" cy="' + (60 + Math.round(34 * Math.sin(l * 0.9))) + '" r="9" fill="' + ["#ef4b4b", "#ffd34d", "#4aa3df", "#6cc08a"][l % 4] + '"/>'; }
    d += '<path d="M0 60Q400 130 800 60T1600 60" fill="none" stroke="#2f6b4f" stroke-width="4" opacity=".6"/>';
    return svgWrap(d, gradDef("sk", "#9fc3ee", "#f1f7ff"));
  }

  function bookRow(x, y, w, h, seed) {
    var cols = ["#ef6f6c", "#4aa3df", "#ffd34d", "#6cc08a", "#b18cff", "#ff9f5a", "#f4a6c0", "#5ec2b7"], d = "", cx = x, i = seed;
    while (cx < x + w - 24) {
      var bw = 18 + (i * 7) % 16, bh = h - 8 - (i * 11) % 26;
      if (cx + bw > x + w) break;
      d += '<rect x="' + cx + '" y="' + (y + h - bh) + '" width="' + bw + '" height="' + bh + '" rx="3" fill="' + cols[i % cols.length] + '"/>';
      cx += bw + 3; i += 3;
    }
    return d;
  }
  function wallClock(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" stroke="#6b7a90" stroke-width="10"/><path d="M' + x + " " + y + "V" + (y - r * 0.55) + "M" + x + " " + y + "l" + (r * 0.45) + " " + (r * 0.3) + '" stroke="#35405a" stroke-width="7" stroke-linecap="round"/><circle cx="' + x + '" cy="' + y + '" r="6" fill="#35405a"/>';
  }
  function sceneSalle() {
    var d = '<rect width="1600" height="1000" fill="#eaf1fb"/><rect y="560" width="1600" height="14" fill="#4aa3df"/><rect y="720" width="1600" height="280" fill="#e8cfa4"/><rect y="716" width="1600" height="12" fill="#c9a874"/>';
    for (var i = 1; i < 6; i++) d += '<rect y="' + (720 + i * 46) + '" width="1600" height="3" fill="#d5b88a"/>';
    d += '<rect x="90" y="110" width="300" height="320" rx="10" fill="#cfeafc" stroke="#fff" stroke-width="14"/><path d="M240 110V430M90 270H390" stroke="#fff" stroke-width="10"/><circle cx="170" cy="190" r="26" fill="#ffe27a"/>';
    d += '<rect x="470" y="130" width="560" height="350" rx="14" fill="#dcecf7" stroke="#fff" stroke-width="14"/><path d="M560 480L720 130M760 480L920 130" stroke="#fff" stroke-width="26" opacity=".55"/>';
    d += wallClock(1300, 210, 78);
    d += '<g transform="translate(1130 520)"><rect width="380" height="12" rx="6" fill="#8a96a8"/><rect y="120" width="380" height="12" rx="6" fill="#8a96a8"/><rect x="10" width="12" height="240" fill="#8a96a8"/><rect x="358" width="12" height="240" fill="#8a96a8"/>';
    [[40, "#ef6f6c", 26], [110, "#4aa3df", 32], [190, "#ffd34d", 38], [270, "#6cc08a", 30]].forEach(function (b) {
      d += '<g transform="translate(' + b[0] + ' ' + (-b[2] + 6) + ')"><rect x="0" y="' + (b[2] - 8) + '" width="64" height="8" fill="#555"/><rect x="-6" y="0" width="22" height="' + b[2] * 1.2 + '" rx="6" fill="' + b[1] + '"/><rect x="48" y="0" width="22" height="' + b[2] * 1.2 + '" rx="6" fill="' + b[1] + '"/></g>';
      d += '<g transform="translate(' + b[0] + ' ' + (120 - b[2] + 6) + ')"><rect x="0" y="' + (b[2] - 8) + '" width="64" height="8" fill="#555"/><rect x="-6" y="0" width="22" height="' + b[2] * 1.2 + '" rx="6" fill="' + b[1] + '"/><rect x="48" y="0" width="22" height="' + b[2] * 1.2 + '" rx="6" fill="' + b[1] + '"/></g>';
    });
    d += '</g>';
    d += '<g transform="translate(300 660)"><rect x="0" y="40" width="360" height="44" rx="14" fill="#ef6f6c"/><rect x="40" y="84" width="16" height="70" fill="#555"/><rect x="304" y="84" width="16" height="70" fill="#555"/><path d="M-60 -60H420" stroke="#777" stroke-width="12" stroke-linecap="round"/><rect x="-90" y="-120" width="26" height="120" rx="8" fill="#333"/><rect x="-62" y="-100" width="18" height="80" rx="6" fill="#ff9f5a"/><rect x="424" y="-120" width="26" height="120" rx="8" fill="#333"/><rect x="400" y="-100" width="18" height="80" rx="6" fill="#ff9f5a"/><path d="M0 -60V40M360 -60V40" stroke="#999" stroke-width="10"/></g>';
    d += '<circle cx="860" cy="860" r="74" fill="#ff7aa8"/><path d="M806 830q54 40 108 0M800 880q60 36 120 0" stroke="#fff" stroke-width="6" fill="none" opacity=".7"/>';
    d += '<rect x="980" y="800" width="360" height="40" rx="20" fill="#7ad7e6"/><rect x="1000" y="850" width="360" height="40" rx="20" fill="#b18cff"/>';
    d += '<g transform="translate(1440 880)"><path d="M-40 0q0-70 40-70t40 70z" fill="#4a4f66"/><path d="M-20 -70q0-40 20-40t20 40" fill="none" stroke="#4a4f66" stroke-width="12"/></g>';
    return svgWrap(d);
  }
  function scenePiste() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/><circle cx="1330" cy="190" r="84" fill="#ffd88a"/>' + cloud(280, 170, 1.2) + cloud(820, 120, 0.9);
    d += '<rect y="380" width="1600" height="170" fill="#b8c4dc"/><path d="M0 380L120 330H1480L1600 380z" fill="#98a6c6"/>';
    var cols = ["#ef6f6c", "#ffd34d", "#4aa3df", "#fff", "#6cc08a", "#f4a6c0"];
    for (var r = 0; r < 4; r++) for (var c = 0; c < 70; c++) d += '<circle cx="' + (22 + c * 23 + (r % 2) * 10) + '" cy="' + (410 + r * 34) + '" r="8" fill="' + cols[(c * 3 + r) % cols.length] + '"/>';
    d += '<rect y="550" width="1600" height="150" fill="#8fd694"/><path d="M0 560H1600" stroke="#fff" stroke-width="8"/>';
    d += '<path d="M0 1000L560 680H1040L1600 1000z" fill="#e8643f"/>';
    d += '<g stroke="#fff" stroke-width="8" fill="none"><path d="M200 1000L640 680M400 1000L760 680M600 1000L860 680M800 1000V680M1000 1000L740 680" opacity="0"/><path d="M0 1000L560 680M1600 1000L1040 680"/><path d="M290 1000L632 680M560 1000L704 680M800 1000L800 680M1040 1000L896 680M1310 1000L968 680"/></g>';
    d += '<path d="M120 900H1480" stroke="#fff" stroke-width="10" opacity="0"/><path d="M640 800H960" stroke="#fff" stroke-width="12"/><path d="M640 800H960" stroke="#35405a" stroke-width="12" stroke-dasharray="16 16" opacity=".8"/>';
    [[250, 880, 1], [1330, 880, 1]].forEach(function (h) { d += '<g transform="translate(' + h[0] + ' ' + h[1] + ')"><rect x="-5" y="-80" width="10" height="80" fill="#fff"/><rect x="130" y="-80" width="10" height="80" fill="#fff"/><rect x="-5" y="-86" width="145" height="14" rx="5" fill="#ffd34d"/></g>'; });
    d += '<g transform="translate(780 640)"><path d="M0 0v46" stroke="#fff" stroke-width="8"/><rect x="0" y="0" width="64" height="30" fill="#fff"/><path d="M0 0h16v15H0zM32 0h16v15H32zM16 15h16v15H16zM48 15h16v15H48z" fill="#35405a"/></g>';
    return svgWrap(d, gradDef("sk", "#a8dcff", "#fff3d6"));
  }
  function sceneBibli() {
    var d = '<rect width="1600" height="1000" fill="#f6e6cb"/><rect y="800" width="1600" height="200" fill="#d9a877"/><rect y="792" width="1600" height="12" fill="#b98456"/>';
    [[60, 320], [540, 260], [1130, 420]].forEach(function (s, k) {
      var x = s[0], w = s[1];
      d += '<rect x="' + x + '" y="110" width="' + w + '" height="690" rx="10" fill="#b9814f"/><rect x="' + (x + 14) + '" y="124" width="' + (w - 28) + '" height="662" rx="6" fill="#8c5a33"/>';
      for (var r = 0; r < 5; r++) {
        d += bookRow(x + 22, 140 + r * 130, w - 44, 112, k * 5 + r + 1) + '<rect x="' + (x + 14) + '" y="' + (250 + r * 130) + '" width="' + (w - 28) + '" height="10" fill="#b9814f"/>';
      }
    });
    d += '<rect x="900" y="150" width="190" height="260" rx="10" fill="#cfe9fb" stroke="#fff" stroke-width="12"/><path d="M995 150V410M900 280H1090" stroke="#fff" stroke-width="8"/>';
    d += '<ellipse cx="1000" cy="900" rx="380" ry="64" fill="#ef9a8a"/><ellipse cx="1000" cy="900" rx="290" ry="44" fill="#f7c0b0"/>';
    d += '<g transform="translate(830 640)"><rect x="0" y="40" width="250" height="140" rx="40" fill="#4aa3df"/><rect x="-30" y="90" width="60" height="120" rx="26" fill="#3b8cc4"/><rect x="220" y="90" width="60" height="120" rx="26" fill="#3b8cc4"/><rect x="20" y="170" width="20" height="40" fill="#8a5a3a"/><rect x="210" y="170" width="20" height="40" fill="#8a5a3a"/></g>';
    d += '<g transform="translate(1230 560)"><rect x="-6" y="0" width="12" height="250" fill="#8a5a3a"/><path d="M-70 0L-40 -90H40L70 0z" fill="#ffd34d"/><circle cx="0" cy="40" r="0" fill="none"/></g><circle cx="1230" cy="600" r="150" fill="#ffe58a" opacity=".25"/>';
    d += '<g transform="translate(1500 760)"><path d="M-50 0h100l-14 90h-72z" fill="#e4572e"/><path d="M0 0q-70-60-30-140M0 0q10-90 60-120M0 0q-30-70 10-110" stroke="#3f9b4f" stroke-width="14" fill="none" stroke-linecap="round"/></g>';
    return svgWrap(d);
  }
  function sceneCuisine() {
    var d = '<rect width="1600" height="1000" fill="#e5f4ee"/>';
    for (var x = 0; x < 1600; x += 100) for (var y = 0; y < 640; y += 100) d += '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="92" height="92" rx="8" fill="#f4fbf8"/>';
    d += '<rect y="640" width="1600" height="360" fill="#f0d9b5"/><rect y="640" width="1600" height="26" fill="#d9b887"/>';
    d += '<rect x="560" y="120" width="320" height="300" rx="12" fill="#cfeafc" stroke="#fff" stroke-width="16"/><path d="M720 120V420M560 270H880" stroke="#fff" stroke-width="10"/><circle cx="640" cy="200" r="24" fill="#ffe27a"/>';
    d += '<rect x="80" y="130" width="400" height="22" rx="8" fill="#b9814f"/>';
    [[110, "#ef6f6c"], [190, "#ffd34d"], [270, "#6cc08a"], [350, "#4aa3df"]].forEach(function (j) { d += '<rect x="' + j[0] + '" y="70" width="58" height="62" rx="10" fill="' + j[1] + '"/><rect x="' + (j[0] + 6) + '" y="56" width="46" height="16" rx="5" fill="#fff"/>'; });
    d += '<g stroke="#9aa5b8" stroke-width="6"><path d="M1000 130V190M1100 130V210M1200 130V180M1300 130V220"/></g><circle cx="1000" cy="230" r="42" fill="#c4ccd9"/><circle cx="1100" cy="250" r="38" fill="#ef6f6c"/><circle cx="1200" cy="222" r="34" fill="#c4ccd9"/><circle cx="1300" cy="262" r="40" fill="#ffd34d"/>';
    d += '<rect x="0" y="560" width="1600" height="120" fill="#fff"/><rect x="0" y="676" width="1600" height="190" fill="#cfd8e6"/><rect x="40" y="690" width="380" height="150" rx="10" fill="#b9c4d6"/><rect x="460" y="690" width="380" height="150" rx="10" fill="#b9c4d6"/><rect x="880" y="690" width="380" height="150" rx="10" fill="#b9c4d6"/><g fill="#fff"><circle cx="230" cy="765" r="12"/><circle cx="650" cy="765" r="12"/><circle cx="1070" cy="765" r="12"/></g>';
    d += '<g transform="translate(180 470)"><path d="M-70 90h140l-14-100H-56z" fill="#ef6f6c"/><rect x="-84" y="82" width="168" height="16" rx="8" fill="#c94e4b"/><path d="M60 40q60-10 60 30" stroke="#c94e4b" stroke-width="12" fill="none" stroke-linecap="round"/></g>';
    d += '<g transform="translate(1010 490)"><ellipse cx="0" cy="80" rx="130" ry="22" fill="#fff"/><path d="M-130 80q0 70 130 70t130-70z" fill="#4aa3df"/><circle cx="-40" cy="50" r="30" fill="#ff6b6b"/><circle cx="20" cy="40" r="30" fill="#ffd34d"/><circle cx="70" cy="56" r="28" fill="#8fd694"/></g>';
    d += wallClock(1430, 260, 70);
    d += '<g transform="translate(1380 640)"><rect x="-60" y="-110" width="120" height="110" rx="14" fill="#8a96a8"/><rect x="-44" y="-96" width="88" height="40" rx="6" fill="#dcecf7"/><circle cx="-22" cy="-30" r="10" fill="#fff"/><circle cx="22" cy="-30" r="10" fill="#fff"/></g>';
    return svgWrap(d);
  }
  function sceneForet() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/><circle cx="1260" cy="200" r="110" fill="#fff6c8" opacity=".6"/><circle cx="1260" cy="200" r="66" fill="#ffe58a"/>';
    d += '<path d="M0 560Q300 440 640 540T1300 520T1600 540V1000H0z" fill="#b7e4c7"/>';
    [[90, 620, 1.5], [260, 600, 1.1], [420, 640, 1.7], [1180, 610, 1.4], [1350, 640, 1.8], [1500, 600, 1.2]].forEach(function (p) { d += pine(p[0], p[1], p[2]); });
    d += '<path d="M0 700Q400 600 800 690T1600 650V1000H0z" fill="#8fd694"/>';
    [[60, 820, 2], [220, 780, 1.6], [1400, 800, 2.1], [1530, 760, 1.5]].forEach(function (p) { d += pine(p[0], p[1], p[2]); });
    d += '<path d="M640 1000Q760 860 800 780T900 700Q930 690 960 700Q900 760 920 820T1060 1000z" fill="#f2dfb2"/>';
    d += '<g transform="translate(470 880)"><path d="M-40 0q0-50 40-50t40 50z" fill="#ef6f6c"/><circle cx="-14" cy="-24" r="6" fill="#fff"/><circle cx="14" cy="-30" r="5" fill="#fff"/><rect x="-9" y="0" width="18" height="34" rx="6" fill="#fff6e2"/></g>';
    d += '<g transform="translate(1180 930)"><path d="M-30 0q0-40 30-40t30 40z" fill="#ffd34d"/><rect x="-7" y="0" width="14" height="26" rx="5" fill="#fff6e2"/></g>';
    d += '<g stroke="#fff" opacity=".35" stroke-width="30"><path d="M1160 0L920 700M1280 0L1160 700M1020 0L700 700"/></g>';
    return svgWrap(d, gradDef("sk", "#d4f1de", "#fff6dc"));
  }
  function sceneLac() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/><circle cx="800" cy="470" r="170" fill="#ffe0a8" opacity=".6"/><circle cx="800" cy="470" r="104" fill="#ffc979"/>';
    d += cloud(300, 220, 1.3) + cloud(1280, 170, 1);
    d += '<path d="M0 560L220 380L380 500L600 330L860 520L1080 400L1320 540L1600 420V600H0z" fill="#cdbbe6"/><path d="M0 600L260 470L460 560L720 440L980 590L1240 480L1600 600V640H0z" fill="#b6a2d6"/>';
    d += '<rect y="600" width="1600" height="400" fill="url(#lk)"/>';
    d += '<g stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".6"><path d="M700 640H900M730 690H870M760 740H840"/></g>';
    d += '<g transform="translate(420 800)"><path d="M-120 0h240l-40 46H-80z" fill="#e4572e"/><path d="M0 -4V-140l70 136z" fill="#fff"/><path d="M-6 -4V-110L-60 -4z" fill="#ffe9a8"/></g>';
    d += '<path d="M0 900q300-70 600-20t1000-30V1000H0z" fill="#9fd9a8"/>';
    for (var i = 0; i < 9; i++) { var x = 1100 + i * 55; d += '<path d="M' + x + ' 960V' + (810 + (i * 17) % 40) + '" stroke="#5aa86a" stroke-width="10" stroke-linecap="round"/><ellipse cx="' + x + '" cy="' + (800 + (i * 17) % 40) + '" rx="10" ry="26" fill="#8a5a3a"/>'; }
    d += pine(140, 930, 1.3) + pine(260, 960, 1);
    return svgWrap(d, gradDef("sk", "#ffd2d8", "#fff0cf") + gradDef("lk", "#ffd9b0", "#a9c8ec"));
  }

  function sceneBoxe() {
    var d = '<rect width="1600" height="1000" fill="#f3e9df"/><rect y="520" width="1600" height="14" fill="#c94e4b"/><rect y="760" width="1600" height="240" fill="#d9b88a"/><rect y="754" width="1600" height="12" fill="#b9935f"/>';
    for (var i = 1; i < 5; i++) d += '<rect y="' + (760 + i * 48) + '" width="1600" height="3" fill="#c7a572"/>';
    d += '<rect x="660" y="90" width="280" height="180" rx="10" fill="#cfeafc" stroke="#fff" stroke-width="14"/><path d="M800 90V270M660 180H940" stroke="#fff" stroke-width="8"/>';
    d += wallClock(1180, 190, 70);
    d += '<g transform="translate(300 0)"><path d="M0 0V250" stroke="#8a96a8" stroke-width="8" stroke-dasharray="14 8"/><rect x="-62" y="240" width="124" height="320" rx="50" fill="#c94e4b"/><rect x="-62" y="360" width="124" height="22" fill="#a53f3c"/><rect x="-62" y="440" width="124" height="22" fill="#a53f3c"/></g>';
    d += '<g transform="translate(130 0)"><path d="M0 0V300" stroke="#8a96a8" stroke-width="8" stroke-dasharray="14 8"/><ellipse cx="0" cy="340" rx="40" ry="50" fill="#4aa3df"/></g>';
    d += '<g transform="translate(1440 130)">';
    [[0, "#ef6f6c"], [90, "#4aa3df"]].forEach(function (g) {
      d += '<g transform="translate(' + (g[0] - 60) + ' 0)"><path d="M0 -40V0" stroke="#8a96a8" stroke-width="6"/><rect x="-22" y="0" width="44" height="26" rx="8" fill="#fff"/><path d="M-34 26h68q16 20 6 56q-8 34-40 34t-40-34q-10-36 6-56z" fill="' + g[1] + '"/><ellipse cx="22" cy="76" rx="14" ry="22" fill="#fff" opacity=".35"/></g>';
    });
    d += '</g>';
    d += '<rect x="360" y="700" width="880" height="70" rx="10" fill="#4aa3df"/><rect x="360" y="760" width="880" height="12" fill="#2f7fb5"/>';
    d += '<path d="M400 700H1200L1120 590H480z" fill="#f6f6f2"/><path d="M400 700H1200" stroke="#cfd6e0" stroke-width="6"/>';
    [[400, 700, 1200, 700, 250], [480, 590, 1120, 590, 170]].forEach(function (p) { d += '<rect x="' + (p[0] - 12) + '" y="' + (p[1] - p[4]) + '" width="24" height="' + p[4] + '" rx="8" fill="#8a96a8"/><rect x="' + (p[2] - 12) + '" y="' + (p[3] - p[4]) + '" width="24" height="' + p[4] + '" rx="8" fill="#8a96a8"/>'; });
    d += '<g stroke-linecap="round" fill="none" stroke-width="12"><path d="M400 640H1200" stroke="#ef6f6c"/><path d="M400 570H1200" stroke="#fff"/><path d="M400 500H1200" stroke="#4aa3df"/></g>';
    d += '<g stroke-linecap="round" fill="none" stroke-width="8" opacity=".75"><path d="M480 560H1120" stroke="#ef6f6c"/><path d="M480 510H1120" stroke="#fff"/><path d="M480 460H1120" stroke="#4aa3df"/></g>';
    d += '<g fill="#8a5a3a"><rect x="120" y="870" width="260" height="22" rx="8"/><rect x="150" y="892" width="14" height="70"/><rect x="336" y="892" width="14" height="70"/></g><rect x="170" y="840" width="80" height="32" rx="12" fill="#ef6f6c"/><rect x="270" y="852" width="70" height="20" rx="8" fill="#fff"/>';
    d += '<circle cx="1330" cy="880" r="56" fill="#6a7384"/><circle cx="1330" cy="880" r="30" fill="#8a93a5"/><circle cx="1450" cy="900" r="38" fill="#ffd34d"/><path d="M1415 890q35 20 70 0" stroke="#fff" stroke-width="5" fill="none"/>';
    return svgWrap(d);
  }

  /* Fonds « esthétiques » (palettes douces, formes simples) */
  function sceneSoleil() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/>';
    d += '<circle cx="800" cy="600" r="470" fill="#ffd0bd" opacity=".28"/><circle cx="800" cy="600" r="350" fill="#ffc0a8" opacity=".4"/><circle cx="800" cy="600" r="240" fill="#ff9f84"/>';
    d += cloud(260, 220, 1.5) + cloud(1280, 170, 1.3) + cloud(1060, 380, 0.9) + cloud(420, 430, 0.8);
    d += '<g fill="none" stroke="#7a6aa6" stroke-width="5" stroke-linecap="round" opacity=".6"><path d="M610 300q16-18 32 0q16-18 32 0"/><path d="M700 250q12-14 24 0q12-14 24 0"/><path d="M930 330q14-16 28 0q14-16 28 0"/></g>';
    d += '<path d="M0 640Q300 540 620 640T1240 620T1600 600V1000H0z" fill="#f4a8b8" opacity=".9"/>';
    d += '<path d="M0 730Q380 640 760 730T1600 700V1000H0z" fill="#c9a0d6"/>';
    d += '<path d="M0 830Q420 750 860 830T1600 800V1000H0z" fill="#9a84c8"/>';
    d += '<path d="M0 920Q500 870 1000 925T1600 900V1000H0z" fill="#7a68b0"/>';
    return svgWrap(d, '<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfb0ee"/><stop offset=".55" stop-color="#f6c7d4"/><stop offset="1" stop-color="#ffdcc4"/></linearGradient>');
  }
  function leaf(x, y, r, s, c) {
    return '<g transform="translate(' + x + " " + y + ") rotate(" + r + ") scale(" + s + ')"><path d="M0 0C60-70 160-70 230 0C160 70 60 70 0 0z" fill="' + c + '"/><path d="M0 0H220" stroke="#fff" stroke-opacity=".45" stroke-width="5" fill="none"/></g>';
  }
  function sceneMatcha() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/>';
    d += '<circle cx="1220" cy="230" r="150" fill="#f4f7e4" opacity=".7"/><circle cx="1220" cy="230" r="100" fill="#fbfdf0"/>';
    d += leaf(-20, 110, 20, 1.6, "#8fb27a") + leaf(10, 260, 50, 1.3, "#a6c490") + leaf(-40, 420, 30, 1.1, "#7ea46a");
    d += leaf(1640, 760, 200, 1.7, "#8fb27a") + leaf(1620, 600, 230, 1.3, "#a6c490") + leaf(1650, 900, 170, 1.2, "#7ea46a");
    d += '<path d="M0 860Q400 790 820 850T1600 830V1000H0z" fill="#c4d8b0"/><path d="M0 930Q500 890 1000 935T1600 915V1000H0z" fill="#a9c394"/>';
    d += '<ellipse cx="260" cy="900" rx="130" ry="22" fill="#6d8a5c" opacity=".35"/><path d="M150 810h220q-8 90-110 100q-102-10-110-100z" fill="#f5efe0"/><ellipse cx="260" cy="812" rx="110" ry="16" fill="#9cc07a"/><ellipse cx="260" cy="812" rx="92" ry="10" fill="#b4d28f"/>';
    d += '<g stroke="#b79a6a" stroke-width="5" stroke-linecap="round"><path d="M470 905l70-42"/><path d="M470 905l86-24"/></g>';
    return svgWrap(d, gradDef("sk", "#eaf1d6", "#bfd3a9"));
  }
  function arch(x, y, w, h, c) {
    return '<path d="M' + x + " " + y + "v-" + (h - w / 2) + "a" + (w / 2) + " " + (w / 2) + " 0 0 1 " + w + " 0v" + (h - w / 2) + 'z" fill="' + c + '"/>';
  }
  function sceneBoho() {
    var d = '<rect width="1600" height="1000" fill="#f3e6d6"/><rect y="800" width="1600" height="200" fill="#e7d3bb"/>';
    var cs = ["#d79f86", "#e6bda3", "#efd3bb", "#f7e7d5"];
    [[110, 800, 360, 620], [1130, 800, 360, 620]].forEach(function (a) {
      for (var i = 0; i < 4; i++) { var inset = i * 45; d += arch(a[0] + inset, a[1], a[2] - inset * 2, a[3] - inset * 1.3, cs[i]); }
    });
    d += '<g fill="none" stroke="#c8a77f" stroke-width="5" stroke-linecap="round">';
    [[1440, 800, 1470, 560], [1470, 800, 1520, 540], [1500, 800, 1540, 600], [1410, 800, 1400, 580], [1380, 800, 1340, 610]].forEach(function (s) { d += '<path d="M' + s[0] + " " + s[1] + "Q" + (s[0] + (s[2] - s[0]) * 0.2) + " " + (s[1] - 120) + " " + s[2] + " " + s[3] + '"/>'; });
    d += '</g><g fill="#e3cfae" opacity=".9">';
    [[1470, 560], [1520, 540], [1540, 600], [1400, 580], [1340, 610]].forEach(function (s) { d += '<ellipse cx="' + s[0] + '" cy="' + s[1] + '" rx="22" ry="58" transform="rotate(' + ((s[0] - 1440) / 3) + " " + s[0] + " " + s[1] + ')"/>'; });
    d += '</g><path d="M1360 800h140l-14 90h-112z" fill="#c98a6b"/>';
    d += '<path d="M270 800h70l-8 60h-54z" fill="#b97b5c"/><g fill="#8fa27a"><ellipse cx="305" cy="760" rx="16" ry="44" transform="rotate(-18 305 760)"/><ellipse cx="305" cy="750" rx="16" ry="48"/><ellipse cx="305" cy="760" rx="16" ry="44" transform="rotate(18 305 760)"/></g>';
    return svgWrap(d);
  }
  function sceneNuageRose() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/><mask id="mk"><rect width="1600" height="1000" fill="#fff"/><circle cx="1130" cy="200" r="92" fill="#000"/></mask>';
    d += '<circle cx="1090" cy="220" r="120" fill="#fff3d4" mask="url(#mk)"/>';
    var st = [[300, 140], [520, 260], [700, 110], [980, 300], [1300, 120], [1440, 330], [180, 380], [860, 190], [1210, 410]];
    st.forEach(function (s, i) { d += '<path d="M' + s[0] + " " + (s[1] - 16) + "l4 12 12 4-12 4-4 12-4-12-12-4 12-4z\" fill=\"#fff\" opacity=\"" + (0.7 + (i % 3) * 0.1) + '"/>'; });
    d += cloud(300, 640, 2.4) + cloud(1300, 600, 2.1) + cloud(800, 760, 3) + cloud(120, 860, 2.2) + cloud(1480, 880, 2.4);
    d += '<path d="M0 900Q400 840 800 900T1600 880V1000H0z" fill="#fff" opacity=".85"/>';
    return svgWrap(d, '<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5c4dc"/><stop offset=".6" stop-color="#fbd7e5"/><stop offset="1" stop-color="#ffe9ef"/></linearGradient>');
  }
  function sceneCahier() {
    var d = '<rect width="1600" height="1000" fill="#f8f2e4"/><rect width="1600" height="1000" fill="url(#dots)"/>';
    d += '<g transform="rotate(-6 200 150)"><rect x="40" y="110" width="330" height="62" fill="#f4b6c2" opacity=".85"/><g fill="#fff" opacity=".6"><circle cx="90" cy="141" r="6"/><circle cx="150" cy="141" r="6"/><circle cx="210" cy="141" r="6"/><circle cx="270" cy="141" r="6"/><circle cx="330" cy="141" r="6"/></g></g>';
    d += '<g transform="rotate(5 1400 130)"><rect x="1230" y="100" width="340" height="62" fill="#b7d8c3" opacity=".9"/><path d="M1230 100l340 62M1230 162l340-62" stroke="#fff" stroke-opacity=".35" stroke-width="3"/></g>';
    d += '<g transform="rotate(-4 1380 760)"><rect x="1250" y="640" width="250" height="250" fill="#00000012" transform="translate(8 10)"/><rect x="1250" y="640" width="250" height="250" fill="#ffe28a"/><g stroke="#c9ab4a" stroke-width="4" stroke-linecap="round"><path d="M1285 700h150"/><path d="M1285 745h120"/><path d="M1285 790h150"/></g></g>';
    d += '<g transform="rotate(-24 300 800)"><rect x="90" y="780" width="420" height="40" rx="6" fill="#f2c14e"/><path d="M510 780l60 20-60 20z" fill="#f3d9ae"/><path d="M552 794l18 6-18 6z" fill="#3b3b3b"/><rect x="90" y="780" width="40" height="40" rx="6" fill="#e58a8a"/></g>';
    d += '<g transform="translate(160 330)"><g fill="#f0a4c0">';
    for (var i = 0; i < 5; i++) { d += '<ellipse cx="0" cy="-34" rx="22" ry="34" transform="rotate(' + (i * 72) + ')"/>'; }
    d += '</g><circle r="15" fill="#f6d36b"/><path d="M0 50V230" stroke="#79a36a" stroke-width="7"/><path d="M0 150q-60-30-72-10q22 36 72 10z" fill="#8fb87e"/></g>';
    d += '<circle cx="1180" cy="880" r="70" fill="none" stroke="#b58863" stroke-width="10" opacity=".25"/>';
    return svgWrap(d, '<pattern id="dots" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="2.2" fill="#c9bda4"/></pattern>');
  }
  function sceneAurore() {
    var d = '<rect width="1600" height="1000" fill="url(#sk)"/>';
    for (var i = 0; i < 50; i++) { d += '<circle cx="' + ((i * 277 + 53) % 1600) + '" cy="' + ((i * 89 + 20) % 520) + '" r="' + (1.5 + (i % 3)) + '" fill="#fff" opacity="' + (0.6 + (i % 3) * 0.12).toFixed(2) + '"/>'; }
    d += '<g filter="url(#bl)" fill="none" stroke-linecap="round">';
    d += '<path d="M-50 330Q300 120 650 300T1300 220T1700 330" stroke="#8fe3c0" stroke-width="130" opacity=".55"/>';
    d += '<path d="M-50 430Q380 230 760 400T1450 330T1700 420" stroke="#c6a8f2" stroke-width="110" opacity=".5"/>';
    d += '<path d="M-50 240Q250 80 600 200T1250 120T1700 230" stroke="#a8e6f2" stroke-width="80" opacity=".5"/></g>';
    d += '<path d="M0 740Q320 640 640 730T1280 700T1600 720V1000H0z" fill="#e9f1fb"/><path d="M0 840Q420 760 860 840T1600 800V1000H0z" fill="#d3e1f3"/><path d="M0 930Q500 890 1000 935T1600 915V1000H0z" fill="#bccfe9"/>';
    [[140, 790, 1.2], [260, 810, 0.9], [1330, 780, 1.3], [1460, 810, 1], [1210, 820, 0.8]].forEach(function (t) {
      d += '<g transform="translate(' + t[0] + " " + t[1] + ") scale(" + t[2] + ')"><path d="M0-170l55 100h-30l50 80h-40l55 90H-95l55-90h-40l50-80h-30z" fill="#7fa5a0"/><path d="M0-170l55 100h-30l50 80h-40l55 90" fill="#fff" opacity=".35"/><rect x="-9" y="10" width="18" height="40" fill="#8a6f5a"/></g>';
    });
    return svgWrap(d, gradDef("sk", "#cfe5fb", "#ece0fb") + '<filter id="bl" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="28"/></filter>');
  }

  var SCENES = [
    { id: "soleil", name: "Soleil pastel", draw: sceneSoleil },
    { id: "matcha", name: "Matcha", draw: sceneMatcha },
    { id: "boho", name: "Boho", draw: sceneBoho },
    { id: "nuagerose", name: "Nuage rose", draw: sceneNuageRose },
    { id: "cahier", name: "Cahier", draw: sceneCahier },
    { id: "aurore", name: "Aurore", draw: sceneAurore },
    { id: "classe", name: "Classe", draw: sceneClasse },
    { id: "vacances", name: "Vacances", draw: sceneVacances },
    { id: "montagne", name: "Montagne", draw: sceneMontagne },
    { id: "jardin", name: "Jardin", draw: sceneJardin },
    { id: "ville", name: "Ville", draw: sceneVille },
    { id: "nuit", name: "Ville de nuit", draw: sceneNuit },
    { id: "noel", name: "Noël", draw: sceneNoel },
    { id: "salle", name: "Salle de sport", draw: sceneSalle },
    { id: "piste", name: "Piste", draw: scenePiste },
    { id: "bibli", name: "Bibliothèque", draw: sceneBibli },
    { id: "cuisine", name: "Cuisine", draw: sceneCuisine },
    { id: "foret", name: "Forêt", draw: sceneForet },
    { id: "lac", name: "Lac", draw: sceneLac },
    { id: "boxe", name: "Salle de boxe", draw: sceneBoxe }
  ];
  var COLORS = [
    ["Sombre", null], ["Citron", "#fff3c4"], ["Corail", "#ffd6cc"], ["Rose", "#ffdcea"], ["Lavande", "#e4dcff"], ["Ciel", "#d3ebff"],
    ["Menthe", "#d0f3e4"], ["Pistache", "#e0f4bf"], ["Pêche", "#ffe4bd"], ["Aqua", "#c9eef2"], ["Lilas", "#f1d9f7"], ["Sable", "#f6e8cf"],
    ["Matcha", "#dde8c9"], ["Beige", "#efe4d4"], ["Rose poudré", "#f4d8de"], ["Bleu brume", "#dae5ef"]
  ];
  var sceneUris = {}, scenePUris = {};
  /* Couleur moyenne de chaque décor : la fenêtre flottante n'affiche pas le dessin, seulement cette teinte, avec le texte foncé qui va avec */
  var SCENE_AVG = { classe: "#cbc6a8", vacances: "#bbd8cb", montagne: "#aed1cf", jardin: "#cbe8ce", ville: "#e9d5d5", salle: "#e0dedd", piste: "#c3c1ba", bibli: "#c5a789", cuisine: "#e3e6e3", nuit: "#b6bfe0", noel: "#e1ecf8", foret: "#abd7b1", lac: "#ddcec7", boxe: "#dfd1c4", soleil: "#f2c6d2", matcha: "#d3e2c0", boho: "#f0ddc9", nuagerose: "#fad5e3", cahier: "#f4ecdc", aurore: "#dfe6fa" };
  var imgAvg = "";
  function imageAverage(uri) {
    imgAvg = "";
    try {
      var im = new Image();
      im.onload = function () {
        try {
          var c = document.createElement("canvas"); c.width = 16; c.height = 16;
          var x = c.getContext("2d"); x.drawImage(im, 0, 0, 16, 16);
          var d = x.getImageData(0, 0, 16, 16).data, r = 0, g = 0, b = 0, n = d.length / 4, k;
          for (k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; b += d[k + 2]; }
          /* éclaircie de moitié : le texte est foncé sur un fond image */
          function h(v) { v = Math.round((v / n + 255) / 2); return (v < 16 ? "0" : "") + v.toString(16); }
          imgAvg = "#" + h(r) + h(g) + h(b);
        } catch (e) {}
      };
      im.src = uri;
    } catch (e) {}
  }
  function pipBgColor() {
    if (bg.type === "scene") return SCENE_AVG[bg.value] || "#dfe6ee";
    if (bg.type === "image") return imgAvg || "#dfe6ee";
    return "";
  }
  /* Version « téléphone » (portrait) : le décor est placé en bas et sa bande du haut est étirée pour remplir le ciel ou le mur,
     ce qui montre le dessin en entier au lieu d'une simple bande centrale. */
  function scenePUri(id) {
    if (!scenePUris[id]) {
      var sc = SCENES.filter(function (x) { return x.id === id; })[0];
      if (!sc) return "";
      var svg = sc.draw(), W = 900, H = 1600, SH = Math.round(W * 1000 / 1600), top = H - SH;
      var strip = svg.replace('viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"', 'x="0" y="0" width="' + W + '" height="' + (top + 2) + '" viewBox="0 0 1600 24" preserveAspectRatio="none"');
      var main = svg.replace('viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"', 'x="0" y="' + top + '" width="' + W + '" height="' + SH + '" viewBox="0 0 1600 1000"');
      var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMax slice">' + strip + main + "</svg>";
      scenePUris[id] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(out);
    }
    return scenePUris[id];
  }
  function sceneUri(id) {
    if (!sceneUris[id]) {
      var s = SCENES.filter(function (x) { return x.id === id; })[0];
      if (!s) return "";
      sceneUris[id] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.draw());
    }
    return sceneUris[id];
  }

  var bg = { type: "dark", value: "" };
  try {
    var savedBg = JSON.parse(load(KEY_BG) || "null");
    if (savedBg && savedBg.type) bg = savedBg;
  } catch (e) {}
  if (bg.type === "image" && !userImage) bg = { type: "dark", value: "" };
  /* Page « minuteur esthétique » : un décor est proposé d'emblée (sans écraser le choix déjà fait), et #nom change de décor */
  var fondAttr = document.body.getAttribute("data-fond");
  function hashFond() { var h = location.hash.slice(1); return SCENES.some(function (x) { return x.id === h; }) ? h : ""; }
  if (fondAttr && bg.type === "dark") bg = { type: "scene", value: fondAttr };
  if (fondAttr && hashFond()) bg = { type: "scene", value: hashFond() };
  if (fondAttr) window.addEventListener("hashchange", function () { if (hashFond()) { bg = { type: "scene", value: hashFond() }; applyBg(); } });

  function say(t) { bgMsg.textContent = t || ""; }

  function applyBg() {
    var b = document.body;
    b.classList.remove("tone-light", "has-image");
    b.style.removeProperty("--bg");
    b.style.removeProperty("--bg-image"); b.style.removeProperty("--bg-image-p");
    if (bg.type === "color" && bg.value) {
      b.style.setProperty("--bg", bg.value);
      b.classList.add("tone-light");
    } else if (bg.type === "scene" && sceneUri(bg.value)) {
      b.style.setProperty("--bg-image", 'url("' + sceneUri(bg.value) + '")');
      b.style.setProperty("--bg-image-p", 'url("' + scenePUri(bg.value) + '")');
      b.classList.add("tone-light", "has-image");
    } else if (bg.type === "image" && userImage) {
      b.style.setProperty("--bg-image", 'url("' + userImage + '")');
      imageAverage(userImage);
      b.classList.add("tone-light", "has-image");
    } else {
      bg = { type: "dark", value: "" };
    }
    swatchesEl.querySelectorAll(".swatch").forEach(function (s) {
      var v = s.getAttribute("data-v");
      s.setAttribute("aria-pressed", String((bg.type === "dark" && v === "") || (bg.type === "color" && v === bg.value)));
    });
    scenesEl.querySelectorAll(".tile[data-id]").forEach(function (t) {
      t.setAttribute("aria-pressed", String(bg.type === "scene" && t.getAttribute("data-id") === bg.value));
    });
    bgClear.hidden = !userImage;
    bgUse.hidden = !userImage || bg.type === "image";
    bgUpload.textContent = userImage ? "Changer mon image" : "Importer une image";
  }
  function setBg(next) {
    bg = next;
    if (!storeOk(KEY_BG, JSON.stringify(bg))) { /* le fond marche quand même, sans être mémorisé */ }
    applyBg();
  }

  COLORS.forEach(function (c) {
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "swatch";
    btn.title = c[0]; btn.setAttribute("aria-label", "Fond " + c[0].toLowerCase());
    btn.setAttribute("data-v", c[1] || "");
    btn.style.background = c[1] || "#0e1013";
    btn.addEventListener("click", function () {
      say("");
      setBg(c[1] ? { type: "color", value: c[1] } : { type: "dark", value: "" });
    });
    swatchesEl.appendChild(btn);
  });

  SCENES.forEach(function (s) {
    var t = document.createElement("button");
    t.type = "button"; t.className = "tile"; t.setAttribute("data-id", s.id);
    t.style.backgroundImage = 'url("' + sceneUri(s.id) + '")';
    t.setAttribute("aria-label", "Dessin " + s.name.toLowerCase());
    var l = document.createElement("span"); l.textContent = s.name; t.appendChild(l);
    t.addEventListener("click", function () { say(""); setBg({ type: "scene", value: s.id }); });
    scenesEl.appendChild(t);
  });

  /* Changer de fond sans ouvrir le menu : double clic (ou double toucher) sur le fond, ou touche B (Maj + B : le précédent) */
  var bgToast = null, bgToastT = 0;
  function bgList() {
    var l = [{ type: "dark", value: "", n: "Sombre" }];
    COLORS.forEach(function (c) { if (c[1]) l.push({ type: "color", value: c[1], n: c[0] }); });
    SCENES.forEach(function (x) { l.push({ type: "scene", value: x.id, n: x.name }); });
    if (userImage) l.push({ type: "image", value: "", n: "Mon image" });
    return l;
  }
  function bgStep(dir) {
    if (live.viewer) return;
    var l = bgList(), i = -1;
    l.forEach(function (x, k) { if (x.type === bg.type && x.value === bg.value) i = k; });
    var nx = l[(i + dir + l.length) % l.length];
    setBg({ type: nx.type, value: nx.value });
    if (!bgToast) { bgToast = document.createElement("div"); bgToast.className = "bg-toast"; bgToast.setAttribute("role", "status"); document.body.appendChild(bgToast); }
    bgToast.textContent = "Fond : " + nx.n; bgToast.classList.add("show");
    clearTimeout(bgToastT); bgToastT = setTimeout(function () { bgToast.classList.remove("show"); }, 1400);
  }
  var lastTap = { t: 0, x: 0, y: 0 };
  document.addEventListener("pointerup", function (e) {
    if (e.button > 0 || document.body.classList.contains("nav-open")) return;
    if (e.target.closest && e.target.closest(".dial, button, input, select, textarea, a, label, summary, details, dialog, nav, .info, .foot, .setup, .controls, .endrow, .laps, .adv-bar, .logged, .phone-line, .endtime")) { lastTap.t = 0; return; }
    var now = Date.now();
    if (now - lastTap.t < 380 && Math.abs(e.clientX - lastTap.x) < 40 && Math.abs(e.clientY - lastTap.y) < 40) { lastTap.t = 0; bgStep(1); }
    else lastTap = { t: now, x: e.clientX, y: e.clientY };
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key !== "b" && e.key !== "B") || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    if ($("setMenu") && $("setMenu").open) return;
    bgStep(e.shiftKey ? -1 : 1);
  });

  bgUse = document.createElement("button");
  bgUse.type = "button"; bgUse.className = "chip"; bgUse.textContent = "Utiliser mon image"; bgUse.hidden = true;
  bgUse.addEventListener("click", function () { say(""); setBg({ type: "image", value: "" }); });
  bgUpload.parentNode.insertBefore(bgUse, bgClear);

  bgUpload.addEventListener("click", function () { bgFile.click(); });
  bgClear.addEventListener("click", function () {
    userImage = "";
    try { localStorage.removeItem(KEY_IMG); } catch (e) {}
    say("");
    setBg({ type: "dark", value: "" });
  });
  bgFile.addEventListener("change", function () {
    var f = bgFile.files && bgFile.files[0];
    bgFile.value = "";
    if (!f) return;
    if (!/^image\//.test(f.type)) { say("Ce fichier n'est pas une image."); return; }
    if (f.size > 20 * 1024 * 1024) { say("Image trop lourde (20 Mo maximum)."); return; }
    var reader = new FileReader();
    reader.onerror = function () { say("Impossible de lire ce fichier."); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { say("Image illisible."); };
      img.onload = function () {
        var w0 = img.naturalWidth || 1600, h0 = img.naturalHeight || 1000;
        var k = Math.min(1, 1920 / Math.max(w0, h0));
        var c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
        try {
          var x = c.getContext("2d");
          x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height);
          x.drawImage(img, 0, 0, c.width, c.height);
          userImage = c.toDataURL("image/jpeg", 0.85);
        } catch (e) { say("Impossible de traiter cette image."); return; }
        say(storeOk(KEY_IMG, userImage) ? "" : "Image appliquée, mais trop lourde pour être gardée après fermeture.");
        setBg({ type: "image", value: "" });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  });

  applyBg();

  /* ----- Styles du minuteur : anneau, traits, horloge, chiffres ----- */
  var SVGNS = "http://www.w3.org/2000/svg";
  function mk(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]); }
    return e;
  }
  function rot(el, deg) { el.setAttribute("transform", "rotate(" + deg.toFixed(2) + " 100 100)"); }

  var tickEls = [], lastLit = -1, clockTimer = null;
  (function buildTicks() {
    var tg = $("ticksG"), cg = $("clockTicks"), i, big;
    for (i = 0; i < 60; i++) {
      big = i % 5 === 0;
      var t = mk("line", { "class": "tick", x1: 100, y1: 7, x2: 100, y2: big ? 27 : 21, "stroke-width": big ? 3.4 : 2.4, transform: "rotate(" + (i * 6) + " 100 100)" });
      tg.appendChild(t);
      tickEls.push(t);
      cg.appendChild(mk("line", { "class": big ? "ct big" : "ct", x1: 100, y1: 5, x2: 100, y2: big ? 18 : 11, "stroke-width": big ? 2.6 : 1.3, transform: "rotate(" + (i * 6) + " 100 100)" }));
    }
  })();

  // Traits : 60 traits qui s'éteignent un à un, dans le sens de l'horloge.
  function renderTicks(ratio) {
    var lit = ratio > 0 ? Math.ceil(ratio * 60 - 1e-9) : 0;
    if (lit === lastLit) return;
    lastLit = lit;
    for (var i = 0; i < 60; i++) tickEls[i].classList.toggle("on", i < lit);
  }

  // Horloge : vraie heure avec ses aiguilles et un trait rouge à l'heure de fin, écrite sous le cadran.
  var handOn = true;
  try { handOn = localStorage.getItem("minuteur-aiguille") !== "0"; } catch (e) {}
  function applyHand() { if (typeof sHand !== "undefined" && sHand) sHand.style.display = handOn ? "" : "none"; var o = $("handOpt"); if (o) o.checked = handOn; }
  var hHand = $("hHand"), mHand = $("mHand"), sHand = $("sHand"), endTick = $("endTick"), endTimeEl = $("endTimeEl");
  function renderClock() {
    if (sw.on) { swClockHands(swElapsed()); return; }
    var now = new Date(), nowMs = now.getTime();
    var s = now.getSeconds(), m = now.getMinutes(), h = now.getHours() % 12;
    rot(sHand, s * 6); applyHand();
    rot(mHand, (m + s / 60) * 6);
    rot(hHand, (h + m / 60) * 30);
    if (hr.on) return;
    // En cours ou terminé : l'heure de fin est fixe. À l'arrêt ou en pause : l'heure de fin si on démarrait maintenant.
    var end = new Date((state === "running" || state === "done") ? endAt : nowMs + remaining);
    var um = state === "idle" && untilStr ? /^(\d+)h(\d+)$/.exec(untilStr) : null;
    if (um) { end = new Date(); end.setHours(+um[1], +um[2], 0, 0); }   // heure choisie : on l'affiche telle quelle
    rot(endTick, (end.getMinutes() + end.getSeconds() / 60) * 6);
    endTimeEl.textContent = state === "done" ? "Terminé" : (total === 0 ? "" : "Fin à " + pad(end.getHours()) + ":" + pad(end.getMinutes()));
  }

  var STYLE_ICON = {
    ring: '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="none" stroke-width="3.5" style="stroke:var(--line)"/><circle cx="24" cy="24" r="18" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="72 113" transform="rotate(-90 24 24)" style="stroke:var(--accent)"/></svg>',
    ticks: (function () {
      var o = "";
      for (var i = 0; i < 24; i++) {
        o += '<line x1="24" y1="4" x2="24" y2="10" stroke-width="2.4" stroke-linecap="round" transform="rotate(' + (i * 15) + ' 24 24)" style="stroke:var(' + (i < 15 ? "--accent" : "--line") + ')"/>';
      }
      return '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">' + o + "</svg>";
    })(),
    clock: '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="none" stroke-width="2" style="stroke:var(--muted)"/><line x1="24" y1="5" x2="24" y2="12" stroke="#e5484d" stroke-width="3.4" stroke-linecap="round" transform="rotate(130 24 24)"/><line x1="24" y1="24" x2="24" y2="15" stroke-width="3" stroke-linecap="round" transform="rotate(205 24 24)" style="stroke:var(--fg)"/><line x1="24" y1="24" x2="24" y2="9" stroke-width="2.4" stroke-linecap="round" transform="rotate(60 24 24)" style="stroke:var(--fg)"/><circle cx="24" cy="24" r="2.2" style="fill:var(--fg)"/></svg>',
    flip: '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><g style="fill:var(--fg)"><rect x="5" y="11" width="17" height="26" rx="3" opacity="0.2"/><rect x="26" y="11" width="17" height="26" rx="3" opacity="0.2"/></g><g style="fill:var(--bg)"><rect x="5" y="23.2" width="17" height="1.6"/><rect x="26" y="23.2" width="17" height="1.6"/></g><text x="13.5" y="30" text-anchor="middle" font-size="16" font-weight="700" font-family="system-ui, sans-serif" style="fill:var(--fg)">9</text><text x="34.5" y="30" text-anchor="middle" font-size="16" font-weight="700" font-family="system-ui, sans-serif" style="fill:var(--fg)">0</text></svg>',
    words: '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true" fill="currentColor"><g style="fill:var(--fg)">' + (function () { var o = "", r, c, on = { "0,0": 1, "0,1": 1, "0,3": 1, "0,4": 1, "0,5": 1, "2,0": 1, "2,1": 1, "2,2": 1, "2,3": 1 }; for (r = 0; r < 5; r++) for (c = 0; c < 6; c++) o += '<rect x="' + (6 + c * 6.6) + '" y="' + (9 + r * 6.6) + '" width="4" height="4" rx="1" opacity="' + (on[r + "," + c] ? 1 : 0.2) + '"/>'; return o; })() + '</g></svg>',
    enlum: '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><text x="24" y="32" text-anchor="middle" font-size="26" font-family="Enluminure, Georgia, serif" style="fill:var(--fg)">5:30</text></svg>',
    digits: '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><text x="24" y="31" text-anchor="middle" font-size="19" font-weight="300" font-family="system-ui, sans-serif" style="fill:var(--fg)">5:00</text></svg>'
  };
  var STYLES = [["ring", "Anneau"], ["ticks", "Traits"], ["clock", "Horloge"], ["digits", "Chiffres"], ["words", "Mots"], ["flip", "Flip"], ["enlum", "Enluminure"]];
  var stylesEl = $("styles"), look = "ring";

  function setLook(id, save) {
    look = id;
    if (id !== "clock" && endMode) setEndMode(false);
    document.body.setAttribute("data-style", id);
    if (save) store(cd.on ? "minuteur-style-compte" : hr.on ? "minuteur-style-horloge" : "minuteur-style", id);
    stylesEl.querySelectorAll(".style-opt").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-id") === id));
    });
    clearInterval(clockTimer);
    clockTimer = id === "clock" ? setInterval(renderClock, 250) : null;
    lastLit = -1;
    render();
  }
  STYLES.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "style-opt"; b.setAttribute("data-id", s[0]); b.setAttribute("aria-pressed", "false");
    b.innerHTML = STYLE_ICON[s[0]];   // dessins fixes écrits plus haut, aucun texte venant de l'utilisateur
    var l = document.createElement("span"); l.textContent = s[1]; b.appendChild(l);
    b.addEventListener("click", function () { setLook(s[0], true); });
    stylesEl.appendChild(b);
  });
  var savedLook = load("minuteur-style");
  setLook(STYLES.some(function (s) { return s[0] === savedLook && s[0] !== "words"; }) ? savedLook : "ring", false);
  if (adv.on && look === "clock") setLook("ring", false);
  try { if (sessionStorage.getItem("minuteur-menu")) { sessionStorage.removeItem("minuteur-menu"); setNav(true); } } catch (e) {}
  if (/^#chronometre$/i.test(location.hash) || document.body.getAttribute("data-start") === "chrono") swSet(true);
  else if (document.body.getAttribute("data-start") === "cdate" || cdFromHash) { cd.on = true; hrSet(true); }
  else if (/^#horloge$/i.test(location.hash) || document.body.getAttribute("data-start") === "horloge") hrSet(true);   // lien direct / page « horloge »

  /* ===== Minuteur partagé en direct : l'organisateur envoie l'état de son minuteur, les autres l'affichent (lecture seule) ===== */
  function liveLib(cb) {
    if (window.MinuteurLink) { cb(); return; }
    var sc = document.createElement("script"); sc.src = APP_SRC.replace(/[^\/]*$/, "") + "link.js"; sc.onload = cb;
    sc.onerror = function () { liveSay("Impossible de charger la fonction. Vérifiez votre connexion."); };
    document.head.appendChild(sc);
  }
  function liveStack() {   // une seule pile en haut de l'écran : rien ne peut se superposer
    var st = document.getElementById("liveStack");
    if (!st) {
      st = document.createElement("div"); st.id = "liveStack"; st.className = "live-stack"; document.body.appendChild(st);
      var fit = function () { var h = st.offsetHeight ? Math.ceil(st.getBoundingClientRect().bottom) + 6 : 0; document.documentElement.style.setProperty("--live-h", h + "px"); };
      if (window.ResizeObserver) new ResizeObserver(fit).observe(st);
      window.addEventListener("resize", fit);
    }
    return st;
  }
  function liveQr(url, title) {   // code QR du lien partagé
    focusLibs(function () {
      var dlg = document.getElementById("qrDlg");
      if (!dlg) {
        dlg = document.createElement("dialog"); dlg.id = "qrDlg"; dlg.className = "focus-dlg"; dlg.setAttribute("aria-labelledby", "qrTitle");
        dlg.innerHTML = '<h2 id="qrTitle"></h2><p>Scannez ce code avec un téléphone pour ouvrir le lien.</p><div class="f-qr"><canvas width="10" height="10" aria-label="Code QR du lien"></canvas></div><div class="f-link"><input type="text" readonly aria-label="Lien"><button type="button" class="chip f-copy">Copier</button></div><p class="f-msg" role="status"></p><div class="f-actions"><button type="button" class="btn f-close">Fermer</button></div>';
        document.body.appendChild(dlg);
        dlg.querySelector(".f-close").addEventListener("click", function () { dlg.close ? dlg.close() : dlg.removeAttribute("open"); });
        dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close && dlg.close(); });
        dlg.querySelector(".f-copy").addEventListener("click", function () {
          var inp = dlg.querySelector("input"), m = dlg.querySelector(".f-msg");
          try { navigator.clipboard.writeText(inp.value).then(function () { m.textContent = "Lien copié."; }, function () { inp.select(); m.textContent = "Sélectionné : copiez-le (Ctrl+C)."; }); } catch (e) { inp.select(); m.textContent = "Sélectionné : copiez-le (Ctrl+C)."; }
        });
      }
      dlg.querySelector("h2").textContent = title || "Code QR";
      dlg.querySelector("input").value = url; dlg.querySelector(".f-msg").textContent = "";
      try { QR.draw(dlg.querySelector("canvas"), url, { scale: 6, ecl: "M" }); } catch (e) { dlg.querySelector(".f-msg").textContent = "Impossible de créer le code."; }
      if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } }
    });
  }
  function liveSay(t) {
    if (live.bar) { live.bar.textContent = t; return; }
    if (!live.toast) { live.toast = document.createElement("div"); live.toast.className = "live-host toast"; live.toast.setAttribute("role", "status"); liveStack().appendChild(live.toast); }
    clearTimeout(live.tt); live.toast.textContent = t; live.toast.hidden = !t;
    if (t) live.tt = setTimeout(function () { live.toast.hidden = true; }, 3500);
  }
  function liveSync(force) {
    if (!live.host || !window.MinuteurLink || hr.on) return;
    var o, k;
    if (sw.on) {
      o = { f: "lv", k: "sw", s: sw.state, el: Math.round(swElapsed()), laps: sw.laps.slice(0, 30), cs: swOpt.cs, t: Date.now() };
      k = "sw|" + o.s + "|" + (o.s === "running" ? Math.round((sw.t0 - sw.acc) / 1000) : o.el) + "|" + sw.laps.length;
    } else {
      var run = state === "running";
      o = { f: "lv", k: "tm", s: state, total: total, rem: run ? Math.max(0, endAt - Date.now()) : remaining, lab: titleEl.value.trim(), t: Date.now() };
      k = "tm|" + o.s + "|" + o.total + "|" + (run ? Math.round(endAt / 1000) : o.rem) + "|" + o.lab;
    }
    if (!force && k === live.key) return;
    live.key = k; MinuteurLink.send(live.topic, o, liveErr);
    try { sessionStorage.setItem("minuteur-direct", JSON.stringify({ topic: live.topic, stats: !!live.shareStats, o: o })); } catch (e) {}
  }
  function liveErr(code) {
    if (!live.host) return;
    live.fail = true;
    var t = code === 429 ? "Partage en pause : limite d'envois du service atteinte, réessayez plus tard." : "Partage interrompu : connexion au service impossible.";
    if (live.chip) { live.chip.hidden = false; liveFill(live.chipTxt, [t]); } liveSay(t);
  }
  function liveTally() {
    var now = Date.now(), t = { n: 0, w: 0, am: 0, ad: 0, ps: 0, pu: 0 }, k, v;
    for (k in live.seen) {
      v = live.seen[k];
      if (now - v.t > 300000) { delete live.seen[k]; continue; }
      t.n++;
      if (v.st === "p") t.ps++;                       // téléphone lié, écran éteint : posé
      else if (v.st === "u") t.pu++;                  // téléphone lié, écran allumé sur la page du minuteur
      else if (v.st === "h") { if (v.dv === "m") t.am++; else t.ad++; }
      else t.w++;                                      // page visible : regarde le minuteur
    }
    return t;
  }
  function liveStatLines(t) {
    function pl(n, one, many) { return n + " " + (n > 1 ? many : one); }
    var l = [t.n === 0 ? "Personne n'est connecté" : pl(t.n, "personne connectée", "personnes connectées")];
    if (t.w) l.push("● " + pl(t.w, "regarde le minuteur", "regardent le minuteur"));
    if (t.pu) l.push("● " + pl(t.pu, "téléphone allumé sur le minuteur", "téléphones allumés sur le minuteur"));
    if (t.ps) l.push("○ " + pl(t.ps, "téléphone posé, écran éteint", "téléphones posés, écran éteint"));
    if (t.am) l.push("○ " + pl(t.am, "a quitté la page (écran éteint ou autre application)", "ont quitté la page (écran éteint ou autre application)"));
    if (t.ad) l.push("○ " + pl(t.ad, "regarde un autre onglet ou une autre fenêtre", "regardent un autre onglet ou une autre fenêtre"));
    return l;
  }
  function liveFill(el, lines) {
    el.textContent = "";
    lines.forEach(function (x, i) { var d = document.createElement("div"); d.textContent = x; if (i === 0) d.className = "l-head"; el.appendChild(d); });
  }
  function liveCount() {
    var t = liveTally(); live.cnt = t.n;
    if (live.host && live.shareStats && window.MinuteurLink && !live.fail) {   // chiffres transmis aux participants (si la case est cochée)
      var key = [t.n, t.w, t.am, t.ad, t.ps, t.pu].join("|");
      if (key !== live.statKey && Date.now() - (live.statAt || 0) > 8000) { live.statKey = key; live.statAt = Date.now(); MinuteurLink.send(live.topic, { f: "lvs", n: t.n, w: t.w, am: t.am, ad: t.ad, ps: t.ps, pu: t.pu }, liveErr); }
      else if (key !== live.statKey) { clearTimeout(live.statT); live.statT = setTimeout(liveCount, 8500); }
    }
    if (!live.chip || live.fail) return;
    live.chip.hidden = !live.host;
    var ls = liveStatLines(t); ls[0] = "En direct · " + ls[0]; liveFill(live.chipTxt, ls);
  }
  function liveHostMsg(m) {
    if (!m || m.f !== "lvh") return;
    var id = typeof m.id === "string" ? m.id.slice(0, 16) : "", isNew = id && !live.seen[id];
    if (m.bye) { delete live.seen[id]; liveCount(); return; }
    if (id) live.seen[id] = { t: Date.now(), st: /^[vhpu]$/.test(m.st) ? m.st : "v", dv: m.dv === "m" ? "m" : "d" };
    liveCount();
    if (m.h !== 0 || isNew) liveSync(true);
  }
  function liveVState() {
    if (focus.topic && focus.phone === "off") return "p";
    if (focus.topic && focus.phone === "on") return "u";
    return document.hidden ? "h" : "v";
  }
  function liveReport(h) {
    if (!live.viewer || !live.vid || !window.MinuteurLink || !live.topic) return;
    MinuteurLink.send(live.topic, { f: "lvh", id: live.vid, h: h ? 1 : 0, st: liveVState(), dv: live.dev, t: Date.now() });
  }
  function liveLabel() {}
  function liveStop() {
    if (live.host && window.MinuteurLink) MinuteurLink.send(live.topic, { f: "lv", s: "end" });
    if (live.listener) live.listener.close(); clearInterval(live.hb); clearInterval(live.cc); live.fail = false;
    live.host = false; live.listener = null; live.topic = ""; live.seen = {}; live.shareStats = false; live.statKey = "";
    try { sessionStorage.removeItem("minuteur-direct"); } catch (e) {} if (live.chip) live.chip.hidden = true;
    liveLabel(); liveSay("");
  }
  function liveCopy(url) {
    function ok() { liveSay("Lien copié : toute personne qui l'ouvre voit ce " + (sw.on ? "chronomètre" : "minuteur") + " en direct."); }
    function fb() { var t = document.createElement("textarea"); t.value = url; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (e) { liveSay(url); } t.remove(); }
    try { navigator.clipboard.writeText(url).then(ok, fb); } catch (e) { fb(); }
  }
  function liveChip() {
    if (live.chip) return;
    live.chip = document.createElement("div"); live.chip.className = "live-host"; live.chip.setAttribute("role", "status");
    live.chipTxt = document.createElement("div"); live.chip.appendChild(live.chipTxt);
    var lb = document.createElement("label"); lb.className = "live-opt"; var cb = document.createElement("input"); cb.type = "checkbox";
    cb.addEventListener("change", function () { live.shareStats = cb.checked; live.statKey = ""; liveCount(); try { var cur = JSON.parse(sessionStorage.getItem("minuteur-direct") || "{}"); cur.stats = cb.checked; sessionStorage.setItem("minuteur-direct", JSON.stringify(cur)); } catch (e) {} });
    lb.appendChild(cb); lb.appendChild(document.createTextNode(" Montrer aux participants")); live.chip.appendChild(lb);
    var qb = document.createElement("button"); qb.type = "button"; qb.className = "live-stop"; qb.textContent = "Code QR";
    qb.addEventListener("click", function () { liveQr(liveUrl(), "Code QR du partage en direct"); }); live.chip.appendChild(qb);
    var st = document.createElement("button"); st.type = "button"; st.className = "live-stop"; st.textContent = "Arrêter"; st.addEventListener("click", liveStop);
    live.chip.appendChild(st); liveStack().appendChild(live.chip);
  }
  function liveUrl() { return location.origin + "/#live=" + live.topic; }
  function cdCopy() {
    var url = cd.ev === "date" && cd.date ? location.origin + (cd.up ? "/temps-ecoule/#cd=" : "/compte-a-rebours/#cd=") + cd.date + (cd.name ? "&n=" + encodeURIComponent(cd.name) : "") : location.origin + location.pathname;
    function ok() {
      liveSay(cd.up ? "Lien du temps écoulé copié." : "Lien du compte à rebours copié.");
      if (live.toast) { var q = document.createElement("button"); q.type = "button"; q.className = "live-stop"; q.textContent = "Code QR"; q.addEventListener("click", function () { liveQr(url, "Code QR du compte à rebours"); }); live.toast.appendChild(q); clearTimeout(live.tt); live.tt = setTimeout(function () { live.toast.hidden = true; }, 9000); }
    }
    function fb() { var t = document.createElement("textarea"); t.value = url; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (e) { window.prompt("Copiez ce lien :", url); } t.remove(); }
    try { navigator.clipboard.writeText(url).then(ok, fb); } catch (e) { fb(); }
  }
  function shareClick() {
    if (live.viewer || hr.on && !cd.on) return;
    if (cd.on) { cdCopy(); return; }
    if (live.host) { liveCopy(liveUrl()); return; }
    liveLib(function () { liveBegin(MinuteurLink.newTopic(), false); });
  }
  /* Démarre (ou reprend après une actualisation) le partage : le code du canal est gardé dans l'onglet, pour que le lien reste le même. */
  function liveRestore(o) {   // remet le minuteur ou le chronomètre dans l'état où il était avant l'actualisation
    if (!o || typeof o !== "object" || !o.t || Date.now() - o.t > 43200000) return;
    var gone = Date.now() - o.t;
    if (o.k === "sw") {
      if (!sw.on) return;
      clearInterval(sw.timer);
      sw.state = o.s === "running" || o.s === "paused" ? o.s : "idle";
      sw.acc = Math.max(0, (+o.el || 0) + (sw.state === "running" ? gone : 0)); sw.t0 = Date.now();
      swOpt.cs = o.cs !== false;
      sw.laps = (o.laps || []).slice(0, 30).map(function (l) { return { n: +l.n || 0, lap: +l.lap || 0, total: +l.total || 0 }; });
      renderLaps();
      if (sw.state === "running") sw.timer = setInterval(swRender, 40);
      swRender(); return;
    }
    if (o.k !== "tm" || sw.on) return;
    clearInterval(tick);
    total = Math.max(0, +o.total || 0); remaining = Math.max(0, +o.rem || 0);
    state = o.s === "running" || o.s === "paused" || o.s === "done" ? o.s : "idle";
    if (state === "running") {
      remaining = Math.max(0, remaining - gone);
      if (remaining <= 0) { state = "done"; remaining = 0; }
      else { endAt = Date.now() + remaining; tick = setInterval(loop, 200); }
    }
    if (typeof o.lab === "string") titleEl.value = o.lab.slice(0, 40);
    try { durEl.value = fmtDur(total); } catch (e) {}
    render();
  }
  function liveBegin(topic, resumed) {
    live.topic = topic; live.host = true; live.key = ""; live.seen = {}; live.fail = false;
    try { sessionStorage.setItem("minuteur-direct", JSON.stringify({ topic: topic, stats: !!live.shareStats })); } catch (e) {}
    liveChip();
    live.listener = MinuteurLink.listen(live.topic, liveHostMsg);
    live.hb = setInterval(function () { liveSync(true); }, 300000);
    live.cc = setInterval(liveCount, 15000);
    liveCount(); liveSync(true);
    if (resumed) liveSay("Partage repris : le lien reste le même."); else liveCopy(liveUrl());
  }
  (function () {   // actualisation de la page de l'organisateur : le partage reprend tout seul
    var st = null; try { st = JSON.parse(sessionStorage.getItem("minuteur-direct") || "null"); } catch (e) {}
    if (!st || !/^mnt-[A-Za-z0-9_-]{22}$/.test(st.topic || "") || /^#live=/.test(location.hash) || /^\/embed(\/|$)/.test(location.pathname)) return;
    liveLib(function () {
      if (live.viewer || live.host) return;
      live.shareStats = !!st.stats; liveRestore(st.o); liveBegin(st.topic, true);
      MinuteurLink.send(st.topic, { f: "lvr", t: Date.now() });
      if (live.chip && live.shareStats) { var cb = live.chip.querySelector("input"); if (cb) cb.checked = true; }
    });
  })();
  (function () {
    var sb = document.createElement("button"); sb.type = "button"; sb.id = "shareCorner"; sb.className = "fs-corner share-corner";
    sb.setAttribute("aria-label", "Partager"); sb.title = "Partager";
    sb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>';
    document.body.appendChild(sb); sb.addEventListener("click", shareClick);
    // placé à gauche du bouton « fenêtre flottante » s'il est affiché, sinon juste à gauche du plein écran
    function placeShare() {
      var pb = document.getElementById("pipCorner"), step = pb && !pb.hidden ? 92 : 46;
      sb.style.right = "calc(max(12px, env(safe-area-inset-right, 0px)) + " + step + "px)";
    }
    placeShare();
    var pbe = document.getElementById("pipCorner");
    if (pbe && window.MutationObserver) new MutationObserver(placeShare).observe(pbe, { attributes: true, attributeFilter: ["hidden", "style", "class"] });
    window.addEventListener("resize", placeShare);
    var hm = /^#live=(mnt-[A-Za-z0-9_-]{22})$/.exec(location.hash);
    if (!hm) return;
    var vid = Math.random().toString(36).slice(2, 12);
    live.vid = vid; live.dev = (window.matchMedia && matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900) ? "m" : "d";
    live.viewer = true; document.body.classList.add("live-view");
    // lecture seule : aucun clic ni touche ne doit modifier quoi que ce soit (seul le plein écran reste possible)
    titleEl.readOnly = true; titleEl.tabIndex = -1;
    document.addEventListener("click", function (e) { if (!(e.target.closest && e.target.closest("#fsBtn, #fsCorner, #exitBtn, #viewPhone, .focus-dlg"))) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    document.addEventListener("keydown", function (e) { if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key !== "Tab" && e.key !== "f" && e.key !== "F" && e.key !== "Escape") { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    document.addEventListener("dblclick", function (e) { e.stopImmediatePropagation(); e.preventDefault(); }, true);
    live.bar = document.createElement("div"); live.bar.className = "live-bar"; live.bar.setAttribute("role", "status"); live.bar.textContent = "Connexion au minuteur partagé…"; liveStack().appendChild(live.bar);
    liveLib(function () {
      live.topic = hm[1];
      live.listener = MinuteurLink.listen(live.topic, function (m) {
        if (m && m.f === "lvr") { setTimeout(function () { liveReport(false); }, Math.random() * 1800); return; }
        if (m && m.f === "lvs") {
          if (!live.stats) { live.stats = document.createElement("div"); live.stats.className = "live-bar stats"; live.stats.setAttribute("role", "status"); liveStack().appendChild(live.stats); }
          liveFill(live.stats, liveStatLines({ n: +m.n || 0, w: +m.w || 0, am: +m.am || 0, ad: +m.ad || 0, ps: +m.ps || 0, pu: +m.pu || 0 }));
          return;
        }
        if (!m || m.f !== "lv") return;
        live.got = true;
        if (m.s === "end") { clearInterval(tick); clearInterval(sw.timer); state = "idle"; remaining = total; if (sw.on) swSet(false); live.bar.textContent = "Le partage est terminé."; render(); return; }
        if (m.k === "sw") {   // chronomètre de l'organisateur
          clearInterval(tick);
          if (!sw.on) swSet(true);
          clearInterval(sw.timer);
          sw.state = m.s === "running" || m.s === "paused" ? m.s : "idle"; sw.acc = Math.max(0, +m.el || 0); sw.t0 = Date.now();
          swOpt.cs = m.cs !== false;
          sw.laps = (m.laps || []).slice(0, 30).map(function (l) { return { n: +l.n || 0, lap: +l.lap || 0, total: +l.total || 0 }; });
          renderLaps();
          if (sw.state === "running") sw.timer = setInterval(swRender, 40);
          live.bar.textContent = "Chronomètre partagé · synchronisé";
          swRender(); return;
        }
        if (sw.on) swSet(false);
        clearInterval(tick);
        total = Math.max(0, +m.total || 0); state = m.s === "running" || m.s === "paused" || m.s === "done" ? m.s : "idle";
        remaining = Math.max(0, +m.rem || 0);
        if (state === "running") { endAt = Date.now() + remaining; tick = setInterval(loop, 200); }
        if (typeof m.lab === "string") titleEl.value = m.lab.slice(0, 40);
        live.bar.textContent = "Minuteur partagé · synchronisé";
        render();
      }, function (on) { if (on) MinuteurLink.send(live.topic, { f: "lvh", id: vid, h: 1, st: liveVState(), dv: live.dev, t: Date.now() }); else live.bar.textContent = "Reconnexion…"; });
      addEventListener("pagehide", function () { MinuteurLink.send(live.topic, { f: "lvh", id: vid, bye: 1 }); });
      var vt = 0;
      document.addEventListener("visibilitychange", function () { clearTimeout(vt); vt = setTimeout(function () { liveReport(false); }, 1200); });
      if (live.dev === "d") {
        var pb = document.createElement("button"); pb.type = "button"; pb.id = "viewPhone"; pb.className = "view-phone"; pb.textContent = "Poser mon téléphone";
        pb.addEventListener("click", function () { focusOpen(); }); document.body.appendChild(pb);
      }
      var tries = 0, retry = setInterval(function () { if (live.got || ++tries > 6) { clearInterval(retry); return; } MinuteurLink.send(live.topic, { f: "lvh", id: vid, h: 1, st: liveVState(), dv: live.dev, t: Date.now() }); }, 3000);
      setTimeout(function () { if (!live.got) live.bar.textContent = "En attente de l'organisateur… Vérifiez que le partage est toujours actif."; }, 8000);
      setInterval(function () { MinuteurLink.send(live.topic, { f: "lvh", id: vid, h: 0, st: liveVState(), dv: live.dev, t: Date.now() }); }, 120000);
    });
  })();

  /* ===== Page d'intégration (/embed/) : réglages passés dans l'adresse, pour un iframe ou une source navigateur OBS ===== */
  if (document.body.classList.contains("embed")) (function () {
    var q = {}; (location.search || "").replace(/^\?/, "").split("&").forEach(function (kv) { var a = kv.split("="); if (a[0]) { try { q[a[0]] = decodeURIComponent((a[1] || "").replace(/\+/g, " ")); } catch (e) { q[a[0]] = ""; } } });
    if (q.bg === "clear") document.body.classList.add("clear");
    if (q.ui === "0") document.body.classList.add("noui");
    var m = q.m || (q.cd ? "cd" : "timer");
    if (m === "chrono") swSet(true);
    else if (m === "horloge") hrSet(true);
    else if (m === "cd" && /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(q.cd || "")) { cd.ev = "date"; cd.date = q.cd; cd.name = (q.n || "").slice(0, 40); cd.showDate = q.d !== "0"; cd.key = ""; cd.on = true; hrSet(true); }
    else if (m === "timer" && q.t && parse(q.t)) { durEl.value = q.t; reset(); }
    var st = q.s; if (st && STYLES.some(function (x) { return x[0] === st; })) { try { setLook(st, false); } catch (e) {} }
    if (q.go === "1" && (m === "timer" || m === "chrono")) setTimeout(function () { if (!startBtn.disabled) startBtn.click(); }, 400);
  })();


  /* ===== Mode avancé : fenêtre de réglage ===== */
  (function () {
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
    var sheet = $("setPanel");
    if (!sheet) return;
    var opts = function (list, cur) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(cur) ? " selected" : "") + ">" + o[1] + "</option>"; }).join(""); };
    // Contenu fixe : aucune donnée de l'utilisateur n'est insérée ici.
    sheet.setAttribute("data-tab", "reg");
    sheet.innerHTML =
      '<div class="bg-head"><span id="advTitle">Réglages</span><button class="chip" type="button" data-close>Terminé</button></div>' +
      '<div class="set-tabs" role="tablist"><button type="button" role="tab" data-tab="reg" aria-selected="true">Réglages</button><button type="button" role="tab" data-tab="steps" aria-selected="false">Étapes</button></div>' +
      // --- Réglages du minuteur (une seule durée) ---
      '<div class="pane pane-reg adv-body" id="paneReg">' +
      '<h3>Fin du minuteur</h3>' +
      '<label class="adv-check"><input type="checkbox" id="advOver"> Continuer en positif après la fin</label>' +
      '<p class="adv-hint adv-sub">Le compteur repart de zéro en positif (+00:12).</p>' +
      '<div class="adv-line"><label>Signal avant la fin <select id="advWarn">' + opts([[0, "Aucun"], [10, "10 s avant"], [60, "1 min avant"]], 0) + '</select></label></div>' +
      '<label class="adv-check"><input type="checkbox" id="advNotif"> Notification si l\'onglet est en arrière-plan</label>' +
      '<div id="advShareBlock" class="adv-extras"><div id="advPhone"></div><div id="advDevices"></div></div>' +
      '</div>' +
      // --- Étapes : enchaîner plusieurs minuteurs ---
      '<div class="pane pane-steps adv-body" id="paneSteps">' +
      '<p class="adv-state" id="advState"></p>' +
      '<div class="adv-top"><p class="adv-intro">Enchaînez plusieurs minuteurs à la suite, par exemple pour la technique Pomodoro.</p>' +
      '<details class="adv-tpl" id="advTplMenu"><summary>Modèles</summary><div class="adv-tpl-list" id="advTpl"></div></details></div>' +
      '<h3>Étapes</h3><div class="adv-steps" id="advSteps"></div>' +
      '<div class="adv-line"><button type="button" class="chip" id="advAdd">+ Ajouter une étape</button></div>' +
      '<p class="adv-hint">Durée en minutes, avec une virgule pour les secondes (<b>0,45</b>).</p>' +
      '<h3>Répétition</h3>' +
      '<div class="adv-line"><label>Répéter <input type="number" id="advCycles" min="1" max="99" inputmode="numeric"> fois</label>' +
      '<label class="adv-check"><input type="checkbox" id="advLoop"> en boucle, sans fin</label></div>' +
      '<h3>Déroulement</h3>' +
      '<label class="adv-check"><input type="checkbox" id="advAuto"> Enchaîner automatiquement les étapes</label>' +
      '<div class="adv-line"><label>Compte à rebours avant le départ <select id="advPrep">' + opts([[0, "Aucun"], [3, "3 s"], [5, "5 s"], [10, "10 s"]], 0) + '</select></label></div>' +
      '<h3>Mes séquences</h3>' +
      '<div class="adv-line"><input type="text" id="advName" maxlength="24" placeholder="Nom de la séquence" autocomplete="off"><button type="button" class="chip" id="advSave">Enregistrer</button></div>' +
      '<div class="adv-saved" id="advSaved"></div>' +
      '<h3>Partager</h3>' +
      '<div class="adv-line"><button type="button" class="chip" id="advShare">Copier le lien de cette séquence</button></div>' +
      '<input type="text" id="advLink" class="adv-link" readonly hidden aria-label="Lien de la séquence">' +
      '<p class="adv-msg" id="advMsg" role="status"></p>' +
      '<div class="adv-foot"><button type="button" class="btn primary" id="advUse">Utiliser cette séquence</button><button type="button" class="btn" id="advOff" hidden>Revenir à une seule durée</button></div>' +
      '</div>' +
      // --- Réglages du chronomètre ---
      '<div class="pane pane-sw adv-body" id="paneSw">' +
      '<h3>Durée de l\'anneau</h3><p class="adv-hint">Temps que met l\'anneau à faire un tour complet.</p><div class="turns" id="turns"></div>' +
      '<h3>Signal sonore régulier</h3><div class="adv-line"><label>Un signal <select id="swSig">' + opts([[0, "Aucun"], [1, "toutes les minutes"], [5, "toutes les 5 min"], [10, "toutes les 10 min"], [15, "toutes les 15 min"], [30, "toutes les 30 min"]], 0) + '</select></label></div>' +
      '<h3>Affichage</h3><label class="adv-check"><input type="checkbox" id="swCs"> Afficher les centièmes de seconde</label>' +
      '<h3>Travail</h3><label class="adv-check"><input type="checkbox" id="swWork"> Chronomètre de travail : proposer d\'ajouter la session à mon suivi quand je l\'arrête</label>' +
      '</div>' +
      // --- Son (partagé : placé sous les réglages du minuteur ou du chronomètre) ---
      '<div class="adv-body adv-sound" id="advSound"><h3>Son</h3>' +
      '<div class="adv-line"><label>Volume <input type="range" id="advVol" min="0" max="1" step="0.05"></label>' +
      '<label class="adv-check"><input type="checkbox" id="advMute"> Muet</label><button type="button" class="chip" id="advTest">Écouter</button></div></div>';
    (function () {   // « Poser mon téléphone » et « Partager en direct » : rangés dans ce panneau, pour ne pas allonger le menu
      var dv = $("advDevices"); if (!dv) return;
      var ph = $("advPhone"), fb = $("focusBtn"); if (ph && fb) { ph.appendChild(fb); fb.className = "btn cd-share only-timer"; }
    })();
    sheet.querySelector(".set-tabs").addEventListener("click", function (e) {
      var t = e.target.closest("button[data-tab]"); if (!t) return;
      sheet.setAttribute("data-tab", t.getAttribute("data-tab"));
      Array.prototype.forEach.call(sheet.querySelectorAll(".set-tabs button"), function (x) { x.setAttribute("aria-selected", String(x === t)); });
      place();
    });
    function place() {   // le bloc « Son » suit l'onglet visible
      var host = document.body.classList.contains("sw") ? $("paneSw") : sheet.getAttribute("data-tab") === "steps" ? $("paneSteps") : $("paneReg");
      var snd = $("advSound");
      if (host && snd && snd.parentNode !== host) host.appendChild(snd);
      var sb = $("advShareBlock"), shost = document.body.classList.contains("sw") ? $("paneSw") : $("paneReg");
      if (sb && shost && sb.parentNode !== shost) { var sn = $("advSound"); if (sn && sn.parentNode === shost) shost.insertBefore(sb, sn); else shost.appendChild(sb); }
      liveLabel();
      if (host === $("paneSteps")) { var foot = host.querySelector(".adv-foot"); if (foot) host.appendChild(foot); }
    }
    advApi.mode = function () { place(); if (advApi.state) advApi.state(); };

    var g = function (id) { return document.getElementById(id); };
    var KEY_SAVED = "minuteur-sequences";
    function persist() {
      var o = JSON.parse(JSON.stringify(adv));
      if (document.body.hasAttribute("data-default-min")) { try { var pv = JSON.parse(load(KEY_ADV) || "null"); o.on = !!(pv && pv.on); } catch (e) { o.on = false; } }   // pages à durée imposée : on garde le choix mémorisé
      store(KEY_ADV, JSON.stringify(o));
    }
    function msg(t) { g("advMsg").textContent = t || ""; }

    /* Modèles prêts à l'emploi */
    function S(n, d, snd) { return { n: n, d: d, snd: snd || "soft", wait: false }; }
    var TPL = [
      { name: "Pomodoro 25/5", cfg: { steps: [S("Travail", "25"), S("Pause", "5", "bell"), S("Travail", "25"), S("Pause", "5", "bell"), S("Travail", "25"), S("Pause", "5", "bell"), S("Travail", "25"), S("Pause longue", "15", "bell")], cycles: 1, auto: true } },
      { name: "Pomodoro 50/10", cfg: { steps: [S("Travail", "50"), S("Pause", "10", "bell")], cycles: 3, auto: true } },
      { name: "Méthode 52/17", cfg: { steps: [S("Travail", "52"), S("Pause", "17", "bell")], cycles: 3, auto: true } },
      { name: "Tabata 20/10", cfg: { steps: [S("Effort", "0,20", "bip"), S("Repos", "0,10", "bip")], cycles: 8, auto: true, prep: 5 } },
      { name: "Intervalles 40/20", cfg: { steps: [S("Effort", "0,40", "bip"), S("Repos", "0,20", "bip")], cycles: 8, auto: true, prep: 5, warn: 10 } },
      { name: "Boxe 3 min / 1 min", cfg: { steps: [S("Round", "3", "bell"), S("Repos", "1", "bell")], cycles: 6, auto: true, prep: 10, warn: 10 } },
      { name: "Respiration 4-7-8", cfg: { steps: [S("Inspirer", "0,04", "bip"), S("Retenir", "0,07", "bip"), S("Expirer", "0,08", "bip")], cycles: 4, auto: true } },
      { name: "Respiration carrée", cfg: { steps: [S("Inspirer", "0,04", "bip"), S("Retenir", "0,04", "bip"), S("Expirer", "0,04", "bip"), S("Vide", "0,04", "bip")], cycles: 5, auto: true } }
    ];
    function keepPersonal(o) { o.on = adv.on; o.notif = adv.notif; o.vol = adv.vol; o.mute = adv.mute; return o; }
    var tplEl = g("advTpl");
    sheet.addEventListener("click", function (e) { var m = g("advTplMenu"); if (m.open && !m.contains(e.target)) m.open = false; });
    TPL.forEach(function (t) {
      var b = el("button", "adv-tpl-item", t.name); b.type = "button";
      b.addEventListener("click", function () {
        adv = keepPersonal(cleanAdv(t.cfg)); persist(); refresh();
        g("advTplMenu").open = false;
        msg("Modèle « " + t.name + " » chargé.");
      });
      tplEl.appendChild(b);
    });

    /* Étapes */
    var stepsEl = g("advSteps");
    function renderSteps() {
      stepsEl.textContent = "";
      adv.steps.forEach(function (s, i) {
        var row = el("div", "adv-row");
        var n = el("input", "adv-n"); n.type = "text"; n.maxLength = 24; n.placeholder = "Nom"; n.value = s.n; n.setAttribute("data-i", i); n.setAttribute("data-f", "n"); n.setAttribute("aria-label", "Nom de l'étape " + (i + 1)); n.autocomplete = "off";
        var d = el("input", "adv-d"); d.type = "text"; d.maxLength = 8; d.placeholder = "min"; d.value = s.d; d.setAttribute("inputmode", "decimal"); d.setAttribute("data-i", i); d.setAttribute("data-f", "d"); d.setAttribute("aria-label", "Durée de l'étape " + (i + 1)); d.autocomplete = "off";
        var sel = el("select", "adv-s"); sel.innerHTML = opts(SOUNDS, s.snd); sel.setAttribute("data-i", i); sel.setAttribute("data-f", "snd"); sel.setAttribute("aria-label", "Son de fin de l'étape " + (i + 1));

        var gr = el("button", "adv-ic adv-grip"); gr.type = "button"; gr.setAttribute("data-i", i);
        gr.setAttribute("aria-label", "Déplacer l'étape " + (i + 1) + " : glisser, ou flèches haut et bas");
        gr.title = "Glisser pour changer l'ordre";
        gr.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 3.5h12M2 8h12M2 12.5h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
        var dl = el("button", "adv-ic", "×"); dl.type = "button"; dl.setAttribute("data-act", "del"); dl.setAttribute("data-i", i); dl.setAttribute("aria-label", "Supprimer l'étape " + (i + 1));
        dl.className = "adv-ic adv-del"; row.setAttribute("data-row", i);
        row.appendChild(gr); row.appendChild(n); row.appendChild(d); row.appendChild(sel); row.appendChild(dl);
        stepsEl.appendChild(row);
      });
      if (!adv.steps.length) stepsEl.appendChild(el("p", "adv-hint", "Aucune étape. Ajoutez-en une ou choisissez un modèle."));
    }
    stepsEl.addEventListener("input", function (e) {
      var t = e.target, i = +t.getAttribute("data-i"), f = t.getAttribute("data-f");
      if (!f || !adv.steps[i]) return;
      if (f === "n" || f === "d") { adv.steps[i][f] = t.value; persist(); }
    });
    stepsEl.addEventListener("change", function (e) {
      var t = e.target, i = +t.getAttribute("data-i"), f = t.getAttribute("data-f");
      if (!f || !adv.steps[i]) return;
      if (f === "snd") adv.steps[i].snd = t.value;
      persist();
    });
    stepsEl.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-act]");
      if (!b) return;
      var i = +b.getAttribute("data-i"), a = b.getAttribute("data-act"), st = adv.steps;
      if (a === "del") st.splice(i, 1);
      persist(); renderSteps();
    });
    // Changer l'ordre : glisser la poignée (trois traits), ou flèches haut et bas quand elle a le focus.
    var drag = null;
    function dragTarget() {   // nouvelle position de la ligne tenue, d'après la position de la souris
      var c = drag.tops[drag.idx] + drag.h / 2 + drag.dy, t = 0;
      for (var k = 0; k < drag.tops.length; k++) if (k !== drag.idx && drag.tops[k] + drag.hs[k] / 2 < c) t++;
      return t;
    }
    stepsEl.addEventListener("pointerdown", function (e) {
      var gp = e.target.closest(".adv-grip");
      if (!gp) return;
      var rows = [].slice.call(stepsEl.querySelectorAll(".adv-row")), row = gp.closest(".adv-row");
      drag = { rows: rows, idx: rows.indexOf(row), y0: e.clientY, dy: 0, h: row.offsetHeight,
        tops: rows.map(function (r) { return r.offsetTop; }), hs: rows.map(function (r) { return r.offsetHeight; }) };
      rows.forEach(function (r) { r.classList.add("sliding"); });
      row.classList.add("dragging");
      try { gp.setPointerCapture(e.pointerId); } catch (x) {}
      e.preventDefault();
    });
    stepsEl.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var last = drag.tops.length - 1;
      drag.dy = Math.max(drag.tops[0] - drag.tops[drag.idx], Math.min(drag.tops[last] - drag.tops[drag.idx], e.clientY - drag.y0));
      var t = dragTarget();
      drag.rows.forEach(function (r, k) {
        if (k === drag.idx) { r.style.transform = "translateY(" + drag.dy + "px)"; return; }
        var shift = 0;
        if (k < drag.idx && k >= t) shift = drag.h;
        else if (k > drag.idx && k <= t) shift = -drag.h;
        r.style.transform = shift ? "translateY(" + shift + "px)" : "";
      });
    });
    function endDrag() {
      if (!drag) return;
      var t = dragTarget(), idx = drag.idx;
      drag.rows.forEach(function (r) { r.style.transform = ""; r.classList.remove("sliding", "dragging"); });
      drag = null;
      var it = adv.steps.splice(idx, 1)[0];
      adv.steps.splice(t, 0, it);
      persist(); renderSteps();
    }
    stepsEl.addEventListener("pointerup", endDrag);
    stepsEl.addEventListener("pointercancel", endDrag);
    stepsEl.addEventListener("keydown", function (e) {
      var gp = e.target.closest && e.target.closest(".adv-grip");
      if (!gp || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      var i = +gp.getAttribute("data-i"), j = e.key === "ArrowUp" ? i - 1 : i + 1, st = adv.steps;
      if (j < 0 || j >= st.length) return;
      var x = st[i]; st[i] = st[j]; st[j] = x;
      persist(); renderSteps();
      stepsEl.querySelectorAll(".adv-grip")[j].focus();
    });
    g("advAdd").addEventListener("click", function () {
      if (adv.steps.length >= 30) { msg("30 étapes au maximum."); return; }
      adv.steps.push({ n: "", d: "5", snd: "soft", wait: false });
      persist(); renderSteps();
      var ins = stepsEl.querySelectorAll(".adv-n"); if (ins.length) ins[ins.length - 1].focus();
    });

    /* Réglages généraux */
    function sync() {
      g("advCycles").value = adv.cycles; g("advLoop").checked = adv.loop; g("advAuto").checked = adv.auto;
      g("advOver").checked = adv.over; g("advNotif").checked = adv.notif; g("advPrep").value = String(adv.prep);
      g("advWarn").value = String(adv.warn); g("advVol").value = String(adv.vol); g("advMute").checked = adv.mute;
      g("advCycles").disabled = adv.loop;
    }
    g("advCycles").addEventListener("input", function () { var c = parseInt(this.value, 10); if (c >= 1 && c <= 99) { adv.cycles = c; persist(); } });
    g("advLoop").addEventListener("change", function () { adv.loop = this.checked; g("advCycles").disabled = adv.loop; persist(); });
    g("advAuto").addEventListener("change", function () { adv.auto = this.checked; persist(); });
    g("advOver").addEventListener("change", function () { adv.over = this.checked; persist(); });
    g("advPrep").addEventListener("change", function () { adv.prep = +this.value; persist(); });
    g("advWarn").addEventListener("change", function () { adv.warn = +this.value; persist(); });
    g("advVol").addEventListener("input", function () { adv.vol = parseFloat(this.value); persist(); });
    g("advMute").addEventListener("change", function () { adv.mute = this.checked; persist(); });
    g("advTest").addEventListener("click", function () { var on = adv.on; adv.on = true; play("soft"); adv.on = on; });
    g("advNotif").addEventListener("change", function () {
      var box = this;
      if (!box.checked) { adv.notif = false; persist(); return; }
      if (!window.Notification) { box.checked = false; msg("Ce navigateur ne gère pas les notifications."); return; }
      var done = function (p) {
        if (p === "granted") { adv.notif = true; msg("Notifications activées."); }
        else { adv.notif = false; box.checked = false; msg("Notifications refusées par le navigateur."); }
        persist();
      };
      try {
        if (Notification.permission === "granted") done("granted");
        else { var r = Notification.requestPermission(function (p) { done(p); }); if (r && r.then) r.then(done); }
      } catch (e) { done("denied"); }
    });

    /* Mes séquences (gardées dans ce navigateur) */
    function getSaved() { try { var a = JSON.parse(load(KEY_SAVED) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function putSaved(a) { store(KEY_SAVED, JSON.stringify(a)); }
    var savedEl = g("advSaved");
    function renderSaved() {
      savedEl.textContent = "";
      var list = getSaved();
      if (!list.length) { savedEl.appendChild(el("p", "adv-hint", "Aucune séquence enregistrée.")); return; }
      list.forEach(function (it, i) {
        var row = el("div", "adv-srow");
        row.appendChild(el("span", "adv-sname", String(it.name || "Sans nom").slice(0, 24)));
        var l = el("button", "chip", "Charger"); l.type = "button";
        l.addEventListener("click", function () { adv = keepPersonal(cleanAdv(it.cfg)); persist(); refresh(); msg("Séquence chargée."); });
        var d = el("button", "chip", "Supprimer"); d.type = "button";
        d.addEventListener("click", function () { var a = getSaved(); a.splice(i, 1); putSaved(a); renderSaved(); });
        row.appendChild(l); row.appendChild(d); savedEl.appendChild(row);
      });
    }
    g("advSave").addEventListener("click", function () {
      var nm = g("advName").value.trim();
      if (!nm) { msg("Donnez un nom à la séquence."); g("advName").focus(); return; }
      var a = getSaved().filter(function (x) { return x.name !== nm; });
      a.unshift({ name: nm, cfg: advCore() });
      putSaved(a.slice(0, 20)); g("advName").value = ""; renderSaved(); msg("Séquence enregistrée.");
    });

    /* Partage par lien */
    g("advShare").addEventListener("click", function () {
      var json = JSON.stringify(advCore());
      var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      var url = location.href.split("#")[0] + "#seq=" + b64;
      var box = g("advLink");
      box.value = url; box.hidden = false;
      var shown = function () { box.focus(); box.select(); msg("Lien prêt : copiez-le pour l'envoyer."); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { msg("Lien copié."); }, shown);
        else shown();
      } catch (e) { shown(); }
    });

    /* Ouverture, fermeture, activation */
    var setMenu = $("setMenu");
    function refresh() { sync(); renderSteps(); renderSaved(); state(); }
    function state() {
      var st = g("advState"), off = g("advOff"), use = g("advUse");
      if (st) st.textContent = adv.on ? "Séquence active : elle remplace la durée simple." : "Séquence non utilisée : le minuteur garde sa durée simple.";
      if (off) off.hidden = !adv.on;
      if (use) use.textContent = adv.on ? "Appliquer les changements" : "Utiliser cette séquence";
    }
    advApi.state = state;
    function open() { msg(""); g("advLink").hidden = true; refresh(); if (setMenu) setMenu.open = true; }
    function close() { if (setMenu) setMenu.open = false; }
    if (setMenu) setMenu.addEventListener("toggle", function () { if (setMenu.open) { msg(""); g("advLink").hidden = true; refresh(); place(); } });
    g("advUse").addEventListener("click", function () {
      buildSeq();
      if (!seq.length) { msg("Ajoutez au moins une étape avec une durée valide (par exemple 25 ou 0,45)."); return; }
      adv.on = true; persist();
      if (look === "clock") setLook("ring", true);   // l'horloge n'a pas de sens avec une séquence
      reset(); close();
      if (document.body.classList.contains("nav-open")) $("burger").click();   // on voit le minuteur
    });
    g("advOff").addEventListener("click", function () {
      adv.on = false; persist(); reset(); state(); msg("Retour à une seule durée.");
    });

    advApi.open = open; advApi.close = close;
    advApi.simple = function () { adv.on = false; persist(); reset(); };
    refresh(); place();

    /* Réglages du chronomètre */
    function swSave() { try { localStorage.setItem("minuteur-chrono", JSON.stringify(swOpt)); } catch (e) {} }
    g("swSig").value = String(swOpt.sig); g("swCs").checked = swOpt.cs;
    g("swSig").addEventListener("change", function () { swOpt.sig = +this.value; swLastSig = Math.floor(swElapsed() / (Math.max(swOpt.sig, 1) * 60000)); swSave(); });
    g("swCs").addEventListener("change", function () { swOpt.cs = this.checked; swSave(); swRender(); });
    g("swWork").checked = swOpt.work;
    g("swWork").addEventListener("change", function () { swOpt.work = this.checked; swSave(); if (sw.on) swRender(); });
    swTurnUi();

    /* Barre sous les boutons : avancer, reculer, passer */
    var bar = el("div", "adv-bar"); bar.id = "advBar";
    [["prev", "◂ Précédent"], ["-60", "−1 min"], ["-10", "−10 s"], ["+10", "+10 s"], ["+60", "+1 min"], ["next", "Suivant ▸"]].forEach(function (a) {
      var b = el("button", "chip", a[1]); b.type = "button"; b.setAttribute("data-a", a[0]); bar.appendChild(b);
    });
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-a]");
      if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "prev") advSkip(-1); else if (a === "next") advSkip(1); else advAdjust(parseInt(a, 10) * 1000);
    });
    stage.appendChild(bar);
  })();

  ["pointerdown", "keydown", "input"].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!interacted) { interacted = true; render(); } }, true);
  });

  if (adv.on) advPrepare(); else readInput();
  render();
})();

/* Mode hors ligne et installation */
(function () {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost") && !document.body.classList.contains("embed")) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
  }
  var ib = document.getElementById("installBtn"), ev = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); ev = e; if (ib) ib.hidden = false; });
  if (ib) ib.addEventListener("click", function () { if (!ev) return; ev.prompt(); ev.userChoice.then(function () { ev = null; ib.hidden = true; }, function () {}); });
  window.addEventListener("appinstalled", function () { if (ib) ib.hidden = true; });
})();

/* Listes de liens du texte en bas de page : deux lignes visibles, le reste derrière « Afficher plus » (tout reste dans la page sans JavaScript) */
(function () {
  if (location.pathname.indexOf("/minuteurs/") === 0 && location.pathname.replace(/\/$/, "") === "/minuteurs") return;
  function limit(list) {
    var links = list.querySelectorAll("a"); if (links.length < 4) return null;
    var tops = [], i;
    for (i = 0; i < links.length; i++) { var t = links[i].offsetTop; if (tops.indexOf(t) < 0) tops.push(t); }
    if (tops.length <= 2) return null;
    var last = links[0].offsetHeight; for (i = 0; i < links.length; i++) if (links[i].offsetTop === tops[1]) { last = links[i].offsetTop + links[i].offsetHeight; break; }
    return last - tops[0] + 2;
  }
  Array.prototype.forEach.call(document.querySelectorAll(".info .durees"), function (list) {
    var h = limit(list); if (!h) return;
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "durees-more"; btn.textContent = "Afficher plus";
    btn.setAttribute("aria-expanded", "false");
    list.classList.add("is-collapsed"); list.style.maxHeight = h + "px";
    list.parentNode.insertBefore(btn, list.nextSibling);
    btn.addEventListener("click", function () {
      var open = list.classList.toggle("is-collapsed");
      if (open) { list.style.maxHeight = (limit2(list) || h) + "px"; btn.textContent = "Afficher plus"; }
      else { list.style.maxHeight = ""; btn.textContent = "Afficher moins"; }
      btn.setAttribute("aria-expanded", String(!open));
    });
    function limit2() { var was = list.style.maxHeight; list.style.maxHeight = ""; var v = limit(list); list.style.maxHeight = was; return v; }
  });
})();
