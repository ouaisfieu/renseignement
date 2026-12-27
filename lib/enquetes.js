// Index des enquêtes du Comité R : comptes par période, adresses et export CSV.
const PERIODES = [[1995, 2005], [2006, 2015], [2016, 2026]];
const poids = (l) => l.reduce((s, e) => s + (e.n || 1), 0);
const toutes = (d) => d.annees.flatMap((a) => a.enquetes.map((e) => ({ ...e, an: a.an })));

export const url = (a, d) => a.url || (a.fichier ? d.base + a.fichier : "");

export function nombre(d, quoi) {
  const l = toutes(d);
  if (quoi === "enquetes") return poids(l);
  if (quoi === "rapports") return d.annees.filter((a) => url(a, d)).length;
  if (quoi === "publies") return l.filter((e) => e.rapport).length;
  throw new Error(`Compte inconnu : ${quoi}`);
}

export function periodes(d) {
  const l = toutes(d);
  const compte = (th, [a, b]) => poids(l.filter((e) => e.an >= a && e.an <= b && (!th || e.th === th)));
  const max = Math.max(...Object.keys(d.themes).flatMap((t) => PERIODES.map((p) => compte(t, p))));
  const lignes = Object.entries(d.themes)
    .map(([t, nom]) => `<tr><th scope="row">${nom}</th>${PERIODES.map((p) => { const n = compte(t, p); return `<td><span class="jauge" style="--part:${((n / max) * 100).toFixed(1)}%"></span>${n}</td>`; }).join("")}</tr>`)
    .join("");
  return `<div class="defile"><table class="periodes"><caption>Nombre d'enquêtes terminées, par thème et par période</caption><thead><tr><th scope="col">Thème</th>${PERIODES.map(([a, b]) => `<th scope="col">${a}-${b}</th>`).join("")}</tr></thead><tbody>${lignes}</tbody><tfoot><tr><th scope="row">Total</th>${PERIODES.map((p) => `<td>${compte(null, p)}</td>`).join("")}</tr></tfoot></table></div>`;
}

export function csv(d) {
  const q = (v) => (/[",\n]/.test(String(v ?? "")) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ""));
  const adresse = Object.fromEntries(d.annees.map((a) => [a.an, url(a, d)]));
  return [["rapport_annuel", "enquete", "theme", "nombre", "page", "rapport_annuel_url", "rapport_enquete_url"], ...toutes(d).map((e) => [e.an, e.t, d.themes[e.th], e.n || 1, e.p, adresse[e.an], e.rapport])]
    .map((l) => l.map(q).join(","))
    .join("\n") + "\n";
}
