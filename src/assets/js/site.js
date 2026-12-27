const $ = (s, r = document) => [...r.querySelectorAll(s)];

// Menu mobile
const menu = document.querySelector(".bouton-menu"), nav = document.getElementById("nav");
menu?.addEventListener("click", () => menu.setAttribute("aria-expanded", nav.classList.toggle("ouvert")));

// Thème
document.querySelector(".bouton-theme")?.addEventListener("click", () => {
  const r = document.documentElement;
  const sombre = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  r.dataset.theme = sombre ? "light" : "dark";
  try { localStorage.setItem("theme", r.dataset.theme); } catch {}
});

// Bulles : notes de source et valeurs des graphiques
let bulle;
const ferme = () => { bulle?.remove(); bulle = null; };
const ouvre = (el) => {
  ferme();
  bulle = document.createElement("div");
  bulle.className = "bulle";
  bulle.textContent = el.dataset.note || el.dataset.tip;
  document.body.append(bulle);
  const r = el.getBoundingClientRect(), b = bulle.getBoundingClientRect();
  const x = Math.max(8, Math.min(r.left + r.width / 2 - b.width / 2, document.documentElement.clientWidth - b.width - 8));
  const dessus = r.top - b.height - 8;
  bulle.style.left = `${x + scrollX}px`;
  bulle.style.top = `${(dessus > 70 ? dessus : r.bottom + 8) + scrollY}px`;
};
$("[data-note],[data-tip]").forEach((el) => {
  el.addEventListener("mouseenter", () => ouvre(el));
  el.addEventListener("focus", () => ouvre(el));
  el.addEventListener("mouseleave", ferme);
  el.addEventListener("blur", ferme);
});
addEventListener("keydown", (e) => e.key === "Escape" && ferme());

// Filtres (chronologie, contrôle des documents)
$("[data-filtre]").forEach((groupe) => {
  const cibles = $(groupe.dataset.filtre);
  groupe.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    $("button", groupe).forEach((x) => x.setAttribute("aria-pressed", x === b));
    cibles.forEach((c) => (c.hidden = b.value !== "" && c.dataset.groupe !== b.value));
    // Une section dont tous les éléments sont masqués disparaît avec eux.
    new Set(cibles.map((c) => c.closest("[data-section]"))).forEach((s) => s && (s.hidden = !s.querySelector("[data-groupe]:not([hidden])")));
  });
});

// Copier une référence
$("[data-copie]").forEach((el) => {
  if (!navigator.clipboard) return;
  const b = Object.assign(document.createElement("button"), { type: "button", className: "copier", textContent: "Copier" });
  b.addEventListener("click", async () => {
    await navigator.clipboard.writeText(el.textContent.trim());
    b.textContent = "Copié";
    setTimeout(() => (b.textContent = "Copier"), 1500);
  });
  el.after(b);
});
