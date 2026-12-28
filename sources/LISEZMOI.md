# Site de Lucie Delhaye : sources

Le site en ligne est à la racine du dépôt (index.html et assets/). Il est fabriqué depuis ce dossier.

## Changer un texte, un tarif, une couleur
1. `npm install` dans ce dossier (Three.js, esbuild, polices).
2. Modifier `src/page.html` (textes), `src/style.css` (design), `src/app.js` (tarifs, zones, rendez-vous).
3. `node build.mjs` : le site complet sort dans `dist/`, à copier à la racine du dépôt.

## Changer le décor 3D
- `cabinet.py` : pièce et objets, lumière calculée par Blender (`pip install bpy`, Python 3.13), puis `decor-lumiere.py` (KC=1.68 KS=1.05 TEINTE=0.965,1.0,1.09).
- `src/scene/postures.js` : gestes et exercices du mannequin. `src/scene/scene.js` : cadrages et enchaînements.
- `node vues.mjs` refait les images fixes affichées quand la 3D n'est pas disponible.

## Contrôles
`node fonctions.mjs` vérifie les interactions, les tarifs, l'accessibilité, le téléphone et le repli sans 3D.

## À la mise en ligne définitive
Retirer la balise `noindex` (build.mjs), le `robots.txt`, le panneau Maquette, les étiquettes « à confirmer » et l'onglet de démonstration.
Tarifs INAMI : circulaire OA 2026/348 du 24/12/2026, à revoir chaque 1er janvier.
