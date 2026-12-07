// Fichier généré avec l'assistance de l'IA (Claude Code), conformément à la mention d'origine requise par
// .claude/rules/01-usage-ia-et-conventions.md.
//
// Test de bout en bout unique (Phase 12) : parcours déterministe couvrant l'ensemble des écrans de l'application,
// exécuté contre `ng serve` (façade de commandes bouchonnée côté TypeScript). Sélecteurs exclusivement fondés sur
// des `id` HTML (cf. docs/03_plan/plan_13_developpement.md#phase-12--test-de-bout-en-bout-playwright-ng-serve),
// aucune valeur de saisie aléatoire (cf. e2e/donnees-test.ts). Capture d'écran et vérification des boutons visibles
// avant chaque changement d'écran (e2e/aides/verification-ecran.ts).
import { expect, test } from '@playwright/test';
import {
  attendreNotificationSucces,
  avantChangementEcran,
  capturerEcran,
  verifierBoutonsVisibles,
} from './aides/verification-ecran';
import {
  CREDENTIAL_TEST,
  GROUPE_A,
  GROUPE_B,
  MARQUEUR_IA,
  MEMBRE_A_QUALIFIER_DEPUIS_ALERTE,
  MEMBRE_COMMITS_REGULIER,
  MEMBRE_COMMITS_SILENCIEUX,
  MEMBRE_QUALIFIE_ANTICIPATION,
  MOT_DE_PASSE_FICHIER,
  PROJET_A1,
  PROJET_A2,
  PROJET_B1,
  PROJET_B2,
  REGLAGE_CONCURRENCE_AUDIT,
  REGLE_AUTHENTIFICATION,
  REGLE_DEPENDANCE,
  SEUIL_VITALITE_MORT_JOURS,
  SOURCES,
} from './donnees-test';

test.describe.configure({ mode: 'serial' });

