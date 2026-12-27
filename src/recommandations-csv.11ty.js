import { csv } from "../lib/recommandations.js";
export const data = { permalink: "/donnees/recommandations.csv", eleventyExcludeFromCollections: true, layout: false };
export const render = ({ recommandations, sources }) => csv(recommandations, sources);
