<!-- Document rédigé avec l'assistance de l'IA (Claude Code), conformément à la mention d'origine requise par docs/02_documentation/01_modalitesUsageEtConventions.md. Plan de conception établi à partir d'une demande utilisateur explicite (2026-11-30) ; il précède la mise à jour des documents normatifs et le développement. -->

# Conception — Filtre par motif de dépendance sur l'écran Obsolescence (US-068 / RG-068)

## Statut du document

Ce document décrit une évolution ajoutant, sur l'écran Obsolescence, un filtre textuel par motif de référence de dépendance : lorsqu'il est renseigné, seuls les projets dont l'audit retenu comporte une dépendance correspondante sont affichés, et chaque tuile restitue la ou les versions constatées de ces dépendances.

Comme `plan_16_navigationFiltrageEtVues.md` à `plan_22_modeAuthentification.md`, ce fichier est une exception à la règle générale (les évolutions postérieures à la Phase 15 sont normalement tracées sous forme d'entrées « Étape N » du [rapport de développement](../04_rapports/rapportDeDeveloppement.md)).

Statut : l'analyse du besoin et les quatre arbitrages du §2 ont été validés par l'utilisateur le 2026-11-30 ; l'utilisateur a ensuite demandé dans le même échange la rédaction de ce plan et son développement (« Rédige le plan et développe le »), interprétés comme autorisation d'enchaîner les incréments du §11, chacun compilé et testé avant le suivant. La validation humaine de l'étape de développement correspondante reste requise, tracée par l'Étape 46 du [rapport de développement](../04_rapports/rapportDeDeveloppement.md).

## Sommaire

1. [Objet](#1-objet)
2. [Décisions actées](#2-décisions-actées)
3. [Périmètre et identifiants d'exigence proposés](#3-périmètre-et-identifiants-dexigence-proposés)
4. [Règle de gestion proposée](#4-règle-de-gestion-proposée)
5. [Moteur de jugement](#5-moteur-de-jugement)
6. [Écran Obsolescence](#6-écran-obsolescence)
7. [Bouchon TypeScript](#7-bouchon-typescript)
8. [Impacts sur le modèle de données](#8-impacts-sur-le-modèle-de-données)
9. [Impacts documentaires](#9-impacts-documentaires)
10. [Impacts sur les tests](#10-impacts-sur-les-tests)
11. [Découpage en incréments](#11-découpage-en-incréments)
12. [Vérification de bout en bout](#12-vérification-de-bout-en-bout)
13. [Points restant ouverts](#13-points-restant-ouverts)

## 1. Objet

Demande initiale de l'utilisateur (2026-11-30) : « Un filtre de recherche dans l'écran d'obsolescence. Quand celui-ci est renseigné avec un pattern, seules les applications avec une dépendance correspondante sont affichées et le numéro de version de la dépendance dans l'application est affiché. »

L'écran Obsolescence ([obsolescence.component.ts](../../src/app/ecrans/obsolescence/obsolescence.component.ts), US-051) ne permet pas aujourd'hui de répondre à la question « quels projets utilisent telle dépendance, et dans quelle version ? ». La recherche transversale (US-021, `IndexRechercheUtils.rechercher`) y répond partiellement, mais hors de cet écran, sans ses filtres (groupe/projet, date, bornes min/max, Top 10) ni sa restitution en tuiles.

Corrections et précisions apportées à la demande lors de l'analyse :

- « application » s'entend au sens de « projet » du référentiel documentaire ;
- la correspondance porte sur la **référence** de la dépendance (`Dependance.reference`, ex. `org.springframework:spring-core`, `java`), jamais sur la version ni sur le manifeste ;
- un projet peut porter plusieurs dépendances correspondantes (motif large, ex. `spring`) ou une même référence dans plusieurs manifestes en versions différentes ([RG-050](../02_documentation/05_reglesGestion.md#seuils-référentiels-et-historisation), modifié le 2026-08-28) : toutes sont restituées ;
- les dépendances examinées sont celles de l'**audit retenu** de chaque projet par l'écran (dernier audit régulier à la date du filtre).

## 2. Décisions actées

Arbitrées par l'utilisateur le 2026-11-30 (options recommandées retenues) :

1. **Syntaxe du motif : inclusion simple, ou glob si le motif contient `*`.** Sans `*` : inclusion simple, insensible à la casse et aux accents, comme la recherche transversale. Avec `*` : glob ancré, même syntaxe que les motifs de `reglesDependances` (`ParametresJugementUtils.correspondMotifGlob`), lui aussi insensible à la casse et aux accents.
2. **Restitution sur la tuile** : liste des couples `référence version` correspondants sous la ligne du nom, au plus trois lignes puis « + N autre(s) », liste complète dans l'infobulle ; lignes correspondantes mises en évidence dans la modale de détail. Ajustement postérieur du 2026-11-30 : la tuile affiche désormais `artifactId:version`, sans `groupId`, l'infobulle conservant `référence version` (cf. Étape 46 du [rapport de développement](../04_rapports/rapportDeDeveloppement.md), sous-section « Ajustement post-validation »).
3. **Persistance locale transitoire** : comme le Top 10 (RG-065), le motif n'entre jamais dans une vue enregistrée (RG-027) et est réinitialisé à chaque entrée sur l'écran ; aucune migration.
4. **Barres de catégorie inchangées** : toujours calculées sur toutes les dépendances de l'audit retenu (RG-051) ; le filtre ne fait que sélectionner les projets et ajouter la restitution des versions.

Décisions de conception proposées (à valider) :

5. **Aucune longueur minimale du motif** (contrairement à la recherche transversale, plafonnée et indexée sur tout l'historique) : le filtrage porte sur le seul audit retenu de chaque projet, volume borné par RNF-006.
6. **Plafond d'affichage à trois lignes** sur la tuile, constante de présentation (non un seuil de référentiel).
7. **Version restituée brute**, telle que constatée (préfixe `^`/`~` conservé) : c'est l'information que l'utilisateur retrouverait dans le manifeste.
8. **Dédoublonnage** des couples `référence version` identiques (même coordonnée déclarée dans deux manifestes à la même version), tri par référence puis version.

## 3. Périmètre et identifiants d'exigence proposés

Derniers identifiants intégrés aux documents normatifs à la date de rédaction : `US-067`, `RG-067` ; `US-066` / `RG-066` restent réservés par `plan_19_auditAccesMembresPartis.md`, non intégré.

| exigence | intitulé proposé | priorité |
|---|---|---|
| US-068 | Filtrer l'écran Obsolescence par un motif de référence de dépendance et visualiser la version utilisée par chaque projet | Should have (à confirmer) |
| RG-068 | Règle du filtre par motif de dépendance de l'écran Obsolescence (syntaxe, sélection, combinaison, restitution, persistance) | — |

## 4. Règle de gestion proposée

RG-068 :

1. Un champ texte « Dépendance » est ajouté à la barre de filtres complémentaires de l'écran Obsolescence.
2. Le motif est débarrassé de ses espaces de tête et de queue ; un motif vide désactive le filtre. La comparaison est insensible à la casse et aux accents. Sans `*`, une référence correspond si elle contient le motif ; avec `*`, si elle correspond au glob ancré (seul `*` est spécial).
3. Filtre actif : seuls les projets dont l'audit retenu comporte au moins une dépendance correspondante sont affichés ; un projet sans audit retenu ou sans constat `gitlab.dependances` est exclu.
4. Le filtre s'applique en ET avec le filtre groupe/projet mutualisé (RG-053), la date et les bornes min/max par catégorie ; le Top 10 (RG-065) s'applique après lui. Le bandeau (médianes, décompte) suit le sous-ensemble affiché ; le bandeau rappelle le motif actif.
5. Chaque tuile restitue les couples `référence version` correspondants, dédoublonnés et triés par référence puis version, au plus trois, suivis de « + N autre(s) » ; la liste complète figure dans l'infobulle de la tuile. Les barres de catégorie sont inchangées. Ajustement postérieur du 2026-11-30 : la tuile affiche désormais `artifactId:version`, sans `groupId`, l'infobulle conservant `référence version` (cf. Étape 46 du [rapport de développement](../04_rapports/rapportDeDeveloppement.md), sous-section « Ajustement post-validation »).
6. Dans la modale de détail, les lignes du tableau des dépendances correspondant au motif sont mises en évidence, sans filtrage du tableau.
7. L'export PNG restitue l'écran tel qu'affiché, motif et versions compris.
8. Le motif est une donnée locale transitoire de l'écran, jamais persistée dans une vue enregistrée (RG-027), réinitialisée à chaque entrée sur l'écran.
9. Pur calcul d'affichage : aucune donnée persistée, aucune commande native, aucun changement de schéma (RG-011).

## 5. Moteur de jugement

Nouveau fichier `src/app/services/sansetat/jugement/filtre-dependance.utils.ts`, classe à membres statiques `FiltreDependanceUtils`, fonctions pures sans effet de bord :

- `normaliserMotif(motif: string): string | null` : motif normalisé (trim, minuscules, accents repliés via `IndexRechercheUtils.replierAccents`), `null` si vide ;
- `correspond(motifNormalise: string, reference: string): boolean` : inclusion simple ou glob ancré (`ParametresJugementUtils.correspondMotifGlob`) sur la référence normalisée ;
- `selectionner(dependances, motifNormalise): readonly DependanceCorrespondante[]` : couples `{ reference, version }` correspondants, dédoublonnés, triés par référence puis version (comparaison relationnelle brute, pour un rendu déterministe).

`IndexRechercheUtils` relevant de `services/avecetat/recherche/`, la fonction de repli des accents (statique, pure) ne peut y être importée depuis `sansetat/` sans inverser le sens de dépendance : elle est dupliquée sous `FiltreDependanceUtils`, comme l'a déjà fait `ExportImageUtils` (`export-image.utils.ts`) pour la même raison.

## 6. Écran Obsolescence

[obsolescence.component.ts](../../src/app/ecrans/obsolescence/obsolescence.component.ts) :

- signal `filtreDependance` (chaîne saisie) et `computed` `motifDependance` (motif normalisé ou `null`) ;
- `LigneObsolescence` : nouveau champ `dependances` (dépendances de l'audit retenu, déjà obtenues par `AgregationThemeFicheProjetUtils.regrouper`) ;
- `computed` intermédiaire associant à chaque ligne ses dépendances correspondantes ; `projetsAffiches` exclut les lignes sans correspondance lorsque le motif est actif ;
- `TuileObsolescence` : champs `dependancesCorrespondantes` (au plus trois), `nombreDependancesMasquees` et infobulle complétée ;
- `LigneDetailDependance` : champ `correspondMotif`, pour la mise en évidence en modale ;
- message de grille vide dédié lorsque aucun projet ne porte de dépendance correspondante (message générique conservé si ces projets sont écartés par un autre filtre).

[obsolescence.component.html](../../src/app/ecrans/obsolescence/obsolescence.component.html) et `.scss` : champ `#obsolescence-filtre-dependance` (type `search`) après le filtre de date, parmi les filtres complémentaires, liste `.obsolescence__dependances` sur la tuile, rappel du motif dans le bandeau, classe `.obsolescence-detail__correspondance` en modale.

## 7. Bouchon TypeScript

Aucune modification attendue : le jeu de démonstration porte déjà des dépendances Maven et npm variées (`org.springframework:*`, `log4j-core`, `java`…). À compléter seulement si le parcours E2E l'exige.

## 8. Impacts sur le modèle de données

Aucun : pas de champ persisté, pas de modification de `VERSION_FILTRES_OBSOLESCENCE` ni de `VERSION_SCHEMA_COURANTE`.

## 9. Impacts documentaires

| fichier | modification |
|---|---|
| `02_documentation/04_casUsage.md` | ligne US-068, matrice de couverture des objectifs |
| `02_documentation/05_reglesGestion.md` | RG-068, matrice écran → RG (Écran Obsolescence), traçabilité RG → US |
| `02_documentation/08_arborescenceNavigation.md` | US-068 dans la matrice écrans / user stories |
| `02_documentation/09_maquettes.md` | champ « Dépendance », mention du bandeau, liste sur la tuile, mise en évidence en modale |
| `02_documentation/13_conceptionDetaillee.md` | utilitaire `FiltreDependanceUtils` |
| `02_documentation/20_guideUtilisateur.md` | renvoi vers le guide du site, RG-068 |
| `guide-utilisateur.md` (site documentaire) | paragraphe dédié au filtre dans la section Obsolescence |
| `04_rapports/rapportDeDeveloppement.md` | Étape 46, décisions arbitraires listées |

## 10. Impacts sur les tests

- Jest, `filtre-dependance.utils.spec.ts` (Moteur de jugement, seuil 90 %) : motif vide ou fait d'espaces, inclusion, casse et accents, glob en tête/milieu/fin, glob ancré ne correspondant pas à une simple inclusion, caractères spéciaux d'expression régulière, dédoublonnage, tri, même référence en plusieurs versions.
- Jest, `obsolescence.component.spec.ts` : filtrage des tuiles, exclusion d'un projet sans dépendance, restitution des versions et plafond à trois lignes, infobulle, combinaison avec le Top 10, médianes/décompte, mise en évidence en modale, motif vidé.
- E2E (`e2e/parcours-complet.spec.ts`) : saisie d'un motif sur l'écran Obsolescence, vérification du décompte réduit et de la version affichée sur une tuile, puis effacement.

## 11. Découpage en incréments

1. **Moteur de jugement** : `FiltreDependanceUtils` et ses tests unitaires.
2. **Écran Obsolescence** : composant, gabarit, styles, tests du composant, parcours E2E.
3. **Documentation** : documents normatifs, guide utilisateur, rapport de développement, puis relecture isolée par un sous-agent dédié.

## 12. Vérification de bout en bout

- `npm test`, `npm run typecheck`, ESLint sur les fichiers modifiés, `npx ng build`.
- `npm run test:e2e`.
- Sous `npm start` (bouchon) : motifs `spring`, `log4j-core`, `org.springframework:*`, `java`, combinaison avec le Top 10 et un filtre de groupe, ouverture de la modale.

## 13. Points restant ouverts

1. Priorité MoSCoW de US-068 à confirmer.
2. Plafond de trois lignes et absence de longueur minimale (décisions 5 et 6) à confirmer.
3. Repli des accents désormais présent en trois exemplaires (`IndexRechercheUtils`, `ExportImageUtils`, `FiltreDependanceUtils`) : une mutualisation dans un utilitaire `sansetat/` partagé reste une refactorisation hors périmètre, à arbitrer.
4. Capture `docs/assets/captures/obsolescence.png` du guide utilisateur non régénérée (script Playwright local non versionné) : le filtre inactif ne change pas l'aspect par défaut de l'écran, hormis le nouveau champ de saisie.