test('parcours complet — tous les écrans de l’application', async ({ page }) => {
  test.setTimeout(600_000);

  /** Remplit le mot de passe de la modale de confirmation partagée puis valide. */
  async function confirmerMotDePasse(): Promise<void> {
    const champ = page.locator('#confirmation-mot-de-passe-champ');
    await expect(champ).toBeVisible();
    await champ.fill(MOT_DE_PASSE_FICHIER);
    await page.locator('#confirmation-mot-de-passe-bouton-confirmer').click();
  }

  /**
   * Navigue vers l'écran Brouillon via le lien « Audits » de la sidebar, jamais `page.goto` (qui rechargerait la
   * page et perdrait tout l'état en mémoire de l'application, faute de persistance réelle en `ng serve`). Reprend
   * le clic jusqu'à atterrir effectivement sur `/audits/brouillon` (constat R12-03, cf. Phase 12 du plan) :
   * juste après l'affichage de « Campagne terminée », `progressionCampagne()` peut rester non nul le temps que
   * l'enregistrement du brouillon se termine côté Store, auquel cas ce lien route encore vers le Tableau de bord.
   */
  async function naviguerVersBrouillon(): Promise<void> {
    await expect(async () => {
      await page.locator('#shell-lien-audits').click();
      await expect(page).toHaveURL(/\/audits\/brouillon$/, { timeout: 2_000 });
    }).toPass({ timeout: 30_000, intervals: [1_000, 2_000, 3_000] });
  }

  /**
   * Navigue vers la Fiche projet du premier projet du tableau dense de la Synthèse des audits, jamais `page.goto`
   * (même raison que {@link naviguerVersBrouillon}) : réutilisé pour revenir sur la même fiche projet à plusieurs
   * étapes du parcours sans jamais recharger la page.
   */
  async function naviguerVersFicheProjet(): Promise<void> {
    await page.locator('#shell-lien-synthese-audits').click();
    await expect(page).toHaveURL(/\/synthese-audits$/);
    await page.locator('#tableau-dense-ligne-0').click();
    await expect(page).toHaveURL(/\/fiche-projet\//);
  }

  /**
   * Crée un groupe (nom, description, deux instances GitLab/Sonar) depuis l'onglet Groupes déjà actif.
   * @param groupe - Données du groupe à créer (nom, description, instances GitLab et Sonar).
   */
  async function creerGroupe(groupe: typeof GROUPE_A): Promise<void> {
    await page.locator('#groupes-admin-bouton-creer').click();
    await page.locator('#groupes-admin-champ-nom').fill(groupe.nom);
    await page.locator('#groupes-admin-champ-description').fill(groupe.description);

    await page.locator('#groupes-admin-bouton-ajouter-instance').click();
    await page.locator('#groupes-admin-instance-0-champ-type').selectOption('gitlab');
    await page.locator('#groupes-admin-instance-0-champ-nom').fill(groupe.instanceGitlab.nom);
    await page.locator('#groupes-admin-instance-0-champ-url').fill(groupe.instanceGitlab.urlBase);

    await page.locator('#groupes-admin-bouton-ajouter-instance').click();
    await page.locator('#groupes-admin-instance-1-champ-type').selectOption('sonar');
    await page.locator('#groupes-admin-instance-1-champ-nom').fill(groupe.instanceSonar.nom);
    await page.locator('#groupes-admin-instance-1-champ-url').fill(groupe.instanceSonar.urlBase);

    // Mutation directe du Store en mémoire (`DonneesApplicationService.creerGroupe`), jamais une commande IPC :
    // aucune notification de succès n'est émise ici (constat R12-02, cf. Phase 12 du plan) ; le retour visuel
    // attendu est la fermeture du formulaire et l'ajout de la ligne à la liste, vérifiés par l'appelant.
    await page.locator('#groupes-admin-bouton-enregistrer').click();
    await expect(page.locator('#groupes-admin-champ-nom')).toBeHidden();
    await expect(page.locator('#groupes-admin-liste')).toContainText(groupe.nom);
  }

  /**
   * Crée un projet (nom, description) pour le groupe déjà sélectionné dans l'onglet Projets.
   * @param projet - Données du projet à créer.
   * @param projet.nom - Nom du projet.
   * @param projet.description - Description du projet.
   */
  async function creerProjet(projet: {
    readonly nom: string;
    readonly description: string;
  }): Promise<void> {
    await page.locator('#projets-admin-bouton-creer').click();
    await page.locator('#projets-admin-champ-nom').fill(projet.nom);
    await page.locator('#projets-admin-champ-description').fill(projet.description);
    // Mutation directe du Store en mémoire, sur le même modèle que {@link creerGroupe} (constat R12-02).
    await page.locator('#projets-admin-bouton-enregistrer').click();
    await expect(page.locator('#projets-admin-champ-nom')).toBeHidden();
    await expect(page.locator('#projets-admin-liste')).toContainText(projet.nom);
  }

  /**
   * Crée une source (GitLab ou Sonar) pour le groupe/projet déjà sélectionnés dans l'onglet Sources.
   * @param type - Type de source à créer (`depotGitlab` ou `projetSonar`).
   * @param instanceNom - Nom de l'instance à sélectionner dans le formulaire.
   * @param idExterne - Identifiant externe du dépôt GitLab ou du projet Sonar.
   * @param refAuditee - Ref auditée à renseigner (dépôt GitLab uniquement) ; omise pour un projet Sonar.
   */
  async function creerSource(
    type: 'depotGitlab' | 'projetSonar',
    instanceNom: string,
    idExterne: string,
    refAuditee?: string,
  ): Promise<void> {
    await page.locator('#sources-admin-bouton-creer').click();
    await page.locator('#formulaire-source-champ-type').selectOption(type);
    await page.locator('#formulaire-source-champ-instance').selectOption({ label: instanceNom });
    const champIdExterne = page.locator('#formulaire-source-champ-id-externe');
    await champIdExterne.fill(idExterne);
    // Ferme explicitement la liste de suggestions (R11-06, touche Échap déjà gérée par le composant) : sans champ
    // suivant pour faire perdre le focus (cas Sonar, pas de « ref auditée »), elle resterait ouverte et son overlay
    // intercepterait le clic sur le bouton Enregistrer situé en dessous.
    await champIdExterne.press('Escape');
    if (refAuditee !== undefined) {
      await page.locator('#formulaire-source-champ-ref-auditee').fill(refAuditee);
    }
    // Mutation directe du Store en mémoire, sur le même modèle que {@link creerGroupe} (constat R12-02).
    await page.locator('#formulaire-source-bouton-enregistrer').click();
    await expect(page.locator('#formulaire-source-champ-id-externe')).toBeHidden();
    await expect(page.locator('#sources-admin-liste')).toContainText(idExterne);
  }

  // 1. Démarrage — création d'un nouveau fichier de données vierge, mot de passe fixe.
  await test.step('1. Démarrage', async () => {
    await page.goto('/demarrage');
    await avantChangementEcran(page, '01-demarrage');

    await page.locator('#demarrage-bouton-choisir-emplacement-creation').click();
    await expect(page.locator('.demarrage__chemin')).toBeVisible();
    await page.locator('#demarrage-champ-mot-de-passe-creation').fill(MOT_DE_PASSE_FICHIER);
    await page
      .locator('#demarrage-champ-confirmation-mot-de-passe-creation')
      .fill(MOT_DE_PASSE_FICHIER);
    await page.locator('#demarrage-bouton-creer-fichier').click();

    await expect(page).toHaveURL(/\/administration$/);
  });

  // 2. Accueil — constat sur fichier vide.
  await test.step('2. Accueil', async () => {
    await avantChangementEcran(page, '02-accueil');
    await page.locator('#shell-lien-accueil').click();
    await expect(page).toHaveURL(/\/accueil$/);
  });

  // 3. Administration > Groupes — création des deux groupes, chacun avec ses deux instances.
  await test.step('3. Administration > Groupes', async () => {
    await avantChangementEcran(page, '03-administration-groupes');
    await page.locator('#shell-lien-administration').click();
    await page.locator('#administration-onglet-groupes').click();
    await page.locator('#groupes-admin-sous-onglet-groupes').click();

    await creerGroupe(GROUPE_A);
    await creerGroupe(GROUPE_B);
    await expect(page.locator('#groupes-admin-liste')).toContainText(GROUPE_A.nom);
    await expect(page.locator('#groupes-admin-liste')).toContainText(GROUPE_B.nom);
  });

  // 4. Administration > Annotations (portée groupe) — une annotation sur le Groupe A.
  await test.step('4. Administration > Annotations de groupe', async () => {
    await avantChangementEcran(page, '04-administration-annotations');
    await page.locator('#groupes-admin-sous-onglet-annotations').click();
    await page
      .locator('#annotations-groupe-admin-champ-groupe')
      .selectOption({ label: GROUPE_A.nom });
    await page.locator('#annotations-groupe-admin-bouton-creer').click();
    await page.locator('#annotations-groupe-admin-champ-date').fill('2026-08-01');
    await page.locator('#annotations-groupe-admin-champ-libelle').fill('Création du groupe E2E');
    await page.locator('#annotations-groupe-admin-champ-categorie').fill('information');
    await page.locator('#annotations-groupe-admin-bouton-enregistrer').click();
    await confirmerMotDePasse();
    await expect(page.locator('#annotations-groupe-admin-liste')).toContainText(
      'Création du groupe E2E',
    );
  });

  // 5. Administration > Membres connus — qualification par anticipation (règle de domaine, Groupe A).
  await test.step('5. Administration > Membres connus (anticipation)', async () => {
    await avantChangementEcran(page, '05-administration-membres-connus');
    await page.locator('#groupes-admin-sous-onglet-membres-connus').click();
    await page.locator('#membres-connus-admin-champ-groupe').selectOption({ label: GROUPE_A.nom });
    await page.locator('#membres-connus-admin-bouton-creer').click();
    await page
      .locator('#membres-connus-admin-champ-critere')
      .fill(MEMBRE_QUALIFIE_ANTICIPATION.critere);
    await page
      .locator('#membres-connus-admin-champ-type-critere')
      .selectOption(MEMBRE_QUALIFIE_ANTICIPATION.typeCritere);
    await page
      .locator('#membres-connus-admin-champ-statut')
      .selectOption(MEMBRE_QUALIFIE_ANTICIPATION.statut);
    await page.locator('#membres-connus-admin-bouton-enregistrer').click();
    await confirmerMotDePasse();
    await expect(page.locator('#membres-connus-admin-liste')).toContainText(
      MEMBRE_QUALIFIE_ANTICIPATION.critere,
    );

    // Deux membres connus `interne`/`username` actifs, seul périmètre analysable par l'écran « Commits des
    // membres » depuis plan_21 (US-060/RG-060, étape 19e).
    for (const membre of [MEMBRE_COMMITS_REGULIER, MEMBRE_COMMITS_SILENCIEUX]) {
      await page.locator('#membres-connus-admin-bouton-creer').click();
      await page.locator('#membres-connus-admin-champ-critere').fill(membre.critere);
      await page
        .locator('#membres-connus-admin-champ-type-critere')
        .selectOption(membre.typeCritere);
      await page.locator('#membres-connus-admin-champ-statut').selectOption(membre.statut);
      await page.locator('#membres-connus-admin-bouton-enregistrer').click();
      await confirmerMotDePasse();
      await expect(page.locator('#membres-connus-admin-liste')).toContainText(membre.critere);
    }
  });

  // 6. Administration > Projets — deux projets par groupe (quatre au total).
  await test.step('6. Administration > Projets', async () => {
    await avantChangementEcran(page, '06-administration-projets');
    await page.locator('#administration-onglet-projets').click();

    await page.locator('#projets-admin-champ-groupe').selectOption({ label: GROUPE_A.nom });
    await creerProjet(PROJET_A1);
    await creerProjet(PROJET_A2);

    await page.locator('#projets-admin-champ-groupe').selectOption({ label: GROUPE_B.nom });
    await creerProjet(PROJET_B1);
    await creerProjet(PROJET_B2);

    await expect(page.locator('#projets-admin-liste')).toContainText(PROJET_B1.nom);
  });

  // 6b. Administration > Projets — qualification « en stase » (US-064, RG-064, plan_20 Partie E). Cible
  // PROJET_B2, jamais revisité avant l'étape 22b (qui le vide de tout audit) : les étapes 16b/19f/22b vérifient
  // que cette qualification reste visible sur l'écran Obsolescence, la Synthèse des audits et le cumul avec
  // l'état « jamais audité », sans jamais affecter l'audit ni le calcul des indicateurs.
  await test.step('6b. Administration > Projets — en stase', async () => {
    const ligneB2 = page.locator('.projets-admin__ligne', { hasText: PROJET_B2.nom });
    const caseEnStase = ligneB2.locator('.projets-admin__en-stase input[type="checkbox"]');
    await expect(caseEnStase).not.toBeChecked();

    await caseEnStase.check();

    await expect(caseEnStase).toBeChecked();
    // Notifications des créations de projets précédentes potentiellement encore affichées (non encore
    // auto-fermées) : ciblée par son texte plutôt que `attendreNotificationSucces` (qui ne retiendrait que la
    // première notification encore visible, pas nécessairement la plus récente).
    await expect(
      page.locator('#notification .notification__item--succes', { hasText: 'en stase' }),
    ).toBeVisible();
  });

  // 7. Administration > Sources — une source GitLab et une source Sonar par projet (huit au total).
  await test.step('7. Administration > Sources', async () => {
    await avantChangementEcran(page, '07-administration-sources');
    await page.locator('#administration-onglet-sources').click();

    const projetsParGroupe: readonly (readonly [
      typeof GROUPE_A,
      { readonly nom: string; readonly description: string },
      (typeof SOURCES)[keyof typeof SOURCES],
    ])[] = [
      [GROUPE_A, PROJET_A1, SOURCES.a1],
      [GROUPE_A, PROJET_A2, SOURCES.a2],
      [GROUPE_B, PROJET_B1, SOURCES.b1],
      [GROUPE_B, PROJET_B2, SOURCES.b2],
    ];

    for (const [groupe, projet, source] of projetsParGroupe) {
      await page.locator('#sources-admin-champ-groupe').selectOption({ label: groupe.nom });
      await page.locator('#sources-admin-champ-projet').selectOption({ label: projet.nom });
      await creerSource(
        'depotGitlab',
        groupe.instanceGitlab.nom,
        source.idExterneGitlab,
        source.refAuditee,
      );
      await creerSource('projetSonar', groupe.instanceSonar.nom, source.idExterneSonar);
    }

    await expect(page.locator('#sources-admin-liste')).toContainText(SOURCES.b2.idExterneSonar);
  });

  // 7b. Administration > Métriques — onglet de volumétrie en lecture seule (US-055, RG-055).
  await test.step('7b. Administration > Métriques', async () => {
    await avantChangementEcran(page, '07b-administration-metriques');
    await page.locator('#administration-onglet-metriques').click();

    const metriques = page.locator('.metriques-admin');
    await expect(metriques).toContainText('Compteurs');
    await expect(metriques).toContainText('Poids du JSON en clair');
    // Le calcul natif bouchonné doit aboutir : au moins une valeur de poids en mégaoctets et le tableau de
    // ventilation en pourcentages.
    await expect(metriques).toContainText('Mo');
    await expect(metriques).toContainText('Ventilation du JSON en clair');
    await expect(metriques).toContainText('%');
  });

  // 8. Credentials — saisie par instance, test de connectivité, collage JSON, sauvegarde.
  await test.step('8. Credentials', async () => {
    await avantChangementEcran(page, '08-credentials');
    await page.locator('#shell-bouton-credentials').click();
    await expect(page).toHaveURL(/\/credentials$/);

    await page.locator('#credentials-instance-0-champ-credential').fill(CREDENTIAL_TEST);
    await page.locator('#credentials-instance-0-bouton-tester').click();
    await expect(page.locator('#credentials-instance-0-verdict')).toContainText('ms');

    await page.locator('#credentials-instance-1-champ-credential').fill(CREDENTIAL_TEST);
    await page.locator('#credentials-instance-2-champ-credential').fill(CREDENTIAL_TEST);

    // Collage JSON pour la quatrième instance plutôt que le formulaire par instance (US-003) : l'identifiant
    // réel de l'instance est lu depuis `data-instance-id` (le binding Angular `[name]` d'un contrôle `ngModel`
    // est consommé par la directive `NgModel` elle-même, jamais reflété sur l'attribut DOM natif — l'attribut
    // `data-instance-id` dédié, ajouté à cette phase, est donc nécessaire pour exposer cet identifiant au test).
    const identifiantInstance = await page
      .locator('#credentials-instance-3-champ-credential')
      .getAttribute('data-instance-id');
    await page
      .locator('#credentials-champ-collage')
      .fill(JSON.stringify({ [identifiantInstance ?? '']: CREDENTIAL_TEST }));
    await expect(page.locator('#credentials-instance-3-champ-credential')).toHaveValue(
      CREDENTIAL_TEST,
    );

    await page.locator('#credentials-bouton-tout-tester').click();
    await expect(page.locator('#credentials-instance-3-verdict')).toContainText('ms');

    await page.locator('#credentials-bouton-enregistrer').click();
    await attendreNotificationSucces(page);
  });

  // 9. Paramétrage > Réglages applicatifs — ajustement de la concurrence d'audit.
  await test.step('9. Paramétrage > Réglages applicatifs', async () => {
    await avantChangementEcran(page, '09-parametrage-reglages-applicatifs');
    await page.locator('#shell-lien-parametrage').click();
    await page.locator('#parametrage-onglet-seuils-referentiels').click();

    await page.locator('#reglages-applicatifs-bouton-modifier-concurrence').click();
    await page
      .locator('#reglages-applicatifs-champ-concurrence')
      .fill(String(REGLAGE_CONCURRENCE_AUDIT));
    await page.locator('#reglages-applicatifs-bouton-enregistrer-concurrence').click();
    await confirmerMotDePasse();
    // `SqmReglagesApplicatifsParametrageComponent.confirmerEnregistrementConcurrence` n'appelle
    // `NotificationService` qu'en cas d'échec (constat R12-02, cf. Phase 12 du plan) : le retour visuel attendu
    // est la fermeture du formulaire d'édition.
    await expect(page.locator('#reglages-applicatifs-champ-concurrence')).toBeHidden();
  });

  // 10. Paramétrage > Seuils et référentiels — un seuil, une règle de dépendance, un marqueur IA, une règle de
  // détection d'authentification (US-067).
  await test.step('10. Paramétrage > Seuils et référentiels', async () => {
    await avantChangementEcran(page, '10-parametrage-seuils-referentiels');

    await page
      .locator('#seuils-parametrage-champ-vitalite-mort-jours')
      .fill(String(SEUIL_VITALITE_MORT_JOURS));
    await page.locator('#seuils-parametrage-bouton-enregistrer').click();
    await confirmerMotDePasse();
    await attendreNotificationSucces(page);

    await page.locator('#referentiels-parametrage-bouton-ajouter-dependance').click();
    await page
      .locator('#referentiels-parametrage-champ-motif-dependance')
      .fill(REGLE_DEPENDANCE.motif);
    await page
      .locator('#referentiels-parametrage-champ-versions-dependance')
      .fill(REGLE_DEPENDANCE.versionsInitiales);
    await page.locator('#referentiels-parametrage-bouton-enregistrer-dependance').click();
    await confirmerMotDePasse();
    await expect(page.locator('#referentiels-parametrage-liste-dependances')).toContainText(
      REGLE_DEPENDANCE.motif,
    );

    await page.locator('#referentiels-parametrage-bouton-ajouter-marqueur-ia').click();
    await page.locator('#referentiels-parametrage-champ-motif-marqueur-ia').fill(MARQUEUR_IA.motif);
    await page.locator('#referentiels-parametrage-champ-outil-marqueur-ia').fill(MARQUEUR_IA.outil);
    await page.locator('#referentiels-parametrage-bouton-enregistrer-marqueur-ia').click();
    await confirmerMotDePasse();
    // `confirmerEnregistrementMarqueurIa` n'appelle `NotificationService` qu'en cas d'échec (constat R12-02, cf.
    // Phase 12 du plan) : le retour visuel attendu est l'ajout à la liste des marqueurs IA.
    await expect(page.locator('#referentiels-parametrage-liste-marqueurs-ia')).toContainText(
      MARQUEUR_IA.motif,
    );

    // US-067 : règle de détection d'authentification (les règles par défaut sont déjà présentes).
    const listeAuthentification = page.locator('#referentiels-parametrage-liste-authentification');
    await expect(listeAuthentification).toContainText('spring-boot-starter-oauth2-client');
    await page.locator('#referentiels-parametrage-bouton-ajouter-authentification').click();
    await page
      .locator('#referentiels-parametrage-champ-mode-authentification')
      .selectOption({ label: REGLE_AUTHENTIFICATION.mode });
    await page
      .locator('#referentiels-parametrage-champ-motif-authentification')
      .fill(REGLE_AUTHENTIFICATION.motif);
    await page.locator('#referentiels-parametrage-bouton-enregistrer-authentification').click();
    await confirmerMotDePasse();
    // Les notifications de succès de cette étape s'empilent : le retour visuel vérifié est l'ajout à la liste.
    await expect(listeAuthentification).toContainText(REGLE_AUTHENTIFICATION.motif);
  });

  // 11. Sauvegarde du fichier (bouton barre supérieure).
  await test.step('11. Sauvegarde du fichier', async () => {
    await avantChangementEcran(page, '11-sauvegarde');
    await page.locator('#shell-bouton-sauvegarder').click();
    await confirmerMotDePasse();
    // `SqmShellComponent.confirmerSauvegarde` n'appelle `NotificationService` qu'en cas d'échec (constat R12-02,
    // cf. Phase 12 du plan) : le retour visuel attendu est la fermeture de la modale de confirmation.
    await expect(page.locator('#confirmation-mot-de-passe-champ')).toBeHidden();
  });

  // 12. Audits > Constitution de campagne — première campagne sur les quatre projets.
  await test.step('12. Audits > Constitution de campagne (1re campagne)', async () => {
    await avantChangementEcran(page, '12-constitution-campagne');
    await page.locator('#shell-lien-audits').click();
    await expect(page).toHaveURL(/\/audits\/constitution-campagne$/);

    await page.locator('#constitution-campagne-case-tout-selectionner').check();
    // US-058 (plan_18) : carte « Options », case décochée par défaut, cochée pour calculer la date de prise en
    // charge des projets sélectionnés pendant cette campagne.
    const casePriseEnCharge = page.locator('#constitution-campagne-case-prise-en-charge');
    await expect(casePriseEnCharge).not.toBeChecked();
    await casePriseEnCharge.check();
    await page.locator('#constitution-campagne-bouton-lancer').click();
    await confirmerMotDePasse();
  });

  // 13. Audits > Tableau de bord d'exécution — suivi jusqu'à complétion.
  await test.step('13. Audits > Tableau de bord (1re campagne)', async () => {
    await expect(page).toHaveURL(/\/audits\/tableau-de-bord$/);
    // Capture seule à l'arrivée (sans vérification des boutons) : cet écran se re-rend en continu pendant la
    // campagne (barre de progression, disparition du bouton « Annuler »), incompatible avec une itération par
    // index sur les boutons visibles. La vérification complète intervient une fois l'écran stabilisé, ci-dessous.
    await capturerEcran(page, '13-tableau-de-bord');
    await expect(page.locator('#tableau-de-bord-barre-progression')).toBeVisible();
    await expect(page.locator('#tableau-de-bord-termine')).toBeVisible({ timeout: 120_000 });
    await expect(page.locator('#tableau-de-bord-compteur')).toContainText('4 / 4');
    await verifierBoutonsVisibles(page);
  });

  // 14. Audits > Brouillon — intégration complète du premier audit de chaque projet.
  await test.step('14. Audits > Brouillon (1re intégration)', async () => {
    await naviguerVersBrouillon();
    await avantChangementEcran(page, '14-brouillon');

    await page.locator('#brouillon-bouton-integrer-tout').click();
    await confirmerMotDePasse();
    // Une fois toutes les entrées résolues, `SqmBrouillonComponent` navigue lui-même vers Constitution de
    // campagne (`router.navigateByUrl`), plutôt que de rester sur un Brouillon désormais vide.
    await expect(page).toHaveURL(/\/audits\/constitution-campagne$/);
  });

  // 15. Synthèse des audits — tableau dense, enregistrement d'une vue.
  await test.step('15. Synthèse des audits', async () => {
    await avantChangementEcran(page, '15-synthese-audits');
    await page.locator('#shell-lien-synthese-audits').click();
    await expect(page).toHaveURL(/\/synthese-audits$/);
    await expect(page.locator('#synthese-audits-compteur')).toContainText('4');

    // Enregistrement d'une vue portant une sélection de groupe non triviale (Groupe A), pour pouvoir en vérifier la
    // restauration plus bas (US-053, RG-053).
    await page.locator('#filtre-groupe-projet-groupe').selectOption({ label: GROUPE_A.nom });
    const groupeVueValeur = await page.locator('#filtre-groupe-projet-groupe').inputValue();
    await page.locator('#selecteur-vue-bouton-enregistrer-sous').click();
    await page.locator('#selecteur-vue-champ-nom').fill('Vue E2E');
    await page.locator('#selecteur-vue-bouton-enregistrer').click();
    await confirmerMotDePasse();
    // Depuis R12-03, `SqmSyntheseAuditsComponent.enregistrerVue` émet désormais une notification de succès (retour
    // visuel générique), en plus de la fermeture du formulaire : on l'attend puis on la ferme explicitement pour
    // qu'elle n'expire pas (auto-disparition à 5 s) pendant la vérification des boutons de l'étape suivante.
    await expect(page.locator('#selecteur-vue-champ-nom')).toBeHidden();
    await attendreNotificationSucces(page);
    await page.locator('button[aria-label="Fermer la notification"]').first().click();

    // Filtre remis à « tous les groupes », puis aller-retour d'écran, puis application de la vue enregistrée :
    // sa sélection de groupe doit être restaurée (« enregistrement d'une vue puis rechargement de sa sélection »).
    await page.locator('#filtre-groupe-projet-groupe').selectOption('');
    await page.locator('#shell-lien-accueil').click();
    await expect(page).toHaveURL(/\/accueil$/);
    await page.locator('#shell-lien-synthese-audits').click();
    await expect(page).toHaveURL(/\/synthese-audits$/);
    await page.locator('select[aria-label="Vue enregistrée"]').selectOption({ label: 'Vue E2E' });
    await expect(page.locator('#filtre-groupe-projet-groupe')).toHaveValue(groupeVueValeur);

    // Retour à « tous les groupes » pour ne pas restreindre l'étape 16 (Fiche projet du premier projet).
    await page.locator('#filtre-groupe-projet-groupe').selectOption('');
  });

  // 16. Fiche projet — détail d'un projet, assertions à bornes tolérantes sur les indicateurs Sonar.
  await test.step('16. Fiche projet', async () => {
    await avantChangementEcran(page, '16-fiche-projet');
    await page.locator('#tableau-dense-ligne-0').click();
    await expect(page).toHaveURL(/\/fiche-projet\//);

    // Indicateurs Sonar jitterés ± 10 % (bouchon) : bornes tolérantes plutôt que valeurs exactes.
    const couverture = page.locator('#fiche-projet-couverture');
    await expect(couverture).toBeVisible();
    const texteCouverture = (await couverture.textContent()) ?? '';
    const valeurCouverture = Number(/[\d.,]+/.exec(texteCouverture)?.[0]?.replace(',', '.'));
    if (!Number.isNaN(valeurCouverture)) {
      expect(valeurCouverture).toBeGreaterThanOrEqual(60 * 0.9);
      expect(valeurCouverture).toBeLessThanOrEqual(60 * 1.1);
    }

    // US-056 : dépendances ventilées en sections repliables par écosystème (Maven, NPM, Autres), fermées par
    // défaut. Le contenu des tables reste dans le DOM même section fermée (`filter({ hasText })` opère sur
    // `textContent`). `toBeAttached()` fait patienter jusqu'au rendu de la section avant les comptages non
    // ré-essayés ci-dessous.
    const sectionsDependances = page.locator('.fiche-projet__section-dependances');
    await expect(sectionsDependances.first()).toBeAttached();
    await expect(sectionsDependances.first()).not.toHaveAttribute('open');
    expect(
      await sectionsDependances.filter({ hasText: REGLE_DEPENDANCE.motif }).count(),
    ).toBeGreaterThan(0);
    expect(await sectionsDependances.filter({ hasText: 'obsolète' }).count()).toBeGreaterThan(0);

    // US-067 : ligne « Authentification » de la section Dépendances, deux modes détectés sur la dépendance de repli
    // du bouchon (OIDC par la règle par défaut, CAS par la règle ajoutée à l'étape 10), dans l'ordre fixe.
    const ligneAuthentification = page.locator('#fiche-projet-authentification');
    await expect(ligneAuthentification).toBeAttached();
    await expect(ligneAuthentification.locator('app-icone-authentification img')).toHaveCount(2);
    await expect(
      ligneAuthentification.locator('app-icone-authentification img').first(),
    ).toHaveAttribute('alt', 'Authentification OIDC');

    // US-057 : ligne « Langages principaux » au-dessus des dépendances, au moins une icône de langage
    // (le bouchon Sonar de repli fournit une ventilation `ncloc_language_distribution` à deux langages).
    const ligneLangages = page.locator('#fiche-projet-langages-principaux');
    await expect(ligneLangages).toBeAttached();
    expect(await ligneLangages.locator('app-icone-langage').count()).toBeGreaterThan(0);

    // US-058 (plan_18) : métadonnée « Âge chez nous » alimentée par le calcul de prise en charge de l'étape 12
    // (intégré à l'étape 14), et bouton « Recalculer ». Le bouchon TS est rejouable : l'empreinte du référentiel
    // `interne` n'ayant pas changé depuis, un recalcul reproduit la valeur stockée et n'entraîne aucune écriture
    // (décision 6) — la Fiche projet affiche « La date de prise en charge est inchangée. » sans ressaisie du mot
    // de passe.
    await expect(page.locator('#fiche-projet-age-chez-nous')).not.toHaveText('non calculée');
    await page.locator('#fiche-projet-bouton-recalculer-prise-en-charge').click();
    expect(await attendreNotificationSucces(page)).toContain('inchangée');
    // Aucune ressaisie du mot de passe : le recalcul reproduit la valeur stockée (décision 6). La notification est
    // refermée par `avantChangementEcran` au début de l'étape suivante (`fermerNotificationsVisibles`).
    await expect(page.locator('#confirmation-mot-de-passe-champ')).toBeHidden();
  });

  // 17. Liste de travail — qualification d'un membre inconnu depuis une alerte, traitement d'une autre alerte.
  await test.step('17. Liste de travail', async () => {
    await avantChangementEcran(page, '17-liste-travail');
    await page.locator('#shell-lien-liste-travail').click();
    await expect(page).toHaveURL(/\/liste-travail$/);

    await page.locator('#tableau-dense-ligne-0').click();
    await page.locator('#liste-travail-bouton-ouvrir-fiche-projet').click();
    await expect(page).toHaveURL(/\/fiche-projet\//);

    // US-017 : les trois sections de membres de la Fiche projet sont repliées par défaut ; on les déplie toutes
    // avant de chercher le lien « Qualifier ce membre » (sinon l'élément existe dans le DOM mais reste masqué).
    for (const resume of await page.locator('.fiche-projet__section-membres-resume').all()) {
      await resume.click();
    }

    const lienQualifier = page.getByRole('link', { name: 'Qualifier ce membre' }).first();
    if (await lienQualifier.count()) {
      await lienQualifier.click();
      // Le lien « Qualifier ce membre » porte toujours au moins `?groupeId=...`
      // (`queryParamsQualification`, jamais un objet vide) : `$` seul ne peut donc jamais correspondre ici,
      // à la différence des navigations sans paramètre de requête vers ce même écran (ex. ligne 149) — défaut
      // préexistant détecté en relecture isolée de l'incrément R15-01 à R15-06, indépendant de cet incrément
      // (cf. `docs/04_rapports/rapportDeDeveloppement.md`, Étape 15 incrément 1).
      await expect(page).toHaveURL(/\/administration(\?|$)/);
      await page.locator('#administration-onglet-groupes').click();
      await page.locator('#groupes-admin-sous-onglet-membres-connus').click();
      await page
        .locator('#membres-connus-admin-champ-groupe')
        .selectOption({ label: GROUPE_A.nom });
      await page.locator('#membres-connus-admin-bouton-creer').click();
      await page
        .locator('#membres-connus-admin-champ-critere')
        .fill(MEMBRE_A_QUALIFIER_DEPUIS_ALERTE.username);
      await page.locator('#membres-connus-admin-champ-type-critere').selectOption('username');
      await page
        .locator('#membres-connus-admin-champ-statut')
        .selectOption(MEMBRE_A_QUALIFIER_DEPUIS_ALERTE.statut);
      await page.locator('#membres-connus-admin-bouton-enregistrer').click();
      await confirmerMotDePasse();
      // `SqmMembresConnusAdminComponent.confirmerEnregistrement` n'appelle `NotificationService` qu'en cas
      // d'échec (constat R12-02, cf. Phase 12 du plan) : le retour visuel attendu est l'ajout à la liste, sur le
      // modèle déjà retenu à l'étape 5.
      await expect(page.locator('#membres-connus-admin-liste')).toContainText(
        MEMBRE_A_QUALIFIER_DEPUIS_ALERTE.username,
      );
    }

    await page.locator('#shell-lien-liste-travail').click();
    const autreAlerte = page.locator('#tableau-dense-ligne-0');
    if (await autreAlerte.count()) {
      await autreAlerte.click();
      const boutonTraiter = page.locator('#liste-travail-bouton-marquer-traitee');
      if (await boutonTraiter.count()) {
        await page.locator('#liste-travail-champ-commentaire').fill('Traité par le test E2E.');
        await boutonTraiter.click();
        await confirmerMotDePasse();
      }
    }
  });

  // 18. Audits (2e campagne complète) — second point d'historique pour comparaison et graphique.
  await test.step('18. Audits (2e campagne)', async () => {
    await avantChangementEcran(page, '18-audits-seconde-campagne');
    await page.locator('#shell-lien-audits').click();
    await expect(page).toHaveURL(/\/audits\/constitution-campagne$/);

    await page.locator('#constitution-campagne-case-tout-selectionner').check();
    await page.locator('#constitution-campagne-bouton-lancer').click();
    await confirmerMotDePasse();

    await expect(page).toHaveURL(/\/audits\/tableau-de-bord$/);
    await expect(page.locator('#tableau-de-bord-termine')).toBeVisible({ timeout: 120_000 });

    // Lien contextuel du groupe 1.3 (plan_16 incrément 8) : on exerce le bouton « Voir les résultats intégrés »
    // (son clic peut atterrir sur `/synthese-audits` si l'enregistrement asynchrone du brouillon n'est pas encore
    // terminé — course connue, cf. {@link naviguerVersBrouillon}), puis on garantit l'arrivée sur le Brouillon via
    // le lien permanent de la sidebar, qui route vers `/audits/brouillon` dès que le brouillon existe.
    await page.locator('#tableau-de-bord-bouton-resultats').click();
    await naviguerVersBrouillon();

    await page.locator('#brouillon-bouton-integrer-tout').click();
    await confirmerMotDePasse();
  });

  // 19. Synthèse graphique — graphique d'évolution (deux points désormais disponibles).
  await test.step('19. Synthèse graphique', async () => {
    await avantChangementEcran(page, '19-synthese-graphique');
    await page.locator('#shell-lien-synthese-graphique').click();
    await expect(page).toHaveURL(/\/synthese-graphique$/);

    // Depuis la mutualisation du filtre groupe/projet (plan_16 incrément 3), il n'y a plus de bouton « tout
    // sélectionner » propre à cet écran : le graphique se construit d'emblée sur l'ensemble des projets, le
    // filtre partagé étant hérité à « tous les groupes / aucune restriction de projet » (RG-053). Deux
    // campagnes ayant été intégrées, la série d'au moins un projet porte désormais plusieurs points et la
    // légende (une entrée par projet) est visible plutôt que l'état « aucune donnée ».
    await expect(page.locator('app-graphique-evolution')).toBeVisible();
    await expect(page.locator('.graphique-evolution__legende')).toBeVisible();

    // US-062, RG-062 (plan_17 chapitre 5) : les deux projets du groupe Alpha (même instance Sonar unique,
    // `e2e/donnees-test.ts`) partagent une montée de version Sonar bouchonnée (`10.4`), dédoublonnée en un seul
    // repère sur ce graphique — d'où un seul bouton « Montées de version Sonar » dans le panneau de bascule
    // (jamais deux), quel que soit le nombre de projets concernés. Désactivation puis réactivation du bouton.
    const boutonMonteeVersion = page.locator('.graphique-evolution__legende-categories button', {
      hasText: 'Montées de version Sonar',
    });
    await expect(boutonMonteeVersion).toHaveCount(1);
    await expect(boutonMonteeVersion).toHaveAttribute('aria-pressed', 'true');
    await boutonMonteeVersion.click();
    await expect(boutonMonteeVersion).toHaveAttribute('aria-pressed', 'false');
    await boutonMonteeVersion.click();
    await expect(boutonMonteeVersion).toHaveAttribute('aria-pressed', 'true');
  });

  // 19b. Obsolescence — grille de tuiles et modale de détail du dernier audit d'un projet (US-051).
  await test.step('19b. Obsolescence', async () => {
    await avantChangementEcran(page, '19b-obsolescence');
    await page.locator('#shell-lien-obsolescence').click();
    await expect(page).toHaveURL(/\/obsolescence$/);

    // Le bandeau de légende porte au moins les catégories de dépendance par défaut (exec, os, fmkBack, fmkFront).
    await expect(page.locator('.obsolescence__legende')).toContainText('exec');
    const premiereTuile = page.locator('.obsolescence__tuile').first();
    await expect(premiereTuile).toBeVisible();

    // US-067 : chaque tuile auditée porte une zone d'icônes d'authentification (OIDC et CAS sur le bouchon).
    await expect(
      page.locator('.obsolescence__tuile .obsolescence__authentification img').first(),
    ).toHaveAttribute('alt', 'Authentification OIDC');

    // US-057 : au moins une tuile porte une zone d'icônes de langage en fin de ligne du nom de projet.
    await expect(
      page.locator('.obsolescence__tuile .obsolescence__langages').first(),
    ).toBeAttached();

    // La modale de détail est pilotée par le paramètre de requête `projet` (plan_16 incrément 5) : son ouverture
    // est une étape d'historique, un recul dans l'historique la referme.
    await premiereTuile.click();
    await expect(page.locator('.obsolescence-detail')).toBeVisible();
    await expect(page).toHaveURL(/\/obsolescence\?projet=/);

    // Lien contextuel du groupe 1.1 (plan_16 incrément 6) : le pied de la modale ouvre la Fiche projet.
    await page.locator('#obsolescence-detail-fiche-projet').click();
    await expect(page).toHaveURL(/\/fiche-projet\//);

    // Retour à la modale puis fermeture par un second recul dans l'historique (revient à `/obsolescence`). On
    // exerce la navigation d'historique via `page.goBack()` plutôt que le bouton « Reculer » de la barre
    // supérieure : ce dernier, une fois la modale rouverte, est recouvert par le fond `.superposition` de la
    // modale (`position: fixed; inset: 0`, cf. `src/styles/_motifs.scss`) et n'est plus cliquable — cliquer à
    // travers un overlay est de toute façon un anti-pattern Playwright. `goBack`/`goForward` déclenchent la
    // même entrée/sortie d'historique que ces boutons (modale pilotée par le paramètre d'URL `projet`).
    await page.goBack();
    await expect(page.locator('.obsolescence-detail')).toBeVisible();
    await page.goBack();
    await expect(page.locator('.obsolescence-detail')).toHaveCount(0);
    await expect(page).toHaveURL(/\/obsolescence$/);

    // Avancer dans l'historique réaffiche la modale (déplacement dans l'historique, sans nouvelle entrée).
    await page.goForward();
    await expect(page.locator('.obsolescence-detail')).toBeVisible();
    await page.locator('#obsolescence-detail-fermer').click();
    await expect(page.locator('.obsolescence-detail')).toHaveCount(0);

    // US-068/RG-068 : filtre par motif de dépendance. Le constat de repli du bouchon porte
    // `org.exemple:lib-e2e 1.0.0` sur chaque projet audité du parcours : le motif glob la retrouve et la tuile
    // restitue `artifactId:version` (sans groupId, réservé à l'infobulle) ; un motif sans correspondance vide la grille avec un message dédié.
    const champDependance = page.locator('#obsolescence-filtre-dependance');
    await champDependance.fill('org.exemple:*');
    await expect(page.locator('.obsolescence__mention-dependance')).toContainText(
      '« org.exemple:* »',
    );
    await expect(premiereTuile.locator('.obsolescence__dependance')).toHaveText('lib-e2e:1.0.0');
    await champDependance.fill('dependance-introuvable-e2e');
    await expect(page.locator('.obsolescence__tuile')).toHaveCount(0);
    await expect(page.locator('.obsolescence__vide')).toContainText(
      'Aucun projet ne comporte de dépendance correspondant à « dependance-introuvable-e2e ».',
    );
    await champDependance.fill('');
    await expect(page.locator('.obsolescence__mention-dependance')).toHaveCount(0);
    await expect(premiereTuile).toBeVisible();

    await page.locator('#obsolescence-bouton-export').click();
  });

  // 19c. plan_16 — filtre groupe/projet mutualisé conservé d'un écran à l'autre (US-053, RG-053).
  await test.step('19c. Filtre mutualisé conservé entre écrans', async () => {
    await avantChangementEcran(page, '19c-filtre-mutualise');
    await page.locator('#shell-lien-synthese-audits').click();
    await expect(page).toHaveURL(/\/synthese-audits$/);

    await page.locator('#filtre-groupe-projet-groupe').selectOption({ label: GROUPE_A.nom });
    const groupeValeur = await page.locator('#filtre-groupe-projet-groupe').inputValue();
    expect(groupeValeur).not.toEqual('');

    // Le filtre partagé suit l'utilisateur sur l'écran Obsolescence sans transiter par l'URL.
    await page.locator('#shell-lien-obsolescence').click();
    await expect(page).toHaveURL(/\/obsolescence$/);
    await expect(page.locator('#filtre-groupe-projet-groupe')).toHaveValue(groupeValeur);

    // Remise à « tous les groupes » pour ne pas restreindre les écrans suivants du parcours.
    await page.locator('#filtre-groupe-projet-groupe').selectOption('');
  });

  // 19d. plan_16 — lien contextuel du groupe 1.2 (US-052) : carte « Dernière campagne » de l'Accueil.
  await test.step('19d. Lien contextuel du groupe 1.2', async () => {
    await avantChangementEcran(page, '19d-liens-contextuels');

    // La carte « Dernière campagne » route vers la Synthèse des audits tant qu'aucune campagne n'est en cours
    // (deux campagnes déjà terminées à ce stade). Le lien du groupe 1.1 est exercé à l'étape 19b, celui du
    // groupe 1.3 à l'étape 18.
    await page.locator('#shell-lien-accueil').click();
    await expect(page).toHaveURL(/\/accueil$/);
    await page.locator('#accueil-lien-derniere-campagne').click();
    await expect(page).toHaveURL(/\/synthese-audits$/);
  });

  // 19e. Commits des membres — régularité des poussées de code des membres connus `interne`/`username` actifs
  // d'un groupe (US-060, RG-060, plan_17 chapitre 4, amendé par plan_21 le 2026-09-16 : sélection unique du groupe
  // applicatif, plus de référence de groupe GitLab distant à saisir).
  await test.step('19e. Commits des membres', async () => {
    await avantChangementEcran(page, '19e-commits-membres');
    await page.locator('#shell-lien-commits-membres').click();
    await expect(page).toHaveURL(/\/commits-membres$/);

    // Bandeau permanent de dimension RH, non masquable.
    await expect(page.locator('.commits-membres__bandeau-rh')).toContainText(
      'indicateurs nominatifs de rythme de travail',
    );
    await expect(page.locator('.commits-membres__bandeau-rh button')).toHaveCount(0);

    // Sélection unique du groupe applicatif (Alpha porte une instance GitLab et les deux membres connus
    // `interne`/`username` ajoutés à l'étape 5) puis lancement de l'analyse.
    await page.locator('select[name="groupeSelectionneId"]').selectOption({ label: GROUPE_A.nom });
    await page.locator('.commits-membres__commande button[type="submit"]').click();

    // Les deux membres connus `interne`/`username` de l'étape 5 sont résolus par le jeu de démonstration du
    // bouchon TS (`mdurand` régulier, `jpetit` silencieux).
    const lignes = page.locator('.commits-membres__tableau tbody tr');
    await expect(lignes).toHaveCount(2);
    const premieresCellules = page.locator('.commits-membres__tableau tbody tr td:first-child');

    // Tri par défaut (score de risque décroissant) : le développeur « silencieux » apparaît en alerte et devant
    // le développeur « régulier ». Assertions sur l'ORDRE et la PRÉSENCE uniquement, jamais sur des magnitudes
    // (les horodatages du bouchon sont relatifs à `Date.now()`).
    const noms = await premieresCellules.allInnerTexts();
    const indexSilencieux = noms.findIndex((texte) =>
      texte.includes(MEMBRE_COMMITS_SILENCIEUX.critere),
    );
    const indexRegulier = noms.findIndex((texte) =>
      texte.includes(MEMBRE_COMMITS_REGULIER.critere),
    );
    expect(indexSilencieux).toBeGreaterThanOrEqual(0);
    expect(indexRegulier).toBeGreaterThanOrEqual(0);
    expect(indexSilencieux).toBeLessThan(indexRegulier);
    await expect(lignes.nth(indexSilencieux)).toContainText('Inactivité');

    // Le tri d'une autre colonne s'applique côté interface, sans nouvel appel réseau (le nombre de lignes reste 2,
    // seul l'ordre change). Deux clics sur « Développeur » -> tri alphabétique croissant (`jpetit` avant `mdurand`).
    const entete = page.locator('.commits-membres__tri', { hasText: 'Développeur' });
    await entete.click();
    await entete.click();
    await expect(lignes).toHaveCount(2);
    await expect(premieresCellules.first()).toContainText(MEMBRE_COMMITS_SILENCIEUX.critere);
  });

  // 19f. Obsolescence — projet « en stase » (US-064, RG-064) et bouton « Top 10 » (US-065, RG-065, plan_20
  // Parties E et F). PROJET_B2, marqué « en stase » à l'étape 6b, reste alors le seul « en stase » du parcours.
  await test.step('19f. Obsolescence — en stase et Top 10', async () => {
    await avantChangementEcran(page, '19f-obsolescence-en-stase-top10');
    await page.locator('#shell-lien-obsolescence').click();
    await expect(page).toHaveURL(/\/obsolescence$/);

    // Fond gris clair et infobulle explicite sur la tuile du projet « en stase », aucune autre tuile concernée.
    const tuileEnStase = page.locator('.obsolescence__tuile', { hasText: PROJET_B2.nom });
    await expect(tuileEnStase).toHaveClass(/obsolescence__tuile--en-stase/);
    await expect(tuileEnStase).toHaveAttribute('title', /Projet en stase/);
    const autresTuiles = page.locator('.obsolescence__tuile', { hasText: PROJET_B1.nom });
    await expect(autresTuiles).not.toHaveClass(/obsolescence__tuile--en-stase/);

    // Bouton « Top 10 » : inactif par défaut, bascule à l'activation, mention explicite dans le bandeau (lisible
    // à l'export PNG), retour à l'état inactif d'origine.
    const boutonTop10 = page.locator('#obsolescence-bouton-top10');
    await expect(boutonTop10).toHaveAttribute('aria-pressed', 'false');
    await boutonTop10.click();
    await expect(boutonTop10).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.obsolescence__mention-top10')).toContainText(
      'projets les plus en retard',
    );
    await boutonTop10.click();
    await expect(boutonTop10).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.obsolescence__mention-top10')).toHaveCount(0);

    // US-069/RG-069 (plan_24) : icône « sommeil » à gauche du nom du projet « en stase », absente des autres
    // tuiles du parcours (aucun dépôt inactif à la date de leur audit) ; le bouton de masquage, marqué d'une coche
    // à l'état actif, retire la tuile « en stase » de la grille, puis la réaffiche.
    await expect(
      tuileEnStase.locator('.obsolescence__ligne-nom app-icone-etat-depot img'),
    ).toHaveAttribute('src', 'etat-depot/sommeil.svg');
    await expect(autresTuiles.locator('app-icone-etat-depot')).toHaveCount(0);
    const boutonMasquer = page.getByRole('button', {
      name: 'Masquer les dépôts inactifs et les projets en stase',
    });
    await expect(boutonMasquer).toHaveAttribute('aria-pressed', 'false');
    const nombreTuiles = await page.locator('.obsolescence__tuile').count();
    await boutonMasquer.click();
    await expect(boutonMasquer).toHaveAttribute('aria-pressed', 'true');
    await expect(boutonMasquer.locator('.obsolescence__coche')).toBeVisible();
    await expect(tuileEnStase).toHaveCount(0);
    await expect(page.locator('.obsolescence__tuile')).toHaveCount(nombreTuiles - 1);
    await boutonMasquer.click();
    await expect(boutonMasquer).toHaveAttribute('aria-pressed', 'false');
    await expect(tuileEnStase).toBeVisible();
  });

  // 20. Comparaison entre deux audits — comparaison des deux audits intégrés d'un même projet.
  await test.step('20. Comparaison entre deux audits', async () => {
    await avantChangementEcran(page, '20-comparaison-audits');
    await naviguerVersFicheProjet();
    // « Âge chez nous » contient « (depuis … » uniquement pour un `premierCommitInterne` de statut `determine` :
    // discriminant fiable pour savoir si le raccourci « Depuis la prise en charge » doit être proposé à l'étape
    // suivante (les projets du Groupe A portent une règle `interne`, ceux du Groupe B non — US-058/US-059).
    const priseEnChargeDeterminee = (
      (await page.locator('#fiche-projet-age-chez-nous').textContent()) ?? ''
    ).includes('depuis');
    await page.locator('#fiche-projet-lien-comparer').click();
    await expect(page).toHaveURL(/\/comparaison-audits\//);

    await page.locator('#comparaison-audits-bouton-raccourci-dernier-precedent').click();
    await expect(page.locator('.comparaison-audits__table').first()).toBeVisible();

    // US-059 (plan_18) : quand `premierCommitInterne` est `determine`, le raccourci « Depuis la prise en charge »
    // est présent. Aucune campagne historique n'ayant été lancée dans ce parcours, aucun audit ne porte exactement
    // la date de prise en charge : le raccourci est donc désactivé, accompagné de l'invite à lancer une campagne
    // historique ciblant cette date.
    const raccourciPriseEnCharge = page.locator(
      '#comparaison-audits-bouton-raccourci-prise-en-charge',
    );
    if (priseEnChargeDeterminee) {
      await expect(raccourciPriseEnCharge).toBeVisible();
      await expect(raccourciPriseEnCharge).toBeDisabled();
      await expect(page.locator('#comparaison-audits-invite-prise-en-charge')).toBeVisible();
    } else {
      await expect(raccourciPriseEnCharge).toHaveCount(0);
    }
  });

  // 21. Paramétrage > Journal des modifications.
  await test.step('21. Paramétrage > Journal des modifications', async () => {
    await avantChangementEcran(page, '21-parametrage-journal');
    await page.locator('#shell-lien-parametrage').click();
    await page.locator('#parametrage-onglet-journal').click();
    // Depuis plan_16 (US-054/RG-054), le bouchon TS des vues enregistrées journalise chaque mutation de vue :
    // l'enregistrement de « Vue E2E » à l'étape 15 a produit une entrée d'origine « Vues enregistrées ». Le
    // journal n'est donc plus vide ici (les autres bouchons de cette phase n'alimentent toujours pas RG-023) ;
    // le retour visuel exploitable en `ng serve` est désormais cette entrée dans le tableau.
    await expect(page.locator('#journal-parametrage-tableau')).toContainText('Vue E2E');
    await expect(page.locator('#journal-parametrage-tableau')).toContainText('Vues enregistrées');
  });

  // 21b. Paramétrage > Vues enregistrées — administration centralisée (US-054) : renommage puis suppression de la
  // vue « Vue E2E » enregistrée à l'étape 15. Chaque mutation redemande le mot de passe (RG-002/RG-054).
  await test.step('21b. Paramétrage > Vues enregistrées', async () => {
    await avantChangementEcran(page, '21b-parametrage-vues-enregistrees');
    await page.locator('#parametrage-onglet-vues-enregistrees').click();

    const ligneVue = page
      .locator('.vues-enregistrees-parametrage__tableau tbody tr')
      .filter({ hasText: 'Vue E2E' });
    await expect(ligneVue).toHaveCount(1);

    await ligneVue.getByRole('button', { name: 'Renommer' }).click();
    await page
      .locator('input[aria-label="Nouveau nom de la vue Vue E2E"]')
      .fill('Vue E2E renommée');
    await page.getByRole('button', { name: 'Valider' }).click();
    await confirmerMotDePasse();
    await expect(
      page
        .locator('.vues-enregistrees-parametrage__tableau tbody tr')
        .filter({ hasText: 'Vue E2E renommée' }),
    ).toHaveCount(1);

    await page
      .locator('.vues-enregistrees-parametrage__tableau tbody tr')
      .filter({ hasText: 'Vue E2E renommée' })
      .getByRole('button', { name: 'Supprimer' })
      .click();
    await page.locator('#confirmation-suppression-bouton-confirmer').click();
    await confirmerMotDePasse();
    await expect(page.locator('.vues-enregistrees-parametrage__vide')).toBeVisible();
  });

  // 22. Paramétrage > Purge des audits — purge par âge, aucun audit récent supprimé.
  await test.step('22. Paramétrage > Purge des audits', async () => {
    await avantChangementEcran(page, '22-parametrage-purge');
    await page.locator('#parametrage-onglet-purge').click();

    await page.locator('#purge-parametrage-age-mode-suppression').check();
    await page.locator('#purge-parametrage-bouton-previsualiser-age').click();
    await expect(page.locator('#purge-parametrage-age-resultat-vide')).toBeVisible();
  });

  // 22b. Paramétrage > Suppression ciblée d'audits (US-063, RG-063, plan_20 Partie D) — liste transverse, filtres,
  // tout cocher, prévisualisation, rejet puis confirmation du mot de passe, disparition dans la Synthèse des
  // audits et le Journal. Cible les deux projets du groupe Beta (jamais revisités par les étapes suivantes, à la
  // différence du groupe Alpha dont le premier projet est réutilisé jusqu'à l'étape 25) : leur suppression
  // intégrale exerce à la fois la protection absente du premier/dernier audit (décision 12 du plan) et l'état
  // « jamais audité » qui en résulte, sans risquer les étapes ultérieures du parcours. La Comparaison d'audits
  // (également mentionnée par le plan) n'est pas revérifiée ici : elle n'a été ouverte, à l'étape 20, que sur un
  // projet du groupe Alpha, non concerné par cette suppression.
  await test.step('22b. Paramétrage > Suppression ciblée d’audits', async () => {
    await avantChangementEcran(page, '22b-parametrage-suppression-ciblee');

    // Filtre de date de réalisation / création sur demain : aucun des huit audits déjà intégrés (deux campagnes
    // désormais terminées, quatre projets) n'a de date de réalisation future — état particulier « aucun résultat »
    // couvert par le filtre principal du plan (date de réalisation / création), avant de le réinitialiser.
    const demain = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await page.locator('#purge-parametrage-ciblee-filtre-realisation-min').fill(demain);
    await expect(page.locator('#purge-parametrage-ciblee-aucun-resultat')).toBeVisible();
    await page.locator('#purge-parametrage-ciblee-filtre-realisation-min').fill('');
    await expect(page.locator('#purge-parametrage-ciblee-tableau')).toBeVisible();

    // Filtre par groupe (Beta) : quatre audits (deux campagnes × deux projets), aucun du groupe Alpha visible.
    await page
      .locator('#purge-parametrage-ciblee-filtre-groupe')
      .selectOption({ label: GROUPE_B.nom });
    const lignesBeta = page.locator('#purge-parametrage-ciblee-tableau tbody tr');
    await expect(lignesBeta).toHaveCount(4);
    await expect(page.locator('#purge-parametrage-ciblee-tableau')).not.toContainText(GROUPE_A.nom);

    // « Tout cocher le résultat filtré » puis prévisualisation : les deux projets Beta se retrouveraient sans
    // aucun audit (décision 12 du plan : aucune protection du premier/dernier audit, à la différence de la purge
    // par densité).
    const sectionCiblee = page.locator('#purge-parametrage-suppression-ciblee');
    await sectionCiblee.getByRole('button', { name: 'Tout cocher le résultat filtré' }).click();
    await expect(page.locator('#purge-parametrage-ciblee-compteur-selection')).toContainText(
      '4 audit(s) sélectionné(s) sur 2 projet(s)',
    );
    await page.locator('#purge-parametrage-ciblee-bouton-previsualiser').click();
    await expect(sectionCiblee).toContainText('4 audit(s) sur 2 projet(s)');
    await expect(page.locator('#purge-parametrage-ciblee-projets-vides')).toContainText(
      PROJET_B1.nom,
    );
    await expect(page.locator('#purge-parametrage-ciblee-projets-vides')).toContainText(
      PROJET_B2.nom,
    );

    // Rejet de la ressaisie du mot de passe (décision 12 : aucune écriture, sélection et prévisualisation
    // inchangées) avant la confirmation effective.
    await page.locator('#purge-parametrage-ciblee-bouton-supprimer').click();
    await expect(page.locator('#confirmation-mot-de-passe-champ')).toBeVisible();
    await page.locator('#confirmation-mot-de-passe-bouton-annuler').click();
    await expect(page.locator('#confirmation-mot-de-passe-champ')).toBeHidden();
    await expect(lignesBeta).toHaveCount(4);

    // Confirmation effective : notification de succès, section repassée sans résultat pour le filtre Beta toujours
    // actif (état particulier « aucun audit ne correspond aux filtres »).
    await page.locator('#purge-parametrage-ciblee-bouton-supprimer').click();
    await confirmerMotDePasse();
    expect(await attendreNotificationSucces(page)).toContain('suppression ciblée');
    await expect(page.locator('#purge-parametrage-ciblee-aucun-resultat')).toBeVisible();

    // Filtres réinitialisés : seuls les quatre audits restants du groupe Alpha apparaissent.
    await page.locator('#purge-parametrage-ciblee-filtre-groupe').selectOption('');
    await expect(page.locator('#purge-parametrage-ciblee-tableau tbody tr')).toHaveCount(4);
    await expect(page.locator('#purge-parametrage-ciblee-tableau')).not.toContainText(GROUPE_B.nom);

    // Synthèse des audits : les deux projets Beta sont désormais « jamais audité ». PROJET_B2, en outre marqué
    // « en stase » à l'étape 6b, reste identifiable comme tel : les deux traitements (grisage « jamais audité »,
    // fond et pastille « en stase ») cohabitent sans que l'un masque l'autre (décision 19 du plan, US-064/RG-064).
    await page.locator('#shell-lien-synthese-audits').click();
    await expect(page).toHaveURL(/\/synthese-audits$/);
    const ligneB1 = page.locator('.tableau-dense__ligne', { hasText: PROJET_B1.nom });
    await expect(ligneB1).toContainText('jamais audité');
    await expect(ligneB1).not.toHaveClass(/tableau-dense__ligne--en-stase/);
    const ligneB2 = page.locator('.tableau-dense__ligne', { hasText: PROJET_B2.nom });
    await expect(ligneB2).toContainText('jamais audité');
    await expect(ligneB2).toHaveClass(/tableau-dense__ligne--grisee/);
    await expect(ligneB2).toHaveClass(/tableau-dense__ligne--en-stase/);
    await expect(ligneB2.locator('.pastille-en-stase')).toBeVisible();
    // US-069/RG-069 (plan_24) : icône « sommeil » à gauche du nom, en plus de la pastille, y compris jamais audité.
    await expect(ligneB2.locator('app-icone-etat-depot img')).toHaveAttribute(
      'src',
      'etat-depot/sommeil.svg',
    );
    await expect(ligneB1.locator('app-icone-etat-depot')).toHaveCount(0);

    // Journal des modifications : une entrée récapitulative unique (RG-023), sur le modèle de la purge existante.
    await page.locator('#shell-lien-parametrage').click();
    await page.locator('#parametrage-onglet-journal').click();
    await expect(page.locator('#journal-parametrage-tableau')).toContainText('suppression ciblée');
  });

  // 23. Recherche transversale — recherche d'un des projets créés.
  await test.step('23. Recherche transversale', async () => {
    await avantChangementEcran(page, '23-recherche-transversale');
    await page.locator('#shell-bouton-recherche').click();
    await page.locator('#recherche-transversale-champ').fill(PROJET_A1.nom);
    await expect(page.locator('#recherche-transversale-resultats-entites')).toContainText(
      PROJET_A1.nom,
    );
    await page.keyboard.press('Escape');
  });

  // 24. Verrouillage / déverrouillage de session.
  await test.step('24. Verrouillage / déverrouillage de session', async () => {
    await avantChangementEcran(page, '24-verrouillage');
    await page.locator('#shell-bouton-verrouiller').click();
    await expect(page.locator('.verrouillage__titre')).toBeVisible();

    await page.locator('#confirmation-mot-de-passe-champ').fill(MOT_DE_PASSE_FICHIER);
    await page.locator('#confirmation-mot-de-passe-bouton-confirmer').click();
    await expect(page.locator('.verrouillage__titre')).toHaveCount(0);
  });

  // 25. Revérification finale — règle de dépendance modifiée, second membre qualifié, jugement recalculé.
  await test.step('25. Revérification finale', async () => {
    await avantChangementEcran(page, '25-reverification-finale');
    await page.locator('#shell-lien-parametrage').click();
    await page.locator('#parametrage-onglet-seuils-referentiels').click();

    // La liste des règles de dépendances est triée par motif (`reglesDependancesTriees`) et contient aussi la règle
    // `java` par défaut de la racine bouchonnée : l'index `dependance-0` ne désigne donc pas la règle créée à
    // l'étape 10. On cible la ligne par son motif pour modifier la bonne règle.
    await page
      .locator('.referentiels-parametrage__ligne', { hasText: REGLE_DEPENDANCE.motif })
      .getByRole('button', { name: 'Modifier' })
      .click();
    await page
      .locator('#referentiels-parametrage-champ-versions-dependance')
      .fill(REGLE_DEPENDANCE.versionsRevues);
    await page.locator('#referentiels-parametrage-bouton-enregistrer-dependance').click();
    await confirmerMotDePasse();
    // Constat R12-02 (cf. Phase 12 du plan) : le retour visuel attendu est la mise à jour de la liste, pas une
    // notification (jamais émise par ce composant en cas de succès).
    await expect(page.locator('#referentiels-parametrage-liste-dependances')).toContainText(
      REGLE_DEPENDANCE.motif,
    );

    await naviguerVersFicheProjet();
    // US-056 : la dépendance révisée relève d'une des sections repliables par écosystème.
    expect(
      await page
        .locator('.fiche-projet__section-dependances')
        .filter({ hasText: 'maintenu' })
        .count(),
    ).toBeGreaterThan(0);
  });
});
