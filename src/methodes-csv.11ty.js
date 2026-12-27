import { csv } from "../lib/atlas.js";
export const data = { permalink: "/donnees/methodes.csv", eleventyExcludeFromCollections: true, layout: false };
export const render = ({ methodes, sources }) => csv(methodes, sources);
