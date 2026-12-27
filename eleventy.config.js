import fs from "node:fs";
import * as yaml from "js-yaml";
import MarkdownIt from "markdown-it";
import conteneur from "markdown-it-container";
import { appliqueRefs, noticeSource } from "./lib/refs.js";
import { typographie } from "./lib/typographie.js";
import { graphique } from "./lib/graphiques.js";
import * as atlas from "./lib/atlas.js";
import * as reco from "./lib/recommandations.js";
import * as constats from "./lib/constats.js";
import * as enquetes from "./lib/enquetes.js";
import * as citer from "./lib/citer.js";

const charge = (nom) => yaml.load(fs.readFileSync(`./src/_data/${nom}.yaml`, "utf8"));
const BASE = process.env.PREFIXE || "/renseignement/";
const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function (cfg) {
  cfg.addDataExtension("yaml", (c) => yaml.load(c));
  cfg.addPassthroughCopy({
    "src/assets": "assets",
    "google904c7912b51bcbda.html": "google904c7912b51bcbda.html",
    "node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2": "assets/polices/newsreader.woff2",
    "node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-italic.woff2": "assets/polices/newsreader-italique.woff2",
    "node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2": "assets/polices/archivo.woff2",
  });
  cfg.addWatchTarget("./lib/");

  // Dans un tableau Markdown, la barre de [@source|p. 12] couperait la cellule : on l'échappe avant le rendu.
  cfg.addPreprocessor("refs-tableaux", "md", (_, contenu) => contenu.replace(/\[@([a-z0-9-]+)\|/g, "[@$1\\|"));

  cfg.amendLibrary("md", (md) => {
    md.set({ html: true, typographer: false });
    const bloc = (nom, etiquette) =>
      md.use(conteneur, nom, {
        render(tokens, i) {
          if (tokens[i].nesting !== 1) return "</aside>\n";
          const titre = tokens[i].info.trim().slice(nom.length).trim();
          return `<aside class="strate strate--${nom}"><p class="strate-nom">${etiquette}${titre ? ` <span>${md.utils.escapeHtml(titre)}</span>` : ""}</p>\n`;
        },
      });
    bloc("analyse", "Analyse");
    bloc("ombre", "Zone d'ombre");
    bloc("ecart", "Écart entre sources");
    bloc("statut", "Statut");
    md.core.ruler.push("ancres", (etat) => {
      etat.tokens.forEach((t, i) => {
        if (t.type === "heading_open" && t.tag === "h2") t.attrSet("id", slug(etat.tokens[i + 1].content.replace(/\[@[^\]]+\]/g, "")));
      });
    });
    md.renderer.rules.table_open = () => '<div class="defile"><table>\n';
    md.renderer.rules.table_close = () => "</table></div>\n";
  });

  const sources = charge("sources");
  cfg.addTransform("refs", function (html) {
    if (!(this.page.outputPath || "").endsWith(".html")) return html;
    // Les liens internes sont écrits depuis la racine (/droit/…) ; le préfixe de publication est ajouté ici.
    const prefixe = html.replace(/href="\/(?!\/)([^"]*)"/g, (m, chemin) => (`/${chemin}`.startsWith(BASE) ? m : `href="${BASE}${chemin}"`));
    return typographie(appliqueRefs(prefixe, sources, this.page.inputPath));
  });

  cfg.addShortcode("graphique", (id) => {
    const g = charge("graphiques")[id];
    if (!g) throw new Error(`Graphique inconnu : ${id}`);
    return graphique({ ...g, id, csv: `${BASE}donnees/${id}.csv` });
  });
  cfg.addShortcode("atlasFiches", () => atlas.fiches(charge("methodes")));
  cfg.addShortcode("atlasTableau", (service) => atlas.tableau(charge("methodes"), service));
  cfg.addShortcode("atlasMenaces", (service) => atlas.menaces(charge("methodes"), service));
  cfg.addShortcode("recoFrise", () => reco.frise(charge("recommandations")));
  cfg.addShortcode("recoRepartition", (champ) => reco.repartition(charge("recommandations"), champ));
  cfg.addShortcode("recoNombre", (quoi) => reco.nombre(charge("recommandations"), quoi));
  cfg.addShortcode("recoLettres", (quoi, maj) => reco.enLettres(charge("recommandations"), quoi, maj));
  cfg.addShortcode("matriceConstats", () => constats.matrice(charge("constats"), BASE));
  cfg.addFilter("csvConstats", constats.csv);
  cfg.addShortcode("enquetesPeriodes", () => enquetes.periodes(charge("enquetes")));
  cfg.addShortcode("enquetesNombre", (quoi) => enquetes.nombre(charge("enquetes"), quoi));
  cfg.addFilter("csvEnquetes", enquetes.csv);
  cfg.addFilter("urlRapport", enquetes.url);
  cfg.addShortcode("blocCiter", (titre, url, entree, site) => citer.blocCiter({ titre, url, entree, site }));
  cfg.addFilter("bibtexSources", citer.bibtex);
  cfg.addFilter("cslSources", citer.csl);
  cfg.addFilter("csvSources", citer.csvSources);
  cfg.addFilter("jsonld", (o) => JSON.stringify(o).replace(/</g, "\\u003c"));
  cfg.addGlobalData("version", citer.version());

  // Le registre des sources dit quelles pages citent chaque source : il faut attendre que toutes soient écrites.
  cfg.on("eleventy.after", ({ results }) => {
    const registre = "_site/sources/index.html";
    if (!fs.existsSync(registre)) return;
    const index = citer.citations(results);
    const html = fs.readFileSync(registre, "utf8").replace(/<!--CITEE:([a-z0-9-]+)-->/g, (_, id) => {
      const l = index[id] || [];
      if (!l.length) return "";
      const liens = l.map((p) => `<a href="${BASE}${p.url.slice(1)}#src-${id}">${p.titre}</a>`).join(", ");
      return `<details class="citee"><summary>Citée par ${l.length} page${l.length > 1 ? "s" : ""}</summary><p>${liens}</p></details>`;
    });
    fs.writeFileSync(registre, html);
  });
  cfg.addFilter("recoDelai", (r, d) => reco.ans(reco.delai(r, d)));
  cfg.addFilter("noticeSource", noticeSource);
  cfg.addFilter("sourcesDeType", (o, t) => Object.entries(o).filter(([, s]) => s.type === t).sort((a, b) => a[1].editeur.localeCompare(b[1].editeur, "fr")));
  cfg.addFilter("slug", slug);
  const enLigne = new MarkdownIt({ html: true });
  cfg.addFilter("md", (s) => (s ? enLigne.renderInline(String(s)) : ""));
  // Flux Atom : HTML des notes, sans appels de source et avec des adresses complètes.
  cfg.addFilter("journalHtml", (notes, racine) => `<ul>${notes.map((n) => `<li>${enLigne.renderInline(n.texte.replace(/\s*\[@[^\]]+\]/g, "")).replaceAll('href="/', `href="${racine}/`)}</li>`).join("")}</ul>`);
  cfg.addFilter("compte", (o) => (Array.isArray(o) ? o.length : Object.keys(o).length));
  cfg.addFilter("ou", (l, cle, v) => l.filter((x) => x[cle] === v));
  cfg.addFilter("sommaire", (html) => [...(html || "").matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)].map((m) => ({ id: m[1], titre: m[2].replace(/\[@[^\]]+\]|<[^>]+>/g, "") })));
  cfg.addFilter("csv", (g) => {
    const q = (v) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
    return [[g.axe || "annee", ...g.series.map((s) => s.nom)], ...g.points.map((p) => [p.x, ...g.series.map((s) => p[s.cle])])].map((l) => l.map(q).join(",")).join("\n") + "\n";
  });

  for (const c of ["institutions", "droit", "menaces", "affaires", "analyses", "guides", "histoire"])
    cfg.addCollection(c, (api) => api.getFilteredByGlob(`src/${c}/*.md`).sort((a, b) => (a.data.ordre || 99) - (b.data.ordre || 99)));

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    pathPrefix: BASE,
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
