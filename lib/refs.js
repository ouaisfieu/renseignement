// Appareil critique : transforme [@id] et [@id|p. 12] en appels de note numérotés
// et construit la liste « Sources de cette page ». Une source inconnue fait échouer le build.
const MOTIF = /\[@([a-z0-9-]+)(?:\|([^\]]+))?\]/g;

const echappe = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const ACCES = {
  lu: ["Consultée", "Le passage cité a été consulté dans la source elle-même."],
  partiel: ["Consultée en partie", "Seule une partie du document était accessible (abonnement, longueur ou extrait)."],
  reprise: ["Reprise", "Chiffre repris d'un document de travail qui cite cette source ; à recontrôler dans l'original."],
};

export function noticeSource(s) {
  const [libelle, aide] = ACCES[s.acces];
  const langue = s.langue && s.langue !== "fr" ? ` <span class="src-langue" title="Langue de la source">${echappe(s.langue.toUpperCase())}</span>` : "";
  return `<span class="src-editeur">${echappe(s.editeur)}</span>, <a href="${echappe(s.url)}" rel="external">${echappe(s.titre)}</a>, ${echappe(s.date)}.${langue} <span class="src-acces src-acces--${s.acces}" title="${echappe(aide)}">${libelle}</span>`;
}

export function appliqueRefs(html, sources, page) {
  const ordre = new Map();
  const zone = html.indexOf("<main");
  if (zone === -1) return html;
  const tete = html.slice(0, zone);
  let corps = html.slice(zone);
  corps = corps.replace(MOTIF, (_, id, lieu) => {
    const s = sources[id];
    if (!s) throw new Error(`Source inconnue « ${id} » dans ${page}`);
    if (!ordre.has(id)) ordre.set(id, { n: ordre.size + 1, appels: 0, lieux: new Set() });
    const e = ordre.get(id);
    e.appels += 1;
    if (lieu) e.lieux.add(lieu.trim());
    const ancre = `ref-${id}-${e.appels}`;
    const info = `${s.editeur}, ${s.titre}, ${s.date}${lieu ? `, ${lieu.trim()}` : ""}`;
    return `<sup class="ref"><a id="${ancre}" href="#src-${id}" data-note="${echappe(info)}" aria-label="Source ${e.n} : ${echappe(info)}">${e.n}</a></sup>`;
  });
  const items = [...ordre.entries()].map(([id, e]) => {
    const lieux = e.lieux.size ? ` <span class="src-lieux">${[...e.lieux].map(echappe).join(" ; ")}</span>` : "";
    const retours = Array.from({ length: Math.min(e.appels, 3) }, (_, i) => `<a href="#ref-${id}-${i + 1}" aria-label="Retour à l'appel ${i + 1}">↑</a>`).join(" ");
    return `<li id="src-${id}">${noticeSource(sources[id])}${lieux} <span class="src-retours">${retours}</span></li>`;
  });
  const bloc = items.length
    ? `<section class="sources-page" data-pagefind-ignore aria-labelledby="titre-sources"><h2 id="titre-sources">Sources de cette page</h2><ol>${items.join("")}</ol></section>`
    : "";
  return tete + corps.replace("<!--SOURCES-->", bloc);
}
