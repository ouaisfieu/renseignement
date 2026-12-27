// Suivi des recommandations du Comité R : délais calculés à partir des années, frise et export.
const e = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
export const ans = (n) => (n === 0 ? "moins d'un an" : n === 1 ? "1 an" : `${n} ans`);

// Une recommandation appliquée se mesure jusqu'à sa mise en œuvre ; les autres courent toujours.
export const delai = (r, d) => (r.statut === "appliquee" ? r.fin : d.fin_periode) - r.depuis;

const mediane = (l) => {
  const t = [...l].sort((a, b) => a - b), m = t.length / 2;
  return t.length % 2 ? t[Math.floor(m)] : (t[m - 1] + t[m]) / 2;
};
const lettres = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];

export function nombre(d, quoi) {
  const de = (statut) => d.liste.filter((r) => r.statut === statut);
  const v = {
    total: () => d.liste.length,
    appliquee: () => de("appliquee").length,
    partielle: () => de("partielle").length,
    attente: () => de("attente").length,
    mediane: () => mediane(de("appliquee").map((r) => delai(r, d))),
    "mediane-ouvertes": () => mediane(d.liste.filter((r) => r.statut !== "appliquee").map((r) => delai(r, d))),
  }[quoi];
  if (!v) throw new Error(`Statistique inconnue : ${quoi}`);
  return new Intl.NumberFormat("fr-BE").format(v());
}
export const enLettres = (d, quoi, maj) => {
  const n = Number(nombre(d, quoi)), t = lettres[n] || String(n);
  return maj ? t[0].toUpperCase() + t.slice(1) : t;
};

const DEBUT = 1994;
export function frise(d) {
  const fin = d.fin_periode + 1;
  const x = (a) => `${(((a - DEBUT) / (fin - DEBUT)) * 100).toFixed(2)}%`;
  const annees = [1995, 2000, 2005, 2010, 2015, 2020, 2025];
  const axe = `<p class="delais-axe" aria-hidden="true"><span class="delais-piste">${annees.map((a) => `<span style="left:${x(a)}">${a}</span>`).join("")}</span></p>`;
  const ligne = (r) => {
    const bout = r.statut === "attente" ? fin : r.fin === r.depuis ? r.fin + 0.6 : r.fin;
    const segment = (cls, a, b) => `<span class="${cls}" style="left:${x(a)};width:calc(${x(b)} - ${x(a)})"></span>`;
    const barre =
      segment(r.statut === "attente" ? "delais-ouverte" : "delais-pleine", r.depuis, bout) +
      (r.statut === "partielle" ? segment("delais-reste", bout, fin) : "") +
      (r.rappels || []).filter((a) => r.statut !== "appliquee" || a < r.fin).map((a) => `<i style="left:${x(a)}"></i>`).join("");
    const issue = { appliquee: `appliquée en ${r.fin}`, partielle: `première réponse en ${r.fin}`, attente: "sans suite connue" }[r.statut];
    const rappel = r.rappels ? `, rappelée en ${r.rappels.join(", ")}` : "";
    return `<li><a href="#${r.id}">${e(r.titre)}</a><span class="delais-duree">${ans(delai(r, d))}</span><span class="delais-piste" data-tip="${e(`Demandée en ${r.depuis}${rappel}. ${issue[0].toUpperCase()}${issue.slice(1)}.`)}">${barre}<span class="cache">demandée en ${r.depuis}, ${issue}</span></span></li>`;
  };
  return `<div class="delais">${Object.entries(d.statuts)
    .map(([cle, s]) => {
      const l = d.liste.filter((r) => r.statut === cle).sort((a, b) => delai(b, d) - delai(a, d) || a.depuis - b.depuis);
      return `<section data-groupe="${cle}"><h3>${s.pluriel} <span>${l.length}</span></h3>${axe}<ol>${l.map(ligne).join("")}</ol></section>`;
    })
    .join("")}</div>`;
}

const sansRefs = (t) => t.replace(/\s*\[@[^\]]+\]/g, "").replace(/\*\*/g, "");
export function csv(d, sources) {
  const q = (v) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const refs = (t) => [...t.matchAll(/\[@([a-z0-9-]+)(?:\|([^\]]+))?\]/g)].map(([, id, p]) => `${sources[id].titre} (${sources[id].editeur})${p ? `, ${p}` : ""}`);
  const lignes = [["id", "recommandation", "adressee", "premiere_demande", "rappels", "statut", "annee_reponse", "delai_annees", "demande", "suite", "sources"]];
  for (const r of d.liste)
    lignes.push([r.id, r.titre, d.acteurs[r.acteur], r.depuis, (r.rappels || []).join(" "), d.statuts[r.statut].nom, r.fin, delai(r, d), sansRefs(r.demande), sansRefs(r.suite), refs(`${r.demande} ${r.suite}`).join(" ; ")]);
  return lignes.map((l) => l.map(q).join(",")).join("\n") + "\n";
}

// Répartition des statuts par thème ou par destinataire.
export function repartition(d, champ) {
  const noms = champ === "acteur" ? { loi: "Le Parlement", gouvernement: "Le gouvernement", services: "Les services eux-mêmes" } : d.groupes;
  const de = (l, s) => l.filter((r) => r.statut === s).length;
  const statuts = Object.keys(d.statuts);
  const lignes = Object.entries(noms).map(([cle, nom]) => {
    const l = d.liste.filter((r) => r[champ] === cle);
    return `<tr><th scope="row">${e(nom)}</th>${statuts.map((s) => `<td>${de(l, s)}</td>`).join("")}<td>${l.length}</td></tr>`;
  });
  return `<div class="defile"><table class="repartition"><thead><tr><th scope="col">${champ === "acteur" ? "Qui devait agir" : "Ce qui était demandé"}</th>${statuts.map((s) => `<th scope="col">${d.statuts[s].nom}</th>`).join("")}<th scope="col">Total</th></tr></thead><tbody>${lignes.join("")}</tbody></table></div>`;
}
