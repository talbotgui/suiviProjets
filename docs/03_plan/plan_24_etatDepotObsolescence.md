<!-- Document rédigé avec l'assistance de l'IA (Claude Code), conformément à la mention d'origine requise par docs/02_documentation/01_modalitesUsageEtConventions.md. Plan de conception établi à partir d'une demande utilisateur explicite (2026-12-07) ; il accompagne la mise à jour des documents normatifs et précède le développement. -->

# Conception — Icônes d'état du dépôt et masquage sur les écrans Obsolescence et Synthèse des audits (US-069 / RG-069)

## Statut du document

Ce document décrit une évolution de l'écran Obsolescence (apparence des boutons de bascule, icônes « sommeil » et « tête de mort » sur les tuiles, bouton de masquage des projets correspondants) et de l'écran Synthèse des audits (mêmes icônes).

Comme `plan_16_navigationFiltrageEtVues.md` à `plan_23_filtreDependanceObsolescence.md`, ce fichier est une exception à la règle générale (les évolutions postérieures à la Phase 15 sont normalement tracées sous forme d'entrées « Étape N » du [rapport de développement](../04_rapports/rapportDeDeveloppement.md)).

Statut : le besoin reformulé et les arbitrages du §2 ont été validés par l'utilisateur le 2026-12-07, qui a ensuite demandé la mise à jour de la documentation. Les documents normatifs de spécification (`04_casUsage.md`, `05_reglesGestion.md`, `08_arborescenceNavigation.md`, `09_maquettes.md`) ont été mis à jour dans le même incrément que ce plan ; la conception détaillée, les guides utilisateur et le rapport de développement l'ont été lors du développement (§9), tracé par l'Étape 47 du [rapport de développement](../04_rapports/rapportDeDeveloppement.md), qui reste soumise à une validation humaine explicite.

Relecture : cette étape documentaire a été relue le 2026-12-07 par un sous-agent dédié, en contexte isolé, avec vérification directe du code existant. Les quatorze constats ont été intégrés. Deux constats majeurs ont été corrigés : le mode de rendu réel des icônes existantes (`<img>` vers un SVG local, et non SVG en ligne, §6), et l'audit retenu par la Synthèse des audits (dernier audit régulier, RG-046). Les autres constats ont été intégrés au plan et aux documents normatifs : date réellement susceptible d'être calendaire (`dernierCommitLe`), seconde cause de divergence entre icône et étiquette de vitalité, nom accessible du bouton de masquage, critère de US-065, descriptions des écrans, mention datée dans RG-064, traçabilité, message de grille vide, ordre des boutons.

## Sommaire

1. [Objet](#1-objet)
2. [Décisions actées](#2-décisions-actées)
3. [Périmètre et identifiants d'exigence](#3-périmètre-et-identifiants-dexigence)
4. [Règle de gestion](#4-règle-de-gestion)
5. [Moteur de jugement](#5-moteur-de-jugement)
6. [Composant d'icône](#6-composant-dicône)
7. [Écran Obsolescence](#7-écran-obsolescence)
8. [Écran Synthèse des audits](#8-écran-synthèse-des-audits)
9. [Impacts documentaires](#9-impacts-documentaires)
10. [Impacts sur le modèle de données et le bouchon](#10-impacts-sur-le-modèle-de-données-et-le-bouchon)
11. [Impacts sur les tests](#11-impacts-sur-les-tests)
12. [Découpage en incréments](#12-découpage-en-incréments)
13. [Vérification de bout en bout](#13-vérification-de-bout-en-bout)
14. [Points restant ouverts](#14-points-restant-ouverts)

## 1. Objet

Demande initiale de l'utilisateur (2026-12-07) : « Le bouton "top10" n'a pas le rendu visuel d'un bouton. Utilise le rendu du bouton "Exporter en PNG". Ajoute, à gauche du nom du projet, une icône "tête de mort" sur la vignette des projets dont le dernier commit date de plus de 6 mois. Ajouter un bouton "Masquer les X" (avec X l'icône "tête de mort") pour masquer ces applications. »

Le besoin a été reformulé puis complété en trois échanges successifs le même jour (icône « sommeil » des projets en stase, coche d'état actif, extension des icônes à la Synthèse des audits). Le résultat consolidé est l'objet des §2 à §4.

## 2. Décisions actées

Arbitrées par l'utilisateur le 2026-12-07 :

1. **Seuil d'inactivité** : `parametres.seuils.vitalite.mourantJours` (180 jours dans `docs/01_besoin/exemple-donnees.json`, soit environ 6 mois), sans nouveau paramètre ni valeur codée en dur.
2. **Date de référence** : l'ancienneté du dernier commit est mesurée à la date de l'audit retenu, et non à la date du jour.
3. **Donnée absente** : sans date de dernier commit dans l'audit retenu, aucune icône « tête de mort » n'est affichée et le projet n'est pas masqué à ce titre.
4. **Coche d'état actif** : les boutons de bascule « Top 10 » et « Masquer » adoptent le style `bouton bouton--marque` du bouton « Exporter en PNG » ; l'état actif est signalé par une coche placée devant le libellé.
5. **Pas de compteur** sur le bouton « Masquer », libellé invariable.
6. **Pas de mention dans le bandeau** du panneau lorsque le masquage est actif (y compris à l'export PNG).
7. **Top 10 après masquage** : le masquage s'applique avant le Top 10, qui conserve sa règle actuelle (RG-065), ex æquo au rang 10 inclus.
8. **État local transitoire** : l'état du masquage n'est jamais persisté dans une vue enregistrée (RG-027), comme le Top 10.
9. **Infobulle** : « Dernier commit : JJ/MM/AAAA (il y a N j) » sur l'icône « tête de mort » et dans l'infobulle de la tuile.
10. **Pictogrammes SVG maison**, dans le style des icônes existantes (langages, authentification), couleur de la charte, libellé accessible, plutôt qu'un emoji ; aucun jeu d'icônes existant ne comporte de « tête de mort » ni de « sommeil », la création des deux pictogrammes est donc une décision arbitraire à valider (§6, §14).
11. **Projet en stase** : icône « sommeil », prioritaire sur l'icône « tête de mort », qui n'est alors jamais affichée.
12. **Bouton « Masquer les [tête de mort] et [sommeil] »** : masque les deux catégories de projets.
13. **Synthèse des audits** : ajout des seules icônes, avec les mêmes règles ; pas de bouton de masquage ; l'étiquette de vitalité existante reste calculée par rapport à la date du jour, une divergence ponctuelle entre icône et étiquette étant acceptée. Cette divergence a deux causes : la date de référence (date du jour pour l'étiquette, date de l'audit pour l'icône) et, sur un projet à plusieurs sources GitLab, le constat lu (l'étiquette ne lit que le premier constat `gitlab.vitalite` de l'audit, l'icône retient la date la plus récente, décision 16) ; toutes deux sont acceptées, l'étiquette restant inchangée conformément au besoin validé.
14. **Pastille « en stase » conservée** sur la Synthèse des audits : la pastille textuelle de la colonne Projet (RG-064) et la nouvelle icône « sommeil » sont affichées toutes deux.

Décisions de conception proposées puis validées par l'utilisateur le 2026-12-07 :

15. **Comparaison au seuil** : un dépôt est inactif dès que son ancienneté **atteint ou dépasse** `mourantJours` (comparaison `>=`), comme l'étiquette « Mourant » de la Synthèse des audits (`SeuilsCouleurUtils.calculerCouleurCroissante`) : même sens de comparaison que cette étiquette. Le jour exact de bascule peut néanmoins différer d'un jour entre les deux restitutions, l'étiquette calculant l'écart sur des instants et l'icône sur des jours civils (§5).
16. **Projet à plusieurs sources GitLab** : la date retenue est la plus récente des dates `dernierCommitLe` des constats `gitlab.vitalite` de l'audit retenu. Un projet n'est donc inactif que si toutes ses sources le sont.
17. **Seuil illisible** : si `parametres.seuils.vitalite` est absent ou invalide (lecture défensive `absent`), aucune icône « tête de mort » n'est affichée ; l'icône « sommeil » reste affichée.
18. **Projet sans audit retenu** : l'icône « sommeil » s'affiche si le projet est en stase, puisqu'elle ne dépend d'aucun constat ; l'icône « tête de mort » ne s'affiche jamais.
19. **Ancienneté négative** (dernier commit postérieur à la date de l'audit, cas limite d'horloges ou de fuseaux décalés) : ramenée à 0, comme `joursDepuis` de la Synthèse des audits.

## 3. Périmètre et identifiants d'exigence

Derniers identifiants intégrés aux documents normatifs à la date de rédaction : `US-068`, `RG-068` ; `US-066` / `RG-066` restent réservés par `plan_19_auditAccesMembresPartis.md`, non intégré.

| exigence | intitulé | priorité |
|---|---|---|
| US-069 | Repérer et masquer les projets en stase ou au dépôt inactif sur l'écran Obsolescence, et les repérer sur la Synthèse des audits | Should have |
| RG-069 | Règle des icônes d'état du dépôt (priorité, seuil, date de référence) et du masquage associé | — |
| RG-065 (modifiée) | Ordre d'application du Top 10 après le masquage RG-069 ; style du bouton et coche d'état actif | — |

## 4. Règle de gestion

RG-069 :

1. Sur la tuile de l'écran Obsolescence et sur la ligne de la Synthèse des audits, au plus une icône d'état du dépôt est affichée à gauche du nom du projet, selon la première condition remplie :
   1. projet qualifié « en stase » (RG-064) : icône « sommeil », indépendamment de tout constat ;
   2. date du dernier commit disponible et ancienneté supérieure ou égale à `parametres.seuils.vitalite.mourantJours` : icône « tête de mort » ;
   3. sinon : aucune icône.
2. L'ancienneté est le nombre de jours écoulés entre la date du dernier commit et la date de l'audit retenu par l'écran (dernier audit régulier à la date du filtre pour l'écran Obsolescence, dernier audit régulier pour la Synthèse des audits, RG-046), ramené à 0 s'il est négatif. La date du dernier commit est la plus récente des dates `dernierCommitLe` des constats `gitlab.vitalite` de cet audit ; sans tel constat, ou si le seuil est illisible, aucune icône « tête de mort » n'est affichée.
3. Les icônes portent un libellé accessible (« Projet en stase », « Dépôt inactif ») ; l'icône « tête de mort » a pour infobulle « Dernier commit : JJ/MM/AAAA (il y a N j) », ligne également ajoutée à l'infobulle de la tuile de l'écran Obsolescence.
4. Sur l'écran Obsolescence, un bouton bascule « Masquer les [tête de mort] et [sommeil] » de la barre de filtres retire de la grille, à l'état actif, les projets portant l'une des deux icônes. Son libellé est invariable, sans compteur ; une coche placée devant le libellé signale l'état actif (`aria-pressed`). Le masquage s'applique après le filtre groupe/projet mutualisé (RG-053), la date, le filtre de dépendance (RG-068) et les bornes min/max par catégorie, et avant le Top 10 (RG-065). Les médianes et le décompte du bandeau suivent le sous-ensemble affiché ; aucune mention du masquage n'est ajoutée au bandeau.
5. L'état du masquage est une donnée locale transitoire de l'écran, jamais persistée dans une vue enregistrée (RG-027), réinitialisée à inactif à chaque entrée sur l'écran.
6. La Synthèse des audits ne propose pas de masquage ; son étiquette de vitalité reste calculée à la date du jour.
7. Le seuil `mourantJours` est relu à chaque affichage : sa modification depuis l'écran de Paramétrage s'applique immédiatement et rétroactivement à tous les audits.
8. Pur calcul d'affichage : aucune donnée persistée, aucune commande native, aucun changement de schéma (RG-011).

Modification de RG-065 : le bouton « Top 10 » adopte le style du bouton « Exporter en PNG », une coche devant le libellé signalant l'état actif ; le Top 10 s'applique également après le masquage RG-069. La règle de classement (ex æquo au rang 10 inclus) est inchangée.

## 5. Moteur de jugement

Nouveau fichier `src/app/services/sansetat/jugement/etat-depot.utils.ts`, classe à membres statiques `EtatDepotUtils`, fonctions pures sans effet de bord :

- `dateDernierCommit(resultats): string | undefined` : plus récente des dates `dernierCommitLe` des constats `gitlab.vitalite` ;
- `calculer(enStase, dernierCommitLe, dateAudit, seuils): EtatDepot` : résultat discriminé par `type` (`enStase`, `inactif` portant `dernierCommitLe` et `joursDepuisDernierCommit`, `aucun`), selon l'ordre de priorité de RG-069.

Les deux écrans ne retiennent que des audits réguliers (`auditRetenu` de l'écran Obsolescence, `DernierAuditRegulierUtils` pour la Synthèse des audits, RG-046) : la date de l'audit est donc toujours un horodatage complet. C'est `dernierCommitLe` qui peut être soit une date calendaire `AAAA-MM-JJ` (cas du jeu d'exemple `exemple-donnees.json` et du bouchon), soit un horodatage complet. Le calcul de l'écart compare des jours civils, sans jamais passer par `new Date('AAAA-MM-JJ')` : convention retenue (validée le 2026-12-07), le jour civil d'un horodatage est son jour UTC, puis l'écart est calculé sur des triplets `Date.UTC`. Précision issue de la relecture du développement : `committed_date` de GitLab porte le décalage horaire du committeur (RFC 3339), un simple `slice(0, 10)` donnerait donc son jour local ; l'horodatage est ramené à son instant UTC (`DateCalendaireUtils.jourCivil`), comme `tronquer_date_utc` du connecteur natif, une date calendaire restant traitée par chaîne. La date affichée dans l'infobulle est mise en forme par `DateCalendaireUtils.formaterFr` après extraction du jour civil.

## 6. Composant d'icône

Nouveau composant de présentation `SqmIconeEtatDepotComponent` (`src/app/composants/icone-etat-depot/`), sur le patron de `SqmIconeLangageComponent` et `SqmIconeAuthentificationComponent` : entrée `variante` (`sommeil` | `inactif`), entrée `taille`, libellé accessible et infobulle optionnelle. Ces deux composants rendent un `<img>` pointant vers un fichier SVG local (`public/langages/`, `public/authentification/`), avec repli textuel en cas d'échec de chargement ; aucun SVG en ligne n'existe dans `src/app`.

Mode de rendu retenu (validé par l'utilisateur le 2026-12-07) : deux pictogrammes maison `public/etat-depot/sommeil.svg` et `public/etat-depot/inactif.svg`, rendus en `<img>` avec repli textuel, sur le patron existant, compatible avec la CSP stricte. L'alternative, un SVG en ligne dans le gabarit, serait un écart assumé à ce patron.

Le composant est réutilisé dans le libellé du bouton de masquage, où ses icônes et la coche sont décoratives (`aria-hidden`) : le nom accessible du bouton est fixé explicitement (`aria-label` « Masquer les dépôts inactifs et les projets en stase »), l'état étant porté par `aria-pressed`. Même principe pour la coche du bouton « Top 10 ».

## 7. Écran Obsolescence

[obsolescence.component.ts](../../src/app/ecrans/obsolescence/obsolescence.component.ts) :

- `LigneObsolescence` et `TuileObsolescence` : nouveau champ `etatDepot` ;
- signal `masquageEtatDepotActif` et méthode `basculerMasquageEtatDepot()` ;
- `computed` intermédiaire entre `projetsAffiches` et le Top 10, excluant les lignes dont `etatDepot.type` vaut `enStase` ou `inactif` quand le masquage est actif ;
- infobulle de la tuile complétée de la ligne « Dernier commit… » pour un dépôt inactif.

[obsolescence.component.html](../../src/app/ecrans/obsolescence/obsolescence.component.html) et `.scss` :

- boutons `#obsolescence-bouton-top10` et nouveau `#obsolescence-bouton-masquer-etat-depot` en `bouton bouton--marque`, coche affichée devant le libellé à l'état actif ;
- l'actuelle classe `.obsolescence__bouton-top10--actif`, qui signale l'état actif par le fond de marque, devient sans objet et est retirée ;
- icône insérée en tête de `.obsolescence__ligne-nom` ;
- ordre des boutons de la barre de filtres : « Masquer… », « Top 10 », « Exporter en PNG » (choix de présentation, non exprimé dans le besoin).

Un masquage qui vide la grille fait afficher le message générique existant « Aucun projet ne correspond aux filtres. » (`messageGrilleVide`), cohérent avec l'absence de mention du masquage dans le bandeau.

## 8. Écran Synthèse des audits

[synthese-audits.component.ts](../../src/app/ecrans/synthese-audits/synthese-audits.component.ts) : nouveau champ d'état du dépôt sur la ligne, calculé par `EtatDepotUtils` à la date du dernier audit régulier. L'icône est rendue en tête de la cellule « Projet » du tableau dense : le mécanisme exact (nouveau type de segment de cellule ou entrée dédiée de `SqmTableauDenseComponent`) et l'ordre relatif de l'icône et de l'actuelle pastille « en stase », déjà rendue avant le nom dans la même cellule, sont arrêtés au développement, sans dépendance du composant générique envers le Moteur de jugement.

## 9. Impacts documentaires

| fichier | modification | incrément |
|---|---|---|
| `02_documentation/04_casUsage.md` | ligne US-069, mention datée dans le critère de US-065, note de fin de tableau, matrice de couverture | spécification (fait) |
| `02_documentation/05_reglesGestion.md` | RG-069, modification de RG-065, mention datée de la pastille de la Synthèse des audits dans RG-064, descriptions et matrice écran → RG, traçabilité RG → US | spécification (fait) |
| `02_documentation/08_arborescenceNavigation.md` | US-069 pour Obsolescence et Synthèse des audits | spécification (fait) |
| `02_documentation/09_maquettes.md` | barre de filtres et grille de l'écran Obsolescence, tableau de la Synthèse des audits | spécification (fait) |
| `02_documentation/13_conceptionDetaillee.md` | utilitaire `EtatDepotUtils`, composant `SqmIconeEtatDepotComponent` | développement (fait) |
| `02_documentation/20_guideUtilisateur.md` | renvoi vers le guide du site, RG-069 | développement (fait) |
| `guide-utilisateur.md` (site documentaire) | icônes et bouton de masquage (Obsolescence), icônes (Synthèse des audits) | développement (fait) |
| `04_rapports/rapportDeDeveloppement.md` | Étape 47, décisions arbitraires listées | développement (fait) |

## 10. Impacts sur le modèle de données et le bouchon

Aucun impact sur le modèle : pas de champ persisté, pas de modification de `VERSION_FILTRES_OBSOLESCENCE` ni de `VERSION_SCHEMA_COURANTE`. Le jeu de démonstration du bouchon TypeScript est vérifié au développement : il doit comporter au moins un projet en stase, un projet au dernier commit ancien de plus de `mourantJours` à la date de son dernier audit, et un projet actif, sous peine d'être complété.

## 11. Impacts sur les tests

- Jest, `etat-depot.utils.spec.ts` (Moteur de jugement, seuil 90 %) : priorité de la stase, seuil exactement atteint, juste en deçà, ancienneté négative, absence de constat, plusieurs sources (date la plus récente), seuil absent, `dernierCommitLe` au format calendaire et au format horodatage.
- Jest, composant d'icône : variantes, libellé accessible, infobulle.
- Jest, `obsolescence.component.spec.ts` : icône par tuile, infobulle, bascule du masquage, combinaison avec le Top 10 (toujours appliqué après le masquage, ex æquo inclus), coche et `aria-pressed` des deux boutons, médianes et décompte.
- Jest, `synthese-audits.component.spec.ts` : icône par ligne, coexistence avec l'étiquette de vitalité.
- E2E (`e2e/parcours-complet.spec.ts`) : présence des icônes, activation du masquage et décompte réduit sur l'écran Obsolescence, icône sur la Synthèse des audits.

## 12. Découpage en incréments

1. **Spécification** : ce plan et les documents normatifs de spécification (fait).
2. **Moteur de jugement et composant d'icône** : `EtatDepotUtils`, `SqmIconeEtatDepotComponent` et leurs tests (fait).
3. **Écran Obsolescence** : style des boutons, coche, icônes, masquage, tests du composant, parcours E2E (fait, cf. Étape 47 du rapport de développement).
4. **Écran Synthèse des audits** : icônes, tests du composant, parcours E2E (fait, cf. Étape 47 du rapport de développement).
5. **Documentation de développement** : conception détaillée, guides utilisateur, rapport de développement, puis relecture isolée par un sous-agent dédié (fait, cf. Étape 47 du rapport de développement).

## 13. Vérification de bout en bout

- `npm test`, `npm run typecheck`, ESLint sur les fichiers modifiés, `npx ng build`.
- `npm run test:e2e`.
- Sous `npm start` (bouchon) : icônes sur les deux écrans, masquage combiné au Top 10 et à un filtre de groupe, changement de la date du filtre faisant apparaître ou disparaître une icône « tête de mort », modification de `mourantJours` depuis l'écran de Paramétrage.

## 14. Points restant ouverts

Arbitrés par l'utilisateur le 2026-12-07 : priorité Should have de US-069 ; pictogrammes maison `public/etat-depot/*.svg` rendus en `<img>` (§6) ; jour civil UTC d'un horodatage (§5). Restent ouverts :

1. Dessin des deux pictogrammes, à valider sur rendu.
2. Captures `docs/assets/captures/obsolescence.png` et `synthese-audits.png` régénérées le 2026-12-07 (cf. Étape 47 du rapport de développement) ; les autres captures du guide montrent encore l'interface antérieure au plan_16 (sélecteur de projets, vues enregistrées), hors périmètre de ce plan.
