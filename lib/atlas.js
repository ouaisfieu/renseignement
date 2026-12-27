// Atlas des méthodes : une fiche par article de loi avec deux petits graphiques, puis le tableau complet.
const fmt = (n) => new Intl.NumberFormat("fr-BE").format(n);
const e = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const SERVICES = { vsse: "Sûreté (VSSE)", sgrs: "Service militaire (SGRS)" };
const L = 336, H = 92, HAUT = 16, BAS = 14;

function mini(a, cle, annees) {
  const v = a[cle], max = Math.max(...v.map((x) => x || 0));
  const pas = L / annees.length, w = pas - 4;
  const y = (n) => HAUT + (H - HAUT - BAS) * (1 - n / (max || 1));
  const iMax = v.indexOf(max);
  const barres = annees.map((an, i) => {
    const n = v[i], x = i * pas + 2;
    if (n == null) return `<text class="mini-nd" x="${x + w / 2}" y="${H - BAS - 3}" text-anchor="middle">·</text>`;
    // En 2023 la VSSE a fourni son propre comptage, par opération : barre évidée.
    const autre = cle === "vsse" && an === 2023 && a.famille !== "ordinaire";
    const h = Math.max(n ? 1.5 : 0, y(0) - y(n));
    const tip = `${an} · ${SERVICES[cle]} : ${fmt(n)}${autre ? " (comptage du service)" : ""}`;
    return `<rect class="serie-${cle === "vsse" ? 1 : 2}${autre ? " autre-compte" : ""}" x="${x}" y="${y(0) - h}" width="${w}" height="${h}" rx="1.5"/><rect class="cible" x="${i * pas}" y="0" width="${pas}" height="${H - BAS}" data-tip="${e(tip)}"/>`;
  });
  const dernier = v.length - 1;
  const etiquette = (i) => (v[i] ? `<text class="valeur" x="${Math.min(Math.max(i * pas + pas / 2, 14), L - 14)}" y="${y(v[i]) - 4}" text-anchor="middle">${fmt(v[i])}</text>` : "");
  // Deux barres voisines : on n'écrit les deux valeurs que si elles ne se chevauchent pas.
  const voisines = dernier - iMax === 1 && max >= 100 && y(v[dernier] || 0) - y(max) < 12;
  const labels = etiquette(dernier) + (max && iMax !== dernier && !voisines ? etiquette(iMax) : "");
  const resume = `${SERVICES[cle]}, ${a.nom} : ${annees.map((an, i) => `${an} ${v[i] == null ? "non publié" : v[i]}`).join(", ")}`;
  return `<div class="mini"><p><span class="puce serie-${cle === "vsse" ? 1 : 2}"></span>${SERVICES[cle]}</p><svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${e(resume)}"><line class="axe" x1="0" x2="${L}" y1="${H - BAS}" y2="${H - BAS}"/>${barres.join("")}${labels}<text class="tick" x="2" y="${H - 1}">${annees[0]}</text><text class="tick" x="${L - 2}" y="${H - 1}" text-anchor="end">${annees[dernier]}</text></svg></div>`;
}

export const fiches = (d) =>
  Object.entries(d.familles)
    .map(([f, fam]) => {
      const liste = Object.entries(d.articles).filter(([, a]) => a.famille === f);
      if (!liste.length) return "";
      return `<section class="famille"><h2 id="${f}">${fam.nom}</h2><p>${fam.qui}</p><div class="methodes">${liste
        .map(([id, a]) => `<article class="methode" id="${id}"><h3>${e(a.nom)}</h3><p class="methode-art">Article ${a.article} de la loi organique</p><p>${e(a.dit)}</p>${mini(a, "vsse", d.annees)}${mini(a, "sgrs", d.annees)}</article>`)
        .join("")}</div></section>`;
    })
    .join("");

// Teinte proportionnelle au maximum de la ligne : on lit l'évolution d'une méthode, pas la comparaison entre méthodes.
const ligne = (a, cle) => {
  const max = Math.max(...a[cle].map((x) => x || 0));
  const cases = a[cle].map((n) => (n == null ? '<td class="nd">–</td>' : `<td style="--p:${max ? Math.round((n / max) * 45) : 0}%">${fmt(n)}</td>`)).join("");
  return `<tr><th scope="row">${e(a.nom)}${a.article ? ` <small>${a.article}</small>` : ""}</th>${cases}</tr>`;
};

const cadre = (titre, entete, annees, renvois, corps, cle) =>
  `<div class="defile"><table class="chaleur chaleur--${cle}"><caption>${titre}</caption><thead><tr><th scope="col">${entete}</th>${annees.map((a) => `<th scope="col">${a}</th>`).join("")}</tr></thead>${corps}<tfoot><tr><th scope="row">Source</th>${annees.map((a) => `<td>[@${renvois[a][0]}|p. ${renvois[a][1]}]</td>`).join("")}</tr></tfoot></table></div>`;

export function tableau(d, cle) {
  const corps = Object.keys(d.familles).map((f) => {
    const l = Object.values(d.articles).filter((a) => a.famille === f);
    const total = d.totaux[f] ? `<tr class="total"><th scope="row">Total imprimé dans le rapport</th>${d.totaux[f][cle].map((n) => `<td>${n == null ? "–" : fmt(n)}</td>`).join("")}</tr>` : "";
    return `<tbody><tr class="groupe"><th scope="rowgroup" colspan="${d.annees.length + 1}">${d.familles[f].nom}</th></tr>${l.map((a) => ligne(a, cle)).join("")}${total}</tbody>`;
  });
  return cadre(`${SERVICES[cle]} : nombre de demandes ou d'autorisations par an`, "Méthode", d.annees, d.renvois, corps.join(""), cle);
}

export function menaces(d, cle) {
  const m = d.menaces;
  const lignes = Object.values(m.lignes).filter((a) => a[cle].some((n) => n != null));
  return cadre(`${SERVICES[cle]} : menaces invoquées dans les autorisations`, "Menace", m.annees, m.renvois, `<tbody>${lignes.map((a) => ligne(a, cle)).join("")}</tbody>`, cle);
}

export function csv(d, sources) {
  const q = (v) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const lignes = [["annee", "service", "famille", "article", "methode", "nombre", "source", "pages", "url"]];
  for (const a of Object.values(d.articles))
    for (const s of ["vsse", "sgrs"])
      d.annees.forEach((an, i) => {
        const [src, pages] = d.renvois[an];
        lignes.push([an, s.toUpperCase(), a.famille, a.article, a.nom, a[s][i], sources[src].titre, pages, sources[src].url]);
      });
  for (const a of Object.values(d.menaces.lignes))
    for (const s of ["vsse", "sgrs"])
      d.menaces.annees.forEach((an, i) => {
        const [src, pages] = d.menaces.renvois[an];
        lignes.push([an, s.toUpperCase(), "menace", "", a.nom, a[s][i], sources[src].titre, pages, sources[src].url]);
      });
  return lignes.map((l) => l.map(q).join(",")).join("\n") + "\n";
}
