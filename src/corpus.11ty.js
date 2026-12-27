export const data = { permalink: "/donnees/corpus.json", eleventyExcludeFromCollections: true, layout: false };
export const render = ({ site, sources, chronologie, glossaire, graphiques, methodes, recommandations, croisement, zones, enquetes, constats, journal }) =>
  JSON.stringify({ titre: site.titre, etat: site.etat, sources, chronologie, glossaire, graphiques, methodes, recommandations, croisement, zones, enquetes, constats, journal }, null, 1);
