// Graphiques SVG rendus au moment du build : lisibles sans JavaScript, avec tableau de données associé.
const fmt = (n) => new Intl.NumberFormat("fr-BE", { maximumFractionDigits: 1 }).format(n);
const e = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function pas(max) {
  const brut = max / 4;
  const p = 10 ** Math.floor(Math.log10(brut));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= brut);
}

const tableau = (g) => {
  const cols = g.series.map((s) => `<th scope="col">${e(s.nom)}</th>`).join("");
  const lignes = g.points
    .map((p) => `<tr><th scope="row">${e(p.x)}</th>${g.series.map((s) => `<td>${p[s.cle] == null ? "n. d." : fmt(p[s.cle])}</td>`).join("")}</tr>`)
    .join("");
  return `<details class="graph-donnees"><summary>Voir les chiffres</summary><div class="defile"><table><thead><tr><th scope="col">${e(g.axe || "Année")}</th>${cols}</tr></thead><tbody>${lignes}</tbody></table></div></details>`;
};

const legende = (g) =>
  g.series.length > 1
    ? `<ul class="graph-legende">${g.series.map((s, i) => `<li><span class="puce serie-${i + 1}"></span>${e(s.nom)}</li>`).join("")}</ul>`
    : "";

const enveloppe = (g, svg) =>
  `<figure class="graph" id="graph-${g.id}"><figcaption><strong>${e(g.titre)}</strong>${g.sous ? `<span>${g.sous}</span>` : ""}</figcaption>${legende(g)}<div class="graph-cadre">${svg}</div><p class="graph-note">${g.note || ""} <a href="${g.csv}" download>CSV</a></p>${tableau(g)}</figure>`;

const L = 720, H = 300, mg = { g: 62, d: 20, h: 24, b: 30 };

function repere(max, unite) {
  const p = pas(max), haut = Math.ceil(max / p) * p;
  const y = (v) => mg.h + (H - mg.h - mg.b) * (1 - v / haut);
  let s = "";
  for (let v = 0; v <= haut + 1e-6; v += p) {
    s += `<line class="${v === 0 ? "axe" : "grille"}" x1="${mg.g}" x2="${L - mg.d}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${mg.g - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  }
  return { y, s };
}

const colonne = (x, y0, y1, w, cls, tip, arrondi = true) => {
  const h = y0 - y1, r = arrondi ? Math.min(4, h) : 0;
  const d = `M${x},${y0}V${y1 + r}${r ? `Q${x},${y1} ${x + r},${y1}` : ""}H${x + w - r}${r ? `Q${x + w},${y1} ${x + w},${y1 + r}` : ""}V${y0}Z`;
  return `<path class="${cls}" d="${d}" tabindex="0" role="img" aria-label="${e(tip)}" data-tip="${e(tip)}"/>`;
};

export function barres(g) {
  const empile = g.type === "empile";
  const total = (p) => g.series.reduce((a, s) => a + (p[s.cle] || 0), 0);
  const max = Math.max(...g.points.map((p) => (empile ? total(p) : Math.max(...g.series.map((s) => p[s.cle] || 0)))));
  const { y, s } = repere(max);
  const bande = (L - mg.g - mg.d) / g.points.length;
  const nb = empile ? 1 : g.series.length;
  const w = Math.min(24, (bande * 0.8) / nb - 2);
  const ecart = 18; // laisse la place aux étiquettes de deux barres voisines
  let out = s;
  g.points.forEach((p, i) => {
    const cx = mg.g + bande * (i + 0.5);
    if (empile) {
      let bas = 0;
      const actifs = g.series.filter((se) => p[se.cle]);
      actifs.forEach((se, k) => {
        const v = p[se.cle], dernier = k === actifs.length - 1;
        const y0 = y(bas) - (k ? 2 : 0);
        out += colonne(cx - w / 2, y0, y(bas + v), w, `serie-${g.series.indexOf(se) + 1}`, `${p.x} · ${se.nom} : ${fmt(v)}`, dernier);
        bas += v;
      });
      if (bas) out += `<text class="valeur" x="${cx}" y="${y(bas) - 7}" text-anchor="middle">${fmt(bas)}</text>`;
    } else {
      const large = nb * w + (nb - 1) * ecart;
      g.series.forEach((se, k) => {
        const v = p[se.cle];
        const x = cx - large / 2 + k * (w + ecart);
        if (v == null) return;
        out += colonne(x, y(0), y(v), w, `serie-${k + 1}`, `${p.x} · ${se.nom} : ${fmt(v)}`);
        if (g.etiquettes !== false) out += `<text class="valeur" x="${x + w / 2}" y="${y(v) - 6}" text-anchor="middle">${fmt(v)}</text>`;
      });
      if (g.series.every((se) => p[se.cle] == null)) out += `<text class="tick" x="${cx}" y="${y(0) - 8}" text-anchor="middle">n. d.</text>`;
    }
    out += `<text class="tick" x="${cx}" y="${H - 8}" text-anchor="middle">${e(p.x)}</text>`;
  });
  return enveloppe(g, `<svg viewBox="0 0 ${L} ${H}" role="group" aria-label="${e(g.titre)}">${out}</svg>`);
}

export function lignes(g) {
  const max = Math.max(...g.points.flatMap((p) => g.series.map((s) => p[s.cle] || 0)));
  const { y, s } = repere(max);
  const n = g.points.length;
  const x = (i) => mg.g + 24 + ((L - mg.g - mg.d - 48) * i) / (n - 1);
  let out = s;
  g.points.forEach((p, i) => (out += `<text class="tick" x="${x(i)}" y="${H - 8}" text-anchor="middle">${e(p.x)}</text>`));
  g.series.forEach((se, k) => {
    const pts = g.points.map((p, i) => ({ i, v: p[se.cle], x: p.x })).filter((p) => p.v != null);
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1], b = pts[j];
      out += `<line class="trait trait-${k + 1}${b.i - a.i > 1 ? " trait--lacune" : ""}" x1="${x(a.i)}" y1="${y(a.v)}" x2="${x(b.i)}" y2="${y(b.v)}"/>`;
    }
    pts.forEach((p, j) => {
      const tip = `${p.x} · ${se.nom} : ${fmt(p.v)}`;
      out += `<circle class="point serie-${k + 1}" cx="${x(p.i)}" cy="${y(p.v)}" r="5" tabindex="0" role="img" aria-label="${e(tip)}" data-tip="${e(tip)}"/>`;
      if (j === 0 || j === pts.length - 1) out += `<text class="valeur" x="${x(p.i)}" y="${y(p.v) + (se.bas ? 20 : -11)}" text-anchor="middle">${fmt(p.v)}</text>`;
    });
  });
  return enveloppe(g, `<svg viewBox="0 0 ${L} ${H}" role="group" aria-label="${e(g.titre)}">${out}</svg>`);
}

export const graphique = (g) => (g.type === "lignes" ? lignes(g) : barres(g));
