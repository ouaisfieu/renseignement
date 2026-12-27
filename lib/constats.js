// Matrice des constats officiels qui se répètent d'une affaire à l'autre.
const e = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export function matrice(d, base = "/") {
  const total = (id) => d.dossiers.filter((x) => x.constats[id]).length;
  const tetes = d.defauts.map((f) => `<th scope="col" title="${e(f.nom)}">${e(f.court)}</th>`).join("");
  const lignes = d.dossiers
    .map((x) => {
      const nom = x.lien ? `<a href="${base}${x.lien.slice(1)}">${e(x.nom)}</a>` : e(x.nom);
      const cases = d.defauts
        .map((f) => (x.constats[f.id] ? `<td class="oui"><span aria-hidden="true">●</span><span class="cache">Oui</span>${x.constats[f.id]}</td>` : `<td class="non"><span class="cache">Pas de constat</span></td>`))
        .join("");
      return `<tr><th scope="row"><span class="matrice-annee">${e(x.annee)}</span> ${nom}</th>${cases}</tr>`;
    })
    .join("");
  const pied = d.defauts.map((f) => `<td>${total(f.id)}</td>`).join("");
  return `<div class="defile"><table class="matrice"><thead><tr><th scope="col">Dossier</th>${tetes}</tr></thead><tbody>${lignes}</tbody><tfoot><tr><th scope="row">Nombre de dossiers</th>${pied}</tr></tfoot></table></div>`;
}

export const compte = (d) => d.dossiers.length;

export function csv(d) {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const ref = (s) => (s ? s.replace(/^\[@|\]$/g, "").replace("|", ", ") : "");
  return [["annee", "dossier", ...d.defauts.map((f) => f.nom)], ...d.dossiers.map((x) => [x.annee, x.nom, ...d.defauts.map((f) => ref(x.constats[f.id]))])].map((l) => l.map(q).join(",")).join("\n");
}
