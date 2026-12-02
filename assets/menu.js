/* Menu de la page « Mon suivi » : même bouton que sur le minuteur ; les choix mènent aux mêmes pages. */
(function () {
  var burger = document.getElementById("burger"), side = document.getElementById("side");
  if (!burger || !side) return;
  function set(open) {
    document.body.classList.toggle("nav-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  }
  burger.addEventListener("click", function (e) { e.stopPropagation(); set(!document.body.classList.contains("nav-open")); });
  document.getElementById("scrim").addEventListener("click", function () { set(false); });
  document.addEventListener("click", function (e) {
    if (document.body.classList.contains("nav-open") && !side.contains(e.target) && !burger.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  Array.prototype.forEach.call(side.querySelectorAll("a[data-go]"), function (a) {
    a.addEventListener("click", function () { try { sessionStorage.setItem("minuteur-menu", "1"); } catch (e) {} });   // le menu se rouvre sur la page d'arrivée
  });
})();
