# Renseignement belge, pièces à l'appui

Site statique sur le renseignement et le contre-espionnage en Belgique : institutions, droit, menaces, affaires, histoire, analyses, guides pratiques, données, chronologie, glossaire et registre des sources. Chaque fait important renvoie à une source publique.

Adresse : https://ouaisfieu.github.io/renseignement/

## Démarrer

```sh
npm ci
npm run dev        # serveur local avec rechargement
npm run build      # construit _site/ et l'index de recherche
npm run verifier   # liens, ancres, références et sources orphelines
```

Node 20 ou plus récent. Aucun service externe n'est appelé, ni à la construction ni à la lecture.

## Où sont les choses

| Dossier | Contenu |
|---|---|
| `src/institutions`, `droit`, `menaces`, `affaires`, `histoire`, `analyses`, `guides` | Les pages, en Markdown |
| `src/_data/sources.yaml` | Le registre des sources |
| `src/_data/graphiques.yaml` | Les séries chiffrées, qui produisent les graphiques et les CSV |
| `src/_data/methodes.yaml` | L'atlas des méthodes, contrôlé contre les totaux imprimés dans les rapports |
| `src/_data/recommandations.yaml` | Le suivi des recommandations du Comité R |
| `src/_data/enquetes.yaml` | L'index des enquêtes du Comité R |
| `src/_data/constats.yaml` | La comparaison des affaires |
| `src/_data/croisement.yaml` | Le contrôle des trois documents de départ |
| `src/_data/journal.yaml` | Le journal des modifications, qui alimente aussi le flux |
| `src/_data/chronologie.yaml`, `glossaire.yaml`, `zones.yaml` | Chronologie, glossaire, questions ouvertes |
| `lib/` | Notes de source, graphiques SVG, typographie |

## Écrire une page

Citer une source : `[@ir2025]` ou, avec une page, `[@ir2025|p. 42]`. Pour un arrêt, citer le paragraphe : `[@cc-41-2019|B.15.3]`. Les paragraphes « A. » résument les parties, les « B. » donnent la position de la Cour. L'identifiant doit exister dans `sources.yaml`, sinon la construction échoue. La liste des sources de la page est générée.

Séparer les registres :

```md
::: analyse Titre facultatif
Une interprétation.
:::

::: ecart
Deux sources se contredisent.
:::

::: ombre
Ce qui a été cherché sans être trouvé.
:::
```

Insérer un graphique : `{% graphique "bim-services" %}`.

Chaque source porte un champ `acces` : `lu`, `partiel` ou `reprise` (connue par un document intermédiaire, à recontrôler).

## Tenir le site à jour

1. Ajouter la source dans `sources.yaml`, avec ce qui a été lu.
2. Corriger la page, puis la chronologie ou les zones d'ombre si la question est tranchée.
3. Écrire une entrée en tête de `journal.yaml`. Une correction dit ce qui était faux.
4. Lancer `npm run build`, puis `npm run verifier`.

## Publication

Le workflow `.github/workflows/site.yml` construit et vérifie le site à chaque pull request, puis le publie sur GitHub Pages à chaque ajout sur `main`.

## Règles éditoriales

Voir la page Méthode : personnes nommées, présomption d'innocence, corrections. Les textes ont été rédigés avec une intelligence artificielle et doivent être vérifiés avant d'être cités.
