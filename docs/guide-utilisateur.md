# Guide utilisateur

Ce guide décrit la prise en main complète de l'application, écran par écran, depuis la création d'un fichier de données jusqu'à l'exploitation des résultats d'audit. Il s'adresse à l'utilisatrice ou l'utilisateur unique de l'outil, sans prérequis technique au-delà de la connaissance de ses propres groupes et projets GitLab et SonarQube.

Les captures d'écran proviennent de l'application réelle, alimentée par un jeu de données de démonstration entièrement fictif (deux groupes, « Socle Comptable » et « Portail Nova », et six projets). Pour la référence normative, exhaustive et sans illustration, de chaque écran, voir le [guide utilisateur et aide en ligne](02_documentation/20_guideUtilisateur.md) de la documentation ; pour les parcours détaillés, voir les [parcours utilisateurs](02_documentation/06_parcoursUtilisateurs.md).

## Sommaire

1. [Principes à connaître avant de commencer](#principes-à-connaître-avant-de-commencer)
2. [Démarrer : créer ou charger un fichier de données](#démarrer--créer-ou-charger-un-fichier-de-données)
3. [Fournir les accès : la gestion des credentials](#fournir-les-accès--la-gestion-des-credentials)
4. [Constituer son périmètre : l'administration](#constituer-son-périmètre--ladministration)
5. [Adapter l'outil à son contexte : le paramétrage](#adapter-loutil-à-son-contexte--le-paramétrage)
6. [Lancer un audit : la campagne](#lancer-un-audit--la-campagne)
7. [Exploiter les résultats](#exploiter-les-résultats)
8. [Suivre la régularité des poussées : les commits des membres](#suivre-la-régularité-des-poussées--les-commits-des-membres)
9. [Traiter les alertes : la liste de travail](#traiter-les-alertes--la-liste-de-travail)
10. [Au quotidien : recherche, sauvegarde, verrouillage](#au-quotidien--recherche-sauvegarde-verrouillage)
11. [Questions fréquentes](#questions-fréquentes)

## Principes à connaître avant de commencer

L'application est un outil de bureau, cent pour cent local, sans serveur ni base de données. Toutes les données vivent dans un unique fichier chiffré (extension `.sqm`) que vous chargez et sauvegardez explicitement depuis votre poste.

Quatre principes structurent l'usage quotidien :

- le constat est stocké, le jugement est calculé : un audit n'enregistre que des données brutes ; les couleurs, les statuts d'obsolescence, la vitalité d'un dépôt ou le statut d'un membre sont recalculés à l'affichage à partir des seuils et référentiels courants. Modifier un seuil requalifie immédiatement tout l'historique déjà intégré, sans nouvel audit.
- interdiction par défaut : l'usage de l'IA sur un projet est interdit tant qu'il n'a pas été explicitement autorisé, un membre non reconnu est `inconnu`, et l'absence d'une information vaut la valeur la plus restrictive.
- les secrets ne sont jamais persistés : les credentials GitLab et Sonar ne vivent qu'en mémoire pour la durée de la session et sont ressaisis à chaque ouverture (RG-004).
- le mot de passe protège tout : il est redemandé à chaque chargement et à chaque écriture sur le disque (RG-002), et il n'existe aucun mécanisme de récupération.

## Démarrer : créer ou charger un fichier de données

![Écran de démarrage](assets/captures/demarrage.png)

L'écran de démarrage est le point d'entrée tant qu'aucun fichier n'est ouvert. Il propose deux actions.

Pour créer un nouveau fichier : cliquer sur « Choisir l'emplacement… » (une boîte de dialogue native de votre système s'ouvre ; l'application ne permet jamais de saisir un chemin à la main), puis renseigner un mot de passe et sa confirmation. Le bouton « Créer le fichier » n'est actif que si l'emplacement est choisi et les deux mots de passe identiques. À la création, l'application s'ouvre directement sur l'écran d'administration pour la première configuration.

Pour reprendre un suivi : cliquer sur « Choisir un fichier… », sélectionner votre fichier `.sqm`, saisir son mot de passe, puis « Charger le fichier ». Après un chargement réussi, l'application s'ouvre sur la liste de travail s'il existe des alertes non traitées, sinon sur la synthèse des audits.

Le mot de passe choisi à la création n'est jamais récupérable : sans lui, les données sont définitivement inaccessibles. Il est vivement recommandé de le conserver dans un gestionnaire de mots de passe dédié.

## Fournir les accès : la gestion des credentials

![Gestion des credentials](assets/captures/credentials.png)

L'écran de gestion des credentials s'ouvre depuis le bouton « Credentials » de la barre supérieure. Il présente une ligne par instance GitLab ou Sonar déclarée dans vos groupes.

Pour chaque instance, saisir le jeton d'accès dans le champ « Credential », puis cliquer sur « Tester » pour vérifier la connectivité : le verdict affiche la latence en millisecondes, ou une anomalie accompagnée d'une action suggérée, ou un avertissement si la portée du jeton est trop large. Le bouton « Tout tester » vérifie en une fois toutes les instances renseignées. Le champ « Coller une configuration JSON de credentials » permet de remplir tous les champs d'un coup à partir d'un objet associant chaque identifiant d'instance à son jeton.

« Enregistrer les credentials saisis » conserve les jetons en mémoire pour la durée de la session uniquement : ils ne sont jamais écrits sur le disque et sont effacés au verrouillage, à la fermeture et après le délai d'inactivité. Un bandeau rose rappelle, sur tous les écrans, tant qu'au moins une instance référencée reste sans credential mémorisé (RG-037). Il est recommandé d'utiliser des jetons en lecture seule, à la portée minimale.

## Constituer son périmètre : l'administration

L'écran d'administration est organisé en trois onglets : Groupes, Projets, Sources. C'est ici que se construit l'arborescence de ce que l'outil surveille.

### Groupes, membres connus et annotations

![Administration — onglet Groupes](assets/captures/administration-groupes.png)

Un groupe porte un nom, une description et la liste de ses instances GitLab et Sonar (type, nom, URL de base). Les instances déclarées ici alimentent ensuite la liste de l'écran des credentials et la liste déroulante des sources.

Le sous-onglet « Membres connus » gère les règles d'identification des membres d'un groupe : un critère (nom d'utilisateur, adresse électronique complète ou domaine de messagerie), son type, et le statut associé (`interne`, `client` ou `partenaire`). Ces règles permettent de qualifier par anticipation des personnes qui apparaîtront dans les futurs audits. La précédence est : nom d'utilisateur exact, puis adresse exacte, puis domaine. Deux règles de même niveau produisant des statuts contradictoires donnent un « conflit de règles », traité comme `inconnu` (RG-008).

Un champ facultatif « Parti le » permet de documenter la date à laquelle la personne a quitté l'organisation. Il n'est pas disponible pour une règle de type domaine (un domaine ne « part » pas). Marquer un membre comme parti ne change rien à son statut ni au calcul de la date de prise en charge : ses anciens commits restent des commits internes légitimes (RG-061).

![Administration — Membres connus](assets/captures/administration-membres-connus.png)

Le sous-onglet « Annotations » gère des annotations datées de portée groupe (une date, un libellé, une catégorie), qui apparaîtront comme repères sur les graphiques d'évolution.

![Administration — Annotations de groupe](assets/captures/administration-annotations.png)

### Projets et politique IA

![Administration — onglet Projets](assets/captures/administration-projets.png)

Après avoir sélectionné un groupe, on crée, modifie, duplique ou supprime ses projets. Chaque projet porte un nom, une description et une politique d'usage de l'IA, interdite par défaut : l'autorisation explicite est une décision qui déclenche une écriture du fichier et donc la ressaisie du mot de passe (RG-014). Supprimer un projet supprime aussi tout son historique d'audits.

Une case à cocher « En stase » signale un projet volontairement mis en pause : plus de développement attendu, mais l'historique d'audits et le rattachement à son groupe sont conservés. À la différence de la politique IA, cette case ne redemande pas le mot de passe immédiatement — la bascule est enregistrée en mémoire et suit la prochaine sauvegarde du fichier. Un projet « en stase » apparaît sur fond gris clair, précédé d'une icône « sommeil », sur l'écran Obsolescence et sur la Synthèse des audits, et porte une pastille « en stase » sur sa Fiche projet, à côté des liens vers ses dépôts GitLab et ses projets Sonar ; cette qualification n'a aucun autre effet, le projet restant audité et alerté normalement.

### Sources

![Administration — onglet Sources](assets/captures/administration-sources.png)

Une source rattache un dépôt GitLab ou un projet Sonar d'une instance à un projet. Pour un dépôt GitLab, on précise l'instance, l'identifiant externe (avec autocomplétion) et la ref auditée (par exemple `main`, un tag ou un SHA). Pour un projet Sonar, l'instance et la clé du projet suffisent.

### Métriques

L'onglet Métriques présente, en lecture seule, la volumétrie du fichier de données ouvert : le nombre de groupes, de projets, d'audits, de règles de membre et de règles de dépendance, le poids du fichier chiffré sur disque (celui de la dernière sauvegarde), le poids du contenu en clair et sa répartition en pourcentage sur cinq postes — paramétrage, journal, administration, audits, autre. Cet onglet ne modifie rien et ne demande jamais le mot de passe ; il aide à décider si une purge des audits ou du journal est utile.

## Adapter l'outil à son contexte : le paramétrage

L'écran de paramétrage regroupe cinq onglets. Chaque section indique explicitement le moment où une modification prend effet (RG-039), et toute modification redemande le mot de passe du fichier.

### Seuils et référentiels

![Paramétrage — Seuils et référentiels](assets/captures/parametrage-seuils-referentiels.png)

L'onglet « Seuils et référentiels » réunit trois cadres :

- Seuils de couleur : les valeurs numériques qui déterminent les couleurs de jugement (vitalité du dépôt, classes de taille, couverture de tests, fraîcheur d'analyse Sonar, âge des merge requests, seuils de violations, matérialité du brouillon…). Toute modification s'applique instantanément à l'ensemble de l'historique déjà intégré.
- Référentiels : les règles de statut des dépendances (motif et bornes de version), les marqueurs d'usage de l'IA à détecter, les catégories de dépendance (`exec`, `os`, `fmkBack`, `fmkFront` par défaut, RG-048), les règles de détection du mode d'authentification (un mode OIDC, SAML ou CAS et un motif de dépendance, par exemple `org.keycloak:*` ou `keycloak-js`, amorcées par un jeu de bibliothèques courantes et appliquées immédiatement à tous les audits, RG-067) et le motif d'expression régulière de nommage des branches, initialisé à la convention Gitflow (RG-030).
- Réglages applicatifs : délai de verrouillage sur inactivité, concurrence d'audit par défaut, proxy sortant, nombre de sauvegardes de sécurité conservées, seuil d'avertissement de taille du fichier à la sauvegarde.

### Journal des modifications

![Paramétrage — Journal des modifications](assets/captures/parametrage-journal.png)

Le journal recense en lecture seule toutes les modifications de configuration (seuils, référentiels, qualification de membres, politique IA, ref auditée…), filtrable par origine et par intervalle de dates. Sa purge est limitée à deux ans et se fait après prévisualisation.

### Purge des audits

![Paramétrage — Purge des audits](assets/captures/parametrage-purge.png)

Deux purges sont proposées, jamais automatiques et toujours précédées d'une prévisualisation du volume libéré : par densité (audits trop rapprochés) et par âge (au-delà de six mois, au choix par suppression ou par agrégation mensuelle).

#### Supprimer des audits ciblés

À côté de ces deux purges automatiques, une section « Suppression ciblée » liste, tous projets et groupes confondus, chaque audit avec son groupe, son projet, son type (régulier ou historique), sa date ciblée, sa date de réalisation / création et sa campagne d'origine. On la filtre par plage de date de réalisation / création (utile notamment pour retrouver les audits produits par une ancienne version de l'application), par plage de date ciblée, par groupe, par projet ou par type, puis on coche les lignes à retirer — ou « tout cocher le résultat filtré ». Une prévisualisation indique le volume libéré et, le cas échéant, les projets qui se retrouveraient sans aucun audit : contrairement à la purge automatique, cette suppression ne protège ni le premier ni le dernier audit d'un projet. La confirmation redemande le mot de passe du fichier.

### Export / Import de configuration

![Paramétrage — Export / Import](assets/captures/parametrage-export-import.png)

L'export produit un fichier JSON en clair contenant les seuils et les référentiels, destiné à être partagé avec une autre installation. L'import affiche un différentiel explicite (ajouts, modifications, lignes identiques) et s'applique de façon transactionnelle. L'export ne contient jamais de donnée propre à un groupe, en particulier aucun membre connu.

### Sécurité

![Paramétrage — Sécurité](assets/captures/parametrage-securite.png)

L'onglet Sécurité permet de changer le mot de passe du fichier ouvert (RG-038). Le nouveau mot de passe est demandé et confirmé, l'ancien est revérifié, et le fichier est immédiatement réécrit ; par exception, les sauvegardes de sécurité existantes, chiffrées avec l'ancien mot de passe, sont alors supprimées.

## Lancer un audit : la campagne

Le parcours d'audit se déroule en trois écrans, accessibles par l'entrée « Audits » de la barre latérale.

### Constitution de campagne

![Constitution de campagne](assets/captures/constitution-campagne.png)

On choisit le périmètre à auditer : tout, un ou plusieurs groupes, une sélection manuelle de projets, ou un raccourci (« Rejouer les échecs de la dernière campagne », « Projets non audités depuis longtemps »). Le récapitulatif indique le nombre de projets et d'instances concernés, et signale en orange les credentials manquants. Le champ « Date ciblée » reste vide pour un audit régulier daté du jour ; une date passée déclenche un audit historique, au périmètre d'indicateurs réduit (RG-046). Une carte « Options » porte une case à cocher, décochée par défaut, « Calculer la date de prise en charge des projets sélectionnés » (voir la section [Date de prise en charge](#date-de-prise-en-charge)). Le lancement redemande le mot de passe, puis bascule immédiatement sur le tableau de bord sans attendre la fin.

Le lancement d'une nouvelle campagne est impossible tant qu'un brouillon précédent n'a pas été traité (RG-019).

### Tableau de bord d'exécution

![Tableau de bord d'exécution](assets/captures/tableau-de-bord.png)

Le tableau de bord suit la campagne en temps réel : barre de progression globale, compteur de projets terminés, et état de chaque projet (en attente, en cours, terminé, échoué, ignoré). Le bouton « Annuler la campagne » vide proprement la file d'attente sans interrompre les requêtes en vol et conserve les résultats déjà obtenus (RG-018). Passer à un autre écran n'interrompt pas la campagne.

### Brouillon et rapport d'anomalies

![Brouillon de campagne](assets/captures/brouillon.png)

À la fin d'une campagne, un brouillon présente, projet par projet, le différentiel par rapport au dernier audit intégré, et signale automatiquement les variations jugées aberrantes (RG-020). On peut alors intégrer tout, intégrer projet par projet, ou rejeter avec un motif. Le rapport d'anomalies techniques regroupe les erreurs d'exécution par cause commune, chacune typée et accompagnée d'une action suggérée (RG-021). Tant que le brouillon n'est pas entièrement traité, aucune nouvelle campagne n'est possible.

## Exploiter les résultats

### Accueil

![Écran d'accueil](assets/captures/accueil.png)

L'écran d'accueil, accessible depuis la barre latérale, est un résumé de la session en cours : le nombre de groupes et de projets, la date de la dernière campagne, le nombre de projets comportant un membre inconnu et le nombre d'alertes actives, un bandeau prioritaire tant qu'un membre inconnu existe (RG-009), les alertes les plus importantes, et la liste des projets non audités depuis longtemps. Il ne comporte aucune action de création ou de chargement de fichier : celles-ci se trouvent sur l'écran de démarrage.

### Synthèse des audits

![Synthèse des audits](assets/captures/synthese-audits.png)

La synthèse présente le dernier audit intégré de chaque projet dans un tableau dense, filtrable par groupe et par indicateur. Les alertes « membre inconnu » sont toujours affichées au-dessus du tableau, quel que soit le filtre (RG-009). Une vue (combinaison de filtres) peut être enregistrée pour être rappelée plus tard, et la vue courante peut être exportée en image. Un clic sur une ligne ouvre la fiche du projet. La ligne d'un projet « en stase » (cf. Administration) apparaît sur fond gris avec une pastille « en stase », distincte du grisage d'un projet « jamais audité ». Une petite icône précède en outre le nom du projet : une lune « sommeil » pour un projet « en stase », ou, à défaut, une tête de mort pour un dépôt dont le dernier commit était ancien d'au moins le seuil « mourant » de vitalité (180 jours dans le jeu de seuils de référence, réglable dans le paramétrage ; sans seuil de vitalité défini, aucune tête de mort n'est affichée) à la date de son dernier audit ; le survol de la tête de mort indique la date du dernier commit et son ancienneté. Cette icône est mesurée à la date du dernier audit, alors que la colonne Vitalité l'est à la date du jour : les deux peuvent donc différer pour un projet qui n'a pas été audité récemment.

### Fiche projet

![Fiche projet](assets/captures/fiche-projet.png)

La fiche projet réunit tout ce qui concerne un projet : en-tête avec, le cas échéant, les liens vers ses dépôts GitLab et ses projets Sonar accompagnés d'une pastille « en stase » si le projet est marqué comme tel (cf. Administration), badges de statut (violation de politique IA, incohérence Sonar, membre inconnu), métadonnées (« Âge chez nous » — la [date de prise en charge](#date-de-prise-en-charge), avec son bouton « recalculer » —, dernier audit, dernière campagne, taille), indicateurs Sonar, dépendances et leur statut, merge requests ouvertes, membres et statuts (avec le lien « Qualifier ce membre » vers l'administration), marqueurs IA détectés, annotations et journal du projet. Les dépendances sont regroupées par écosystème dans des sections repliables — « Maven » (dont la version de Java), « NPM », et « Autres » lorsqu'un manifeste n'est pas reconnu — fermées par défaut, chaque titre rappelant le nombre de dépendances et leur répartition par statut. Juste au-dessus des dépendances, une ligne « Langages principaux » affiche une à deux icônes des langages dominants du projet d'après Sonar (le second n'apparaît que s'il pèse au moins 10 % des lignes de code) ; elle est grisée quand les indicateurs Sonar le sont et absente quand l'audit retenu ne porte pas de répartition par langage. En tête de la section des dépendances, une ligne « Authentification » affiche une icône par mode d'authentification détecté (OIDC, SAML, CAS), déduit des dépendances déclarées selon les règles du paramétrage ; l'infobulle de chaque icône indique les dépendances qui l'ont déclenchée. Quand aucune règle ne correspond, la ligne indique « Aucune authentification détectée », ce qui ne prouve pas que l'application en soit dépourvue (bibliothèque interne non référencée, authentification portée par l'infrastructure). Depuis cette fiche, on ouvre la comparaison entre deux audits et on exporte la vue en image (l'export déplie les sections repliables).

### Date de prise en charge

La date de prise en charge d'un projet est la date du premier commit d'un membre interne sur l'un de ses dépôts GitLab : elle indique depuis quand l'organisation travaille réellement sur ce projet. Elle apparaît sur la fiche projet, dans la métadonnée « Âge chez nous ».

Ce calcul n'est jamais fait automatiquement, car il peut être long sur un gros dépôt. On le déclenche de deux façons : en cochant la case « Calculer la date de prise en charge » lors de la constitution d'une campagne (le calcul n'est alors refait que pour les projets dont la date est absente, indéterminée, ou dont la liste des membres internes a changé depuis le dernier calcul — et dont l'audit a abouti à au moins un résultat), ou avec le bouton « recalculer » à côté de la métadonnée sur la fiche projet (qui refait toujours le calcul pour ce seul projet).

Pour que le résultat soit utile, il faut d'abord avoir qualifié les membres du groupe : le calcul s'appuie sur les règles de statut `interne` reconnaissant un auteur par son adresse électronique exacte, un alias, ou son domaine (le nom d'utilisateur n'étant pas disponible sur un commit). Sans aucune règle `interne`, la fiche affiche « aucun membre interne qualifié pour ce groupe ». Si des règles `interne` existent mais sont toutes définies par nom d'utilisateur seul, sans adresse ni domaine, la fiche le signale explicitement et invite à compléter ces règles par un alias courriel, ou à ajouter une règle de courriel ou de domaine : un nom d'utilisateur ne peut pas être rapproché de l'auteur d'un commit, la datation reste donc impossible tant que ce complément n'est pas fait. Les autres cas particuliers — aucun commit interne trouvé, dépôt trop volumineux pour être remonté entièrement, projet sans dépôt GitLab, dépôt vide — ont chacun leur libellé explicite.

Un recalcul qui retrouve exactement la même date ne réécrit rien (pas de ressaisie du mot de passe, pas de sauvegarde) : la fiche affiche simplement « date de prise en charge inchangée ». Quand les membres internes du groupe ont changé depuis le dernier calcul, une mention discrète le signale à côté du bouton.

Enfin, si un audit du projet porte exactement cette date — en pratique un audit issu d'une campagne historique ciblant ce jour précis —, l'écran de comparaison entre deux audits propose un raccourci « Depuis la prise en charge » ; sinon, il vous invite à lancer une telle campagne historique.

### Comparaison entre deux audits

![Comparaison entre deux audits](assets/captures/comparaison-audits.png)

On choisit deux dates d'audit, ou un raccourci (« Dernier audit vs précédent », « Il y a un mois », « Il y a trois mois »), et le différentiel est présenté en quatre volets : indicateurs, dépendances, membres et contributeurs, marqueurs IA. Le volet dépendances est lui aussi regroupé par écosystème (Maven, NPM, Autres) dans des sections repliables, chaque titre rappelant le nombre d'ajouts, de retraits et de changements de statut. Le différentiel est recalculé sur les référentiels courants, et les annotations de l'intervalle sont rappelées.

### Synthèse graphique

![Synthèse graphique](assets/captures/synthese-graphique.png)

La synthèse graphique trace l'évolution d'un indicateur dans le temps, projet par projet, avec zoom et superposition. Les annotations de groupe et de projet apparaissent en repères verticaux. Au moins deux audits intégrés sont nécessaires pour tracer une évolution.

Chaque campagne d'audit détecte automatiquement les montées de version du serveur Sonar et les matérialise par un repère vertical violet tireté, étiqueté « `Sonar <version>` » : cette information évite de lire, à tort, une rupture de série due à l'outillage comme une évolution réelle de la qualité. Une même montée de version détectée sur plusieurs projets d'une même instance Sonar n'affiche qu'un seul repère. À côté de la légende des séries, un panneau de boutons permet de masquer ou réafficher, indépendamment, chaque catégorie de repère vertical (annotations, changements de seuil, premier audit régulier, montées de version Sonar) ; ce choix n'est pas mémorisé d'une session à l'autre.

### Obsolescence

![Obsolescence](assets/captures/obsolescence.png)

L'écran d'obsolescence présente une grille de tuiles, une par projet, indiquant le retard maximal en versions majeures pour chaque catégorie de dépendance au dernier audit retenu (`0` signifie « à jour »). Chaque tuile affiche aussi, en fin de la ligne du nom du projet, les petites icônes de son mode d'authentification détecté (mêmes règles que la fiche projet, un cadenas gris ouvert signalant qu'aucun mode n'a été détecté) puis une à deux petites icônes de ses langages principaux (mêmes langages que la fiche projet). Les filtres min/max par catégorie et la date de référence permettent de cibler l'analyse ; un clic sur une tuile ouvre le détail du dernier audit du projet, l'infobulle de la tuile rappelant par ailleurs ces langages et le mode d'authentification. La tuile d'un projet marqué « en stase » (cf. Administration) apparaît sur fond gris clair. Comme sur la synthèse des audits, une icône précède le nom du projet : « sommeil » pour un projet « en stase », sinon tête de mort pour un dépôt dont le dernier commit était ancien d'au moins le seuil « mourant » de vitalité à la date de l'audit retenu — changer la date de référence peut donc faire apparaître ou disparaître cette icône.

Le bouton « Masquer les [tête de mort] et [sommeil] » retire de la grille les projets portant l'une de ces deux icônes, pour concentrer l'analyse sur les projets réellement maintenus ; un second clic les fait réapparaître. Le bouton « Top 10 », à côté du bouton d'export PNG, restreint la grille aux dix projets cumulant le plus grand retard cumulé, tous catégories confondues (ex æquo au dixième rang tous conservés, la grille pouvant alors afficher un peu plus de dix tuiles) ; les projets déjà à jour n'y figurent jamais. Le Top 10 s'applique après les autres filtres et après le masquage : il retient donc dix projets parmi ceux qui restent visibles. Une coche devant le libellé signale qu'un de ces deux boutons est actif ; aucun des deux n'est mémorisé d'une visite à l'autre.

Le champ « Dépendance » de la barre de filtres répond à la question « quels projets utilisent telle bibliothèque, et dans quelle version ? ». Saisissez une partie du nom de la dépendance (par exemple `log4j` ou `spring`) : seuls les projets qui la déclarent restent affichés, et chaque tuile indique sous son nom la ou les dépendances trouvées avec leur version, sous une forme courte `nom:version` qui omet le groupe des dépendances Java (par exemple `spring-core:6.1.0` pour `org.springframework:spring-core`) ; trois au plus, la liste complète avec les références entières apparaissant au survol de la tuile. Un astérisque permet de viser plus précisément un ensemble de dépendances : `org.springframework:*` retient toutes celles dont la référence commence par `org.springframework:`. Majuscules et accents sont ignorés. Le détail d'un projet met en évidence les lignes correspondantes. Le filtre se combine avec les autres et avec le « Top 10 », et il est effacé à chaque nouvelle visite de l'écran.

## Suivre la régularité des poussées : les commits des membres

L'écran « Commits des membres », dans la barre latérale juste après Obsolescence, aide à vérifier que les développeurs d'un groupe poussent leur code régulièrement sur GitLab, et à repérer une inactivité prolongée qui annoncerait un risque de perte de travail non partagé en cas d'absence.

Cet écran présente des indicateurs **nominatifs** de rythme de travail individuel. Un bandeau permanent le rappelle : leur exploitation relève de la responsabilité RH et d'information du personnel de votre organisation. Aucune donnée d'activité n'est enregistrée dans le fichier de données : le résultat d'une analyse vit uniquement le temps de la session.

Pour lancer une analyse, sélectionnez un groupe applicatif puis cliquez sur « Analyser ». L'analyse porte sur les membres connus du groupe qualifiés `interne`, identifiés par un nom d'utilisateur GitLab exact et toujours actifs (sans date de départ renseignée) ; les règles `interne` de type courriel ou domaine de courriel ne désignent aucun compte GitLab précis et ne sont donc pas analysées — un message signale leur nombre. Elle interroge la première instance GitLab déclarée par le groupe (un message le signale si le groupe en déclare plusieurs) et récupère, pour chaque membre ainsi résolu, ses événements de poussée sur une fenêtre glissante (quatre semaines par défaut) ; un membre dont le nom d'utilisateur ne correspond à aucun compte GitLab actif est simplement absent du tableau (notification), sans bloquer l'analyse des autres.

Le tableau donne, par développeur : la dernière poussée (date, heure et dépôt), le nombre de jours ouvrés écoulés depuis, le nombre de poussées et de commits sur la fenêtre, sa cadence médiane de poussée, l'écart entre son silence courant et cette cadence, la part de ses poussées faites en soirée, et un score de risque composite. Le tri (clic sur un en-tête) et les filtres (recherche, « seulement les lignes en alerte ») s'appliquent sans nouvel appel réseau.

Limites à garder en tête : les commits restés locaux, non poussés, sont invisibles ; les jours fériés ne sont pas décomptés ; aucun avertissement de couverture partielle n'est émis — une portée de jeton insuffisante se lit alors comme une inactivité.

Les dix seuils du calcul (fenêtre, seuil de jours ouvrés sans poussée, multiplicateur d'écart à la cadence, trois pondérations du score, bornes de la plage de soirée, fuseau horaire de référence, liste de comptes exclus comme les robots) se règlent depuis l'onglet « Réglages applicatifs » du Paramétrage, accessible aussi par le lien « Ajuster les seuils » de l'écran ; ils prennent effet au prochain calcul.

## Traiter les alertes : la liste de travail

![Liste de travail](assets/captures/liste-travail.png)

La liste de travail regroupe toutes les alertes actives, les membres inconnus toujours en tête (RG-009). Un clic sur une alerte ouvre un panneau de traitement où on la marque « vue » ou « traitée », avec un commentaire. Le bouton « Ouvrir la fiche projet » mène au projet concerné. Une alerte traitée qui persiste au constat suivant réapparaît, avec la mention de son traitement antérieur.

Le parcours de qualification d'un membre inconnu part généralement d'ici : depuis la fiche projet ouverte, déplier les sections de membres, cliquer sur « Qualifier ce membre », ce qui ouvre l'administration des membres connus pré-remplie ; il reste à choisir le statut et à enregistrer.

## Au quotidien : recherche, sauvegarde, verrouillage

### Recherche transversale

![Recherche transversale](assets/captures/recherche-transversale.png)

La recherche transversale s'ouvre depuis la barre supérieure ou par le raccourci clavier (Ctrl+K ou Cmd+K), depuis n'importe quel écran. Elle répond à des questions ponctuelles (« qui utilise encore cette dépendance ? », « où ce marqueur d'IA est-il présent ? ») et regroupe les résultats par nature : dépendances, membres, outils IA, entités structurelles. L'option « Inclure l'historique complet » étend la recherche au-delà du dernier audit intégré.

### Sauvegarde

Le bouton « Sauvegarder » de la barre supérieure écrit le fichier sur le disque après ressaisie du mot de passe (RG-002). Le statut de sauvegarde (« sauvegardé » suivi de la date et de l'heure) est affiché en permanence dans la barre supérieure. Un bandeau d'avertissement apparaît si le fichier dépasse le seuil de taille configuré.

### Verrouillage et déverrouillage

![Verrouillage de session](assets/captures/verrouillage.png)

Le verrouillage protège les données en cas d'absence du poste : il masque tout l'écran et efface les credentials de session. Il se déclenche manuellement par le bouton « Verrouiller », ou automatiquement après le délai d'inactivité paramétrable. Le déverrouillage impose de ressaisir le mot de passe du fichier, puis de renseigner à nouveau les credentials.

## Questions fréquentes

| question | réponse |
|---|---|
| J'ai oublié le mot de passe de mon fichier de données, comment le récupérer ? | Il n'existe aucun mécanisme de recouvrement, par conception : le chiffrement rendrait sinon les données vulnérables. Conservez ce mot de passe dans un gestionnaire dédié tel que [KeePass](https://keepass.info/). |
| Pourquoi un membre reste-t-il « inconnu » après que je l'ai qualifié ? | Vérifiez que la règle créée correspond exactement au nom d'utilisateur ou à l'adresse observés sur l'audit ; en cas de règle contradictoire de même niveau, le statut retombe à « conflit de règles », traité comme inconnu (RG-008). |
| Que signifie un badge Sonar grisé sur un projet ? | La dernière analyse Sonar est trop ancienne par rapport au dernier commit ; les métriques Sonar affichées ne reflètent plus l'état réel du code et sont grisées jusqu'à ce qu'une analyse plus récente soit disponible. |
| Un projet où l'IA est interdite et sans marqueur détecté est-il garanti sans usage d'IA ? | Non : l'absence de marqueur prouve l'absence de configuration commitée, pas l'absence d'usage réel. Cette réserve est rappelée dans l'aide contextuelle de la fiche projet. |
| Puis-je utiliser l'application sur plusieurs postes ? | Oui, en transportant le fichier de données chiffré d'un poste à l'autre ; il n'existe pas de synchronisation automatique entre plusieurs postes utilisés en parallèle. |
| Que se passe-t-il si je ferme l'application pendant une campagne d'audit ? | Les résultats non encore intégrés sont perdus ; utilisez l'annulation propre plutôt que de fermer l'application brutalement. |
| Comment partager mes seuils et référentiels avec une autre installation ? | Utilisez l'export de configuration depuis le paramétrage, puis l'import sur l'autre installation ; seules les données de groupe, dont les membres connus, restent propres à chaque installation. |
