/* To-do : un petit post-it sur le côté ; la liste reste dans le navigateur. */
(function () {
  "use strict";
  var KEY = "minuteur-todo", MAX = 60;
  if (!document.getElementById("burger")) return;   // seulement dans l'outil
  var items = [];
  try { var a = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(a)) items = a.filter(function (x) { return x && typeof x.t === "string"; }).slice(0, MAX); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  var tab = el("button", "todo-tab"); tab.type = "button"; tab.id = "todoTab"; tab.setAttribute("aria-expanded", "false"); tab.setAttribute("aria-controls", "todoPanel");
  var tl = el("span", "todo-lab", "To do"), cnt = el("span", "todo-cnt"); tab.appendChild(tl); tab.appendChild(cnt);
  var panel = el("section", "todo-panel"); panel.id = "todoPanel"; panel.hidden = true; panel.setAttribute("aria-label", "To-do list");
  var head = el("div", "todo-head"), h = el("h2", "", "À faire"), close = el("button", "todo-x", "×"); close.type = "button"; close.setAttribute("aria-label", "Fermer la to-do list");
  var plus = el("button", "todo-plus", "+"); plus.type = "button"; plus.setAttribute("aria-label", "Ajouter une tâche");
  var btns = el("div", "todo-btns"); btns.appendChild(plus); btns.appendChild(close);
  head.appendChild(h); head.appendChild(btns);
  var form = el("form", "todo-form"), inp = el("input"); inp.type = "text"; inp.maxLength = 80; inp.placeholder = "Ajouter une tâche"; inp.setAttribute("aria-label", "Nouvelle tâche"); inp.autocomplete = "off";
  var add = el("button", "todo-add", "+"); add.type = "submit"; add.setAttribute("aria-label", "Ajouter");
  form.appendChild(inp); form.appendChild(add);
  var list = el("ul", "todo-list"), foot = el("div", "todo-foot"), clr = el("button", "todo-clr", "Effacer les terminées"); clr.type = "button"; foot.appendChild(clr);
  panel.appendChild(head); panel.appendChild(form); panel.appendChild(list); panel.appendChild(foot);
  var wrap = el("div", "todo-wrap"), hide = el("button", "todo-hide", "×"); hide.type = "button"; hide.setAttribute("aria-label", "Masquer la to-do list"); hide.title = "Masquer la to-do list";
  wrap.appendChild(hide); wrap.appendChild(tab);
  document.body.appendChild(wrap); document.body.appendChild(panel);
  // Masquer : le choix est gardé ; un bouton du menu permet de la réafficher
  var rest = el("button", "side-btn todo-rest", "Afficher la to-do list"); rest.type = "button";
  var anchor = document.getElementById("suiviLink");
  if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(rest, anchor.nextSibling);
  function off(on) { document.body.classList.toggle("todo-off", on); rest.hidden = !on; try { localStorage.setItem("minuteur-todo-cache", on ? "1" : "0"); } catch (e) {} }
  var wasOff = false; try { wasOff = localStorage.getItem("minuteur-todo-cache") === "1"; } catch (e) {}
  off(wasOff);
  hide.addEventListener("click", function () { if (!panel.hidden) setOpen(false); off(true); });
  rest.addEventListener("click", function () { off(false); });

  var adding = false;   // avec des tâches déjà notées, la zone de texte reste cachée tant qu'on n'appuie pas sur « + »
  function draw() {
    list.textContent = "";
    var left = 0;
    items.forEach(function (it, i) {
      var li = el("li", it.d ? "done" : ""), lb = el("label"), cb = el("input"), sp = el("span", "", it.t), del = el("button", "todo-del", "×");
      cb.type = "checkbox"; cb.checked = !!it.d; del.type = "button"; del.setAttribute("aria-label", "Supprimer : " + it.t);
      cb.addEventListener("change", function () { it.d = cb.checked; save(); draw(); });
      del.addEventListener("click", function () { items.splice(i, 1); save(); draw(); });
      lb.appendChild(cb); lb.appendChild(sp); li.appendChild(lb); li.appendChild(del); list.appendChild(li);
      if (!it.d) left++;
    });
    cnt.textContent = left ? String(left) : "";
    tab.setAttribute("aria-label", "To-do list" + (left ? " : " + left + " à faire" : ""));
    var showForm = !items.length || adding;
    form.hidden = !showForm; plus.hidden = showForm;
    foot.hidden = !items.some(function (x) { return x.d; });
    if (!items.length) { var e = el("li", "todo-empty", "Rien pour l'instant. Notez ce que vous avez à faire pendant ce temps de travail."); list.appendChild(e); }
  }
  function setOpen(on) {
    panel.hidden = !on; tab.setAttribute("aria-expanded", String(on)); document.body.classList.toggle("todo-open", on);
    if (on) { if (!form.hidden) inp.focus(); else plus.focus(); } else tab.focus();
  }
  plus.addEventListener("click", function () { adding = true; draw(); inp.focus(); });
  inp.addEventListener("blur", function () { if (adding && !inp.value.trim()) setTimeout(function () { if (document.activeElement !== inp) { adding = false; draw(); } }, 150); });
  tab.addEventListener("click", function () { setOpen(panel.hidden); });
  close.addEventListener("click", function () { setOpen(false); });
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } });
  form.addEventListener("submit", function (e) {
    e.preventDefault(); var t = inp.value.trim(); if (!t || items.length >= MAX) return;
    items.push({ t: t.slice(0, 80), d: 0 }); inp.value = ""; adding = false; save(); draw(); plus.focus();
  });
  clr.addEventListener("click", function () { items = items.filter(function (x) { return !x.d; }); save(); draw(); });
  window.addEventListener("storage", function (e) { if (e.key === KEY) { try { items = JSON.parse(e.newValue || "[]") || []; } catch (x) { items = []; } draw(); } });
  draw();
})();

/* Raccourcis clavier : un bouton en bas de page ouvre la liste */
(function () {
  var b = document.getElementById("shortcutsBtn"); if (!b) return;
  var rows = [["Lancer / pause", "<kbd>Espace</kbd> ou <kbd>Clic</kbd>"], ["Appliquer la durée", "<kbd>Entrée</kbd>"], ["Réinitialiser", "<kbd>R</kbd>"], ["Étape suivante (étapes)", "<kbd>N</kbd>"], ["Tour (chronomètre)", "<kbd>L</kbd>"], ["Plein écran", "<kbd>F</kbd>"], ["Changer de fond", "<kbd>B</kbd> ou <kbd>Double clic</kbd>"], ["Quitter le plein écran", "<kbd>Échap</kbd>"]];
  var dlg = null;
  b.addEventListener("click", function () {
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "focus-dlg"; dlg.setAttribute("aria-labelledby", "scTitle");
      var h = '<h2 id="scTitle">Raccourcis clavier</h2><div class="sc-rows">';
      rows.forEach(function (r) { h += '<div class="menu-row"><span>' + r[0] + '</span><span class="keys">' + r[1] + '</span></div>'; });
      dlg.innerHTML = h + '</div><div class="f-actions"><button type="button" class="btn f-close">Fermer</button></div>';   // texte fixe, aucune donnée utilisateur
      document.body.appendChild(dlg);
      dlg.querySelector(".f-close").addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }
    try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); }
  });
})();
