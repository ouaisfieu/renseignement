// Typographie française appliquée au texte rendu : espaces insécables et apostrophes courbes.
// Les balises, attributs, scripts et styles ne sont pas touchés.
const FINE = "\u202f", INSECABLE = "\u00a0";

const corrige = (t) =>
  t
    .replaceAll("&#39;", "'")
    .replace(/ ([;?!»%€])/g, `${FINE}$1`)
    .replace(/\bp\. (?=\d)/g, `p.${INSECABLE}`)
    .replace(/ :/g, `${INSECABLE}:`)
    .replace(/« /g, `«${FINE}`)
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${FINE}`)
    .replace(/(\p{L})'(?=[\p{L}«\d]|$)/gu, "$1’");

export const typographie = (html) =>
  html
    .split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>)/)
    .map((morceau, i) => (i % 2 ? morceau : corrige(morceau)))
    .join("");
