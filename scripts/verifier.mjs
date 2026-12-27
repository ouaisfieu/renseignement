// Contrôles après construction : liens et ancres internes, références non résolues,
// identifiants en double, sources orphelines. Sort en erreur si le site est incohérent.
import fs from "node:fs";
import path from "node:path";
import * as yaml from "js-yaml";

const SITE = "_site";
const BASE = process.env.PREFIXE || "/renseignement/";
const erreurs = [];

const parcours = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? parcours(path.join(d, f.name)) : [path.join(d, f.name)]));
const pages = parcours(SITE).filter((f) => f.endsWith(".html") && !f.includes("/pagefind/") && !path.basename(f).startsWith("google"));
const contenu = new Map(pages.map((p) => [p, fs.readFileSync(p, "utf8")]));
const ids = new Map([...contenu].map(([p, h]) => [p, [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])]));

const cible = (url) => {
  const rel = decodeURI(url.slice(BASE.length));
  const f = path.join(SITE, rel);
  return rel === "" || rel.endsWith("/") ? path.join(f, "index.html") : f;
};

const citees = new Set();
for (const [page, html] of contenu) {
  if (/\[@[a-z0-9-]+/.test(html)) erreurs.push(`${page} : référence non transformée`);
  // Les notices BibTeX contiennent des accolades doublées.
  if (/>\s*:::|\{%|\{\{/.test(html.replace(/<pre data-copie>[\s\S]*?<\/pre>/g, ""))) erreurs.push(`${page} : balise de gabarit visible`);
  if ((html.match(/<h1/g) || []).length !== 1) erreurs.push(`${page} : il faut un titre h1, et un seul`);
  const doubles = ids.get(page).filter((x, i, l) => l.indexOf(x) !== i);
  if (doubles.length) erreurs.push(`${page} : identifiants en double (${[...new Set(doubles)].join(", ")})`);
  for (const [, id] of html.matchAll(/href="#src-([^"]+)"/g)) citees.add(id);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(href)) continue;
    const [url, ancre] = href.split("#");
    if (url && !url.startsWith(BASE)) { erreurs.push(`${page} : lien hors préfixe ${href}`); continue; }
    const fichier = url ? cible(url) : page;
    if (!fs.existsSync(fichier)) { erreurs.push(`${page} : lien cassé ${href}`); continue; }
    if (ancre && !ids.get(fichier)?.includes(ancre)) erreurs.push(`${page} : ancre absente ${href}`);
  }
}

const sources = yaml.load(fs.readFileSync("src/_data/sources.yaml", "utf8"));
for (const [id, s] of Object.entries(sources)) {
  for (const champ of ["titre", "editeur", "date", "url", "type", "acces"]) if (!s[champ]) erreurs.push(`source ${id} : champ ${champ} manquant`);
  if (!citees.has(id)) console.warn(`Avertissement : la source ${id} n'est citée nulle part`);
}

// Les lignes de l'atlas doivent retomber sur les totaux imprimés, sauf écarts déjà signalés au lecteur.
const m = yaml.load(fs.readFileSync("src/_data/methodes.yaml", "utf8"));
for (const [famille, services] of Object.entries(m.totaux))
  for (const [service, totaux] of Object.entries(services))
    totaux.forEach((total, i) => {
      if (total == null) return;
      const somme = Object.values(m.articles).filter((a) => a.famille === famille).reduce((t, a) => t + (a[service][i] || 0), 0);
      const nom = `${famille} ${service} ${m.annees[i]}`;
      if ((somme !== total) !== m.ecarts_connus.includes(nom)) erreurs.push(`atlas : ${nom}, somme ${somme}, total imprimé ${total}`);
    });

console.log(`${pages.length} pages, ${citees.size} sources citées sur ${Object.keys(sources).length}.`);
if (erreurs.length) {
  console.error(erreurs.join("\n"));
  process.exit(1);
}
console.log("Aucune erreur.");
