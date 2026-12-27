// Citer le site et exporter le registre des sources (BibTeX, CSL-JSON, CSV).
import { execSync } from "node:child_process";

export function version() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  try {
    return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "main";
  }
}

const e = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tex = (s = "") => String(s).replace(/\\/g, "\\textbackslash{}").replace(/([&%$#_])/g, "\\$1");
// « consulté en décembre 2026 » n'est pas une date de publication.
const annee = (s) => (/consult/.test(s) ? undefined : String(s ?? "").match(/\b(1[89]|20)\d\d\b/)?.[0]);
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

export const cle = (url) => `rb-${url.split("/").filter(Boolean).join("-") || "accueil"}`;

export function bibtexPage({ titre, url, site }) {
  return `@misc{${cle(url)},
  title        = {{${titre}}},
  howpublished = {${site.titre}},
  year         = {${annee(site.etat)}},
  note         = {État des informations au ${site.etat}, version ${version().slice(0, 7)}},
  url          = {${site.url}${url}}
}`;
}

export function blocCiter({ titre, url, entree, site }) {
  const sha = version();
  const fichier = entree.replace(/^\.\//, "");
  const adresse = `${site.url}${url}`;
  const ouvrir = `${site.depot}/issues/new?title=${encodeURIComponent(`Erreur : ${titre}`)}&body=${encodeURIComponent(`Page : ${adresse}\n\nPhrase à corriger :\n\nSource qui la contredit :\n`)}`;
  return `<section class="citer" data-pagefind-ignore aria-label="Citer, vérifier, corriger">
<details><summary>Citer cette page</summary>
<p>Pour un fait, citez la source d'origine, listée ci-dessus. Pour une analyse, un tableau ou un calcul, citez cette page.</p>
<p class="citer-texte" data-copie>« ${e(titre)} », <cite>${e(site.titre)}</cite>, état au ${e(site.etat)}, version ${sha.slice(0, 7)}, ${e(adresse)}</p>
<pre data-copie><code>${e(bibtexPage({ titre, url, site }))}</code></pre>
</details>
<ul>
<li><a href="${e(`${site.depot}/commits/main/${fichier}`)}">Voir ce qui a changé</a></li>
<li><a href="${e(`${site.depot}/blob/${sha}/${fichier}`)}">Version figée</a></li>
<li><a href="${e(ouvrir)}">Signaler une erreur</a></li>
</ul>
</section>`;
}

const dateCsl = (s) => {
  const an = annee(s);
  if (!an) return undefined;
  const m = String(s).toLowerCase().match(/(?:(\d{1,2})(?:er)? )?([a-zéû]+) (\d{4})/);
  const mois = m ? MOIS.indexOf(m[2]) + 1 : 0;
  return { "date-parts": [[+an, ...(mois && m[3] === an ? [mois, ...(m[1] ? [+m[1]] : [])] : [])]] };
};
const TYPE_CSL = { presse: "article-newspaper", loi: "legislation", justice: "legal_case" };

export const bibtex = (sources) =>
  Object.entries(sources)
    .map(([id, s]) => `@misc{${id},\n  author = {{${tex(s.editeur)}}},\n  title  = {{${tex(s.titre)}}},\n${annee(s.date) ? `  year   = {${annee(s.date)}},\n` : ""}  note   = {${tex(s.date)}},\n  url    = {${s.url}}\n}`)
    .join("\n\n") + "\n";

export const csl = (sources) =>
  JSON.stringify(
    Object.entries(sources).map(([id, s]) => ({
      id,
      type: TYPE_CSL[s.type] || "report",
      title: s.titre,
      [s.type === "presse" ? "container-title" : "publisher"]: s.editeur,
      issued: dateCsl(s.date),
      URL: s.url,
      language: s.langue || "fr",
      note: s.note,
    })),
    null,
    1,
  );

const q = (v) => (/[",\n]/.test(String(v ?? "")) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ""));
export const csvSources = (sources) =>
  [["id", "titre", "editeur", "date", "type", "langue", "acces", "url", "note"], ...Object.entries(sources).map(([id, s]) => [id, s.titre, s.editeur, s.date, s.type, s.langue || "fr", s.acces, s.url, s.note])]
    .map((l) => l.map(q).join(","))
    .join("\n") + "\n";

// Après construction : pour chaque source, la liste des pages qui la citent.
export function citations(pages) {
  const index = {};
  for (const { url, content } of pages) {
    if (!content || !url) continue;
    const titre = content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, "").trim();
    for (const [, id] of content.matchAll(/<li id="src-([^"]+)"/g)) (index[id] ??= []).push({ url, titre });
  }
  return index;
}
