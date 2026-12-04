(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  var ids = ["eM", "eT", "eCd", "eN", "eS", "eBg", "eUi", "eGo"];
  function url() {
    var m = $("eM").value, p = [];
    if (m !== "timer") p.push("m=" + m);
    if (m === "timer" && $("eT").value.trim()) p.push("t=" + encodeURIComponent($("eT").value.trim()));
    if (m === "cd" && $("eCd").value) { p.push("cd=" + $("eCd").value); if ($("eN").value.trim()) p.push("n=" + encodeURIComponent($("eN").value.trim())); }
    if ($("eS").value !== "ring") p.push("s=" + $("eS").value);
    if ($("eBg").checked) p.push("bg=clear");
    if ($("eUi").checked) p.push("ui=0");
    if ($("eGo").checked && (m === "timer" || m === "chrono")) p.push("go=1");
    return location.origin + "/embed/" + (p.length ? "?" + p.join("&") : "");
  }
  function upd() {
    var m = $("eM").value;
    $("eTWrap").hidden = m !== "timer"; $("eCdWrap").hidden = $("eNWrap").hidden = m !== "cd"; $("eGoWrap").hidden = !(m === "timer" || m === "chrono");
    var u = url();
    $("eCode").value = '<iframe src="' + u + '" width="480" height="480" style="border:0;max-width:100%" title="Minuteur" loading="lazy" allowtransparency="true"></iframe>';
    if ($("ePrev").getAttribute("data-u") !== u) { $("ePrev").setAttribute("data-u", u); $("ePrev").src = u; }
  }
  function copy(text, btn, label) {
    function ok() { btn.textContent = "Copié ✓"; setTimeout(function () { btn.textContent = label; }, 1800); }
    function fb() { var t = $("eCode"); t.value = text; t.select(); try { document.execCommand("copy"); ok(); } catch (e) {} upd(); }
    try { navigator.clipboard.writeText(text).then(ok, fb); } catch (e) { fb(); }
  }
  ids.forEach(function (i) { $(i).addEventListener("input", upd); $(i).addEventListener("change", upd); });
  $("eCopy").addEventListener("click", function () { copy($("eCode").value, $("eCopy"), "Copier le code"); });
  $("eCopyUrl").addEventListener("click", function () { copy(url(), $("eCopyUrl"), "Copier seulement l'adresse (pour OBS)"); });
  upd();
})();
