/* Pages de contenu : reprennent le ton (clair ou sombre) du fond choisi pour le minuteur. */
(function () {
  try {
    var raw = localStorage.getItem("minuteur-fond");
    if (!raw) return;
    var bg = JSON.parse(raw), root = document.documentElement;
    if (bg && bg.type === "color" && /^#[0-9a-f]{3,8}$/i.test(bg.value || "")) {
      root.style.setProperty("--bg", bg.value);
      root.classList.add("tone-light");
    } else if (bg && (bg.type === "scene" || bg.type === "image")) {
      root.style.setProperty("--bg", "#f4f1ea");
      root.classList.add("tone-light");
    }
  } catch (e) {}
})();
