// Test de l'écran Obsolescence (cf. obsolescence.component.ts), généré avec l'assistance de l'IA (Claude Code),
// conformément à .claude/rules/01-usage-ia-et-conventions.md.
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { Component } from '@angular/core';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { invoke } from '@tauri-apps/api/core';
import { toPng } from 'html-to-image';
import { ContexteConsultationService } from '../../services/avecetat/etat/contexte-consultation.service';
import { DonneesApplicationService } from '../../services/avecetat/etat/donnees-application.service';
import { EtatSessionService } from '../../services/avecetat/etat/etat-session.service';
import { NotificationService } from '../../services/avecetat/etat/notification.service';
import type {
  Audit,
  DonneesRacine,
  Groupe,
  Resultat,
} from '../../services/avecetat/etat/types-donnees';
import { DomTestUtils } from '../../testing/dom-test.utils';
import { SqmObsolescenceComponent } from './obsolescence.component';

jest.mock('html-to-image', () => ({ toPng: jest.fn() }));
jest.mock('@tauri-apps/api/core', () => ({ invoke: jest.fn(), isTauri: jest.fn(() => true) }));

interface DependanceTest {
  readonly reference: string;
  readonly version: string;
  readonly manifeste: string;
}

/** Fabriques de données de test (classe à membres statiques uniquement). */
class DonneesDeTest {
  /**
   * Construit un audit régulier portant un résultat `gitlab.dependances` et, si une ventilation est fournie, un
   * résultat `sonar.ncloc` (RG-057).
   * @param date - Date de l'audit (`AAAA-MM-JJ`).
   * @param dependances - Dépendances constatées.
   * @param parLangage - Ventilation Sonar par langage ; omise pour simuler un audit sans `sonar.ncloc`.
   * @returns L'audit de test.
   */
  public static audit(
    date: string,
    dependances: readonly DependanceTest[],
    parLangage?: Readonly<Record<string, number>>,
  ): Audit {
    const resultats: Resultat[] = [
      {
        type: 'gitlab.dependances',
        sourceId: 'source-1',
        refEffective: 'main',
        shaTete: 'abc',
        dependances: dependances.map((dependance) => ({ ...dependance })),
      },
    ];
    if (parLangage !== undefined) {
      resultats.push({
        type: 'sonar.ncloc',
        sourceId: 'source-1',
        ncloc: Object.values(parLangage).reduce((somme, lignes) => somme + lignes, 0),
        parLangage,
      });
    }
    return {
      id: `audit-${date}`,
      date,
      campagneId: 'campagne-1',
      typeAudit: 'reguliere',
      resultats,
    };
  }

  /**
   * Construit un groupe avec un projet et ses audits.
   * @param groupeId - Identifiant du groupe.
   * @param nomGroupe - Nom du groupe.
   * @param projetId - Identifiant du projet.
   * @param nomProjet - Nom du projet.
   * @param audits - Audits du projet.
   * @param enStase - Qualification « en stase » du projet (US-064, RG-064, faux par défaut).
   * @returns Le groupe de test.
   */
  public static groupe(
    groupeId: string,
    nomGroupe: string,
    projetId: string,
    nomProjet: string,
    audits: readonly Audit[],
    enStase = false,
  ): Groupe {
    return {
      id: groupeId,
      nom: nomGroupe,
      description: '',
      instances: [],
      membresConnus: [],
      annotations: [],
      indicateursDesactives: [],
      projets: [
        {
          id: projetId,
          nom: nomProjet,
          description: '',
          iaAutorisee: false,
          enStase,
          sources: [],
          annotations: [],
          audits,
        },
      ],
    };
  }

  /**
   * Construit une racine de test avec les groupes fournis et le référentiel standard (catégories `exec`/`fmkBack`,
   * règles `java` -> exec et `org.springframework:*` -> fmkBack).
   * @param groupes - Groupes de la racine.
   * @returns La racine de test.
   */
  public static racine(groupes: readonly Groupe[]): DonneesRacine {
    return {
      versionSchema: 6,
      meta: {
        creeLe: '2026-01-01T00:00:00Z',
        modifieLe: '2026-01-01T00:00:00Z',
        application: 'Test',
      },
      groupes,
      referentiels: {
        reglesDependances: [
          {
            id: 'r-java',
            motif: 'java',
            categorie: 'cat-exec',
            versions: [
              { motifVersion: '21.*', statut: 'maintenu' },
              { motifVersion: '*', statut: 'obsolete' },
            ],
          },
          {
            id: 'r-spring',
            motif: 'org.springframework:*',
            categorie: 'cat-back',
            versions: [
              { motifVersion: '6.*', statut: 'maintenu' },
              { motifVersion: '*', statut: 'obsolete' },
            ],
          },
        ],
        reglesMarqueursIA: [],
        motifNommageBranches: '',
        reglesAuthentification: [],
        categoriesDependances: [
          { id: 'cat-exec', libelle: 'exec', sigle: 'EXE' },
          { id: 'cat-back', libelle: 'fmkBack', sigle: 'FMB' },
        ],
      },
      parametres: {
        seuils: {
          vitalite: { mourantJours: 180, mortJours: 365 },
          tailleDepot: { borneS: 20_000_000, borneL: 100_000_000, borneXL: 500_000_000 },
          couverture: { seuilRouge: 40, seuilOrange: 60 },
          fraicheurSonar: { toleranceJours: 7 },
          activiteSansQualite: { minCommits: 20, minNouvellesViolations: 10 },
          fraicheurAudit: { ancienJours: 30 },
          mrOuvertes: { ageOrangeJours: 30, ageRougeJours: 90, pourcentageConflitRouge: 50 },
          couleursViolations: {
            bloquant: { seuilOrange: 1, seuilRouge: 3 },
            critique: { seuilOrange: 10, seuilRouge: 25 },
          },
          materialiteBrouillon: { variationRelative: 0.1 },
        },
        verrouillage: { delaiInactiviteMinutes: 15, echecsAvantFermeture: 5 },
        audit: { concurrence: 4 },
        proxy: {},
        sauvegarde: { nombreSauvegardesSecurite: 5 },
        seuilAvertissementTailleOctets: 10_485_760,
        cadenceCommits: {
          fenetreJours: 28,
          seuilJoursOuvresSansPoussee: 3,
          multiplicateurEcartCadence: 2,
          ponderationInactivite: 0.5,
          ponderationEcartCadence: 0.3,
          ponderationSoiree: 0.2,
          heureDebutSoiree: 19,
          heureFinSoiree: 7,
          fuseauHoraire: 'Europe/Paris',
          comptesExclus: [],
        },
      },
      campagnes: [],
      brouillon: null,
      traitementsAlertes: [],
      journal: [],
      vuesEnregistrees: [],
    };
  }
}

/**
 * Composant factice cible des routes de test (`/obsolescence` et repli) : seul son enregistrement importe, jamais
 * son rendu ; le composant réellement sous test est instancié directement par `TestBed.createComponent`.
 */
@Component({ selector: 'app-composant-factice', template: '' })
class ComposantFactice {}

describe('SqmObsolescenceComponent', () => {
  let donneesApplication: DonneesApplicationService;
  let notification: NotificationService;
  // Stub mutable d'`ActivatedRoute` : le constructeur du composant lit `snapshot.queryParamMap` pour amorcer le
  // filtre partagé depuis un lien contextuel pré-filtrant (plan_16 groupe 1.1). Repositionné à vide avant chaque
  // test, renseigné ponctuellement par les tests qui exercent ce pré-filtrage.
  let routeStub: { snapshot: { queryParamMap: ReturnType<typeof convertToParamMap> } };

  beforeEach(async () => {
    jest.mocked(toPng).mockReset();
    jest.mocked(invoke).mockReset();
    routeStub = { snapshot: { queryParamMap: convertToParamMap({}) } };
    await TestBed.configureTestingModule({
      imports: [SqmObsolescenceComponent],
      providers: [
        provideRouter([
          { path: 'obsolescence', component: ComposantFactice },
          { path: '**', component: ComposantFactice },
        ]),
        { provide: ActivatedRoute, useValue: routeStub },
      ],
    }).compileComponents();
    donneesApplication = TestBed.inject(DonneesApplicationService);
    notification = TestBed.inject(NotificationService);
  });

  /**
   * Crée un fixture avec la racine fournie chargée dans le Store.
   * @param racine - Racine à charger, `undefined` pour ne charger aucun fichier.
   * @returns Le fixture rendu.
   */
  function creer(racine?: DonneesRacine): ComponentFixture<SqmObsolescenceComponent> {
    if (racine !== undefined) {
      donneesApplication.chargerRacine(racine);
    }
    const fixture = TestBed.createComponent(SqmObsolescenceComponent);
    fixture.detectChanges();
    return fixture;
  }

  /**
   * Simule l'ouverture de la modale de détail par le paramètre de requête `projet` de la route (US-052, RG-052) :
   * depuis le plan_16 incrément 5, `ouvrirDetail` navigue et c'est `withComponentInputBinding()` qui alimente en
   * retour l'`input` `projet` ; ce raccourci pose directement cet `input` là où seul le contenu de la modale est
   * sous test, sans dérouler un cycle de navigation complet.
   * @param fixture - Fixture du composant.
   * @param projetId - Identifiant de projet à porter dans le paramètre de requête, `undefined` pour refermer.
   */
  function poserParametreProjet(
    fixture: ComponentFixture<SqmObsolescenceComponent>,
    projetId: string | undefined,
  ): void {
    fixture.componentRef.setInput('projet', projetId);
    fixture.detectChanges();
  }

  it('affiche le titre et le paragraphe d’introduction', () => {
    const element = DomTestUtils.obtenirElementNatif(creer());
    expect(element.querySelector('h1')?.textContent).toContain('Obsolescence');
    expect(element.textContent).toContain('retard maximal');
  });

  it('calcule le retard maximal par catégorie pour chaque projet', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
          { reference: 'org.springframework:spring-core', version: '5.0.0', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;

    const ligne = composant.projetsAffiches()[0];
    expect(ligne.valeurParCategorie.get('cat-exec')).toBe(4); // 21 - 17
    expect(ligne.valeurParCategorie.get('cat-back')).toBe(1); // 6 - 5
    expect(composant.total()).toBe(1);
  });

  it('n’affiche que le sigle pour une catégorie sans dépendance concernée sur la tuile (repérage des catégories manquantes)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const tuile = DomTestUtils.obtenirElementNatif(creer(racine)).querySelector(
      '.obsolescence__tuile',
    );

    expect(tuile?.textContent).toContain('EXE');
    expect(tuile?.textContent).toContain('FMB');
    // cat-exec porte une valeur (java) -> une seule barre ; cat-back n'a aucune dépendance -> sigle seul.
    expect(tuile?.querySelectorAll('.barre-mesure__rail')).toHaveLength(1);
    expect(tuile?.querySelectorAll('app-barre-mesure')).toHaveLength(2);
  });

  it('borne le maximum de chaque catégorie sur tous les projets, filtres ignorés', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
      DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'Projet 2', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;
    expect(composant.maxParCategorie().get('cat-exec')).toBe(13); // 21 - 8
  });

  it('filtre par groupe via le filtre groupe/projet mutualisé (RG-053)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
      DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'Projet 2', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;

    composant.onSelectionGroupeProjet({ groupeId: 'g2', projetIds: null });
    expect(composant.projetsAffiches().map((ligne) => ligne.projetId)).toEqual(['p2']);
    composant.onSelectionGroupeProjet({ groupeId: null, projetIds: null });
    expect(composant.projetsAffiches()).toHaveLength(2);
  });

  it('filtre par projets via le filtre groupe/projet mutualisé (RG-053)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
      DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'Projet 2', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;
    expect(composant.projetsAffiches()).toHaveLength(2);

    composant.onSelectionGroupeProjet({ groupeId: null, projetIds: ['p1'] });
    expect(composant.projetsAffiches().map((ligne) => ligne.projetId)).toEqual(['p1']);

    composant.onSelectionGroupeProjet({ groupeId: null, projetIds: null });
    expect(composant.projetsAffiches()).toHaveLength(2);
  });

  it('exclut un projet hors des bornes min/max resserrées d’une catégorie', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]), // retard 4
      ]),
      DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'Projet 2', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' },
        ]), // retard 13
      ]),
    ]);
    const composant = creer(racine).componentInstance;

    composant.onChangerBorne('cat-exec', 'max', '10');
    expect(composant.projetsAffiches().map((ligne) => ligne.projetId)).toEqual(['p1']);
  });

  it('retient le dernier audit régulier antérieur ou égal à la date du filtre', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-01-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' },
        ]),
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;

    composant.onChangerDate('2026-03-01');
    expect(composant.projetsAffiches()[0].valeurParCategorie.get('cat-exec')).toBe(13); // audit de janvier
  });

  it('initialise la date du filtre au jour UTC, cohérent avec l’instant UTC porté par `Audit.date`', () => {
    // Régression : `filtreDate` (date du jour, par défaut) est comparée à `Audit.date`, un instant UTC
    // (`new Date().toISOString()`, RG-046) via `auditRetenu` — elle doit donc elle-même être calculée en UTC,
    // jamais via les accesseurs locaux (`getFullYear`/`getMonth`/`getDate`) qu'utilise
    // `ExportImageUtils.construireHorodatage` (réservé à l'horodatage local des noms de fichier d'export) : sur un
    // poste à fuseau négatif, le jour civil local reste en retard d'un jour sur le jour UTC entre minuit UTC et
    // l'heure locale équivalente, ce qui exclurait à tort de `auditRetenu` un audit horodaté aujourd'hui en UTC. Ce
    // test ne peut pas reproduire ce décalage dans cet environnement Jest (le fuseau du processus Node, figé sur
    // UTC dès la première résolution `Intl`/`Date`, ne suit pas une réaffectation de `process.env.TZ` en cours de
    // test) ; il fixe néanmoins le contrat attendu — calcul en UTC — contre une régression vers l'implémentation
    // locale précédente.
    jest.useFakeTimers({ advanceTimers: false });
    jest.setSystemTime(new Date('2026-01-15T23:30:00.000Z'));
    try {
      const composant = creer(DonneesDeTest.racine([])).componentInstance;
      expect(composant.filtreDate()).toBe('2026-01-15');
    } finally {
      jest.useRealTimers();
    }
  });

  it('calcule la médiane par catégorie sur les projets affichés', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'P1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]), // 4
      ]),
      DonneesDeTest.groupe('g2', 'G2', 'p2', 'P2', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '11', manifeste: 'pom.xml' },
        ]), // 10
      ]),
      DonneesDeTest.groupe('g3', 'G3', 'p3', 'P3', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' },
        ]), // 13
      ]),
    ]);
    const composant = creer(racine).componentInstance;
    expect(composant.medianeParCategorie().get('cat-exec')).toBe(10);
  });

  it('restitue le détail du dernier audit quand le paramètre de requête `projet` désigne un projet connu, dépendances triées par référence', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'org.springframework:spring-core', version: '5.0.0', manifeste: 'pom.xml' },
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const fixture = creer(racine);

    poserParametreProjet(fixture, 'p1');
    const detail = fixture.componentInstance.detailProjetSelectionne();
    expect(detail?.nomProjet).toBe('Projet 1');
    expect(detail?.lignes.map((ligne) => ligne.reference)).toEqual([
      'java',
      'org.springframework:spring-core',
    ]);
    expect(detail?.lignes[0]).toMatchObject({ categorie: 'exec', retard: '4', estJava: true });

    poserParametreProjet(fixture, undefined);
    expect(fixture.componentInstance.detailProjetSelectionne()).toBeNull();
  });

  it('ouvre la modale via `ouvrirDetail` puis la referme en reculant dans l’historique de navigation (US-052, RG-052)', async () => {
    const router = TestBed.inject(Router);
    const fixture = creer(
      DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '17', manifeste: 'pom.xml' },
          ]),
        ]),
      ]),
    );

    await router.navigateByUrl('/obsolescence');
    fixture.componentInstance.ouvrirDetail('p1');
    await fixture.whenStable();
    // `withComponentInputBinding()` alimenterait l'`input` `projet` sur un composant routé ; simulé ici (composant
    // instancié directement) pour que la garde de `fermerDetail` voie la modale ouverte.
    poserParametreProjet(fixture, 'p1');
    expect(router.url).toContain('projet=p1');

    fixture.componentInstance.fermerDetail();
    await fixture.whenStable();
    expect(router.url).toBe('/obsolescence');
  });

  it('ignore sans erreur un paramètre de requête `projet` désignant un projet inconnu, modale close (RG-052)', () => {
    const fixture = creer(DonneesDeTest.racine([]));
    poserParametreProjet(fixture, 'inexistant');
    expect(fixture.componentInstance.detailProjetSelectionne()).toBeNull();
  });

  it('affiche dans le pied de la modale un lien « Ouvrir la fiche projet » ciblant la Fiche projet, libellé rappelant la date de l’audit retenu (plan_16 groupe 1.1, US-052)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const fixture = creer(racine);
    poserParametreProjet(fixture, 'p1');

    const lien = DomTestUtils.obtenirElementNatif(fixture).querySelector<HTMLAnchorElement>(
      '#obsolescence-detail-fiche-projet',
    );
    expect(lien?.getAttribute('href')).toBe('/fiche-projet/p1');
    expect(lien?.textContent).toContain('2026-06-01');
  });

  it('amorce le filtre partagé depuis le paramètre de requête `groupeId` d’un lien contextuel pré-filtrant (plan_16 groupe 1.1, RG-053 [B.4])', () => {
    routeStub.snapshot.queryParamMap = convertToParamMap({ groupeId: 'g2' });
    const contexte = TestBed.inject(ContexteConsultationService);
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', []),
      DonneesDeTest.groupe('g2', 'G2', 'p2', 'Projet 2', []),
    ]);
    creer(racine);

    expect(contexte.etat().groupeId).toBe('g2');
    expect(contexte.filtreModifieParUtilisateur()).toBe(true);
  });

  it('distingue une même dépendance déclarée dans deux manifestes, sans plantage de rendu (B1)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'com.google.guava:guava', version: '31.0', manifeste: 'pom.xml' },
          { reference: 'com.google.guava:guava', version: '30.0', manifeste: 'build.gradle' },
        ]),
      ]),
    ]);
    const fixture = creer(racine);
    poserParametreProjet(fixture, 'p1');

    const lignes = fixture.componentInstance.detailProjetSelectionne()?.lignes ?? [];
    expect(lignes).toHaveLength(2);
    expect(lignes.map((ligne) => ligne.manifeste)).toEqual(['build.gradle', 'pom.xml']);
    expect(
      DomTestUtils.obtenirElementNatif(fixture).querySelectorAll(
        '.obsolescence-detail__tableau tbody tr',
      ),
    ).toHaveLength(2);
  });

  it('restaure le focus sur l’élément déclencheur à la fermeture de la modale (N7, RNF-019)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const fixture = creer(racine);
    const declencheur =
      DomTestUtils.obtenirElementNatif(fixture).querySelector<HTMLButtonElement>(
        '.obsolescence__tuile',
      );
    declencheur?.focus();
    expect(document.activeElement).toBe(declencheur);

    // `ouvrirDetail` mémorise l'élément déclencheur puis navigue ; `withComponentInputBinding()` alimenterait en
    // retour l'`input` `projet`, simulé ici par `poserParametreProjet`. Idem au retour pour la fermeture.
    fixture.componentInstance.ouvrirDetail('p1');
    poserParametreProjet(fixture, 'p1');
    fixture.componentInstance.fermerDetail();
    poserParametreProjet(fixture, undefined);

    expect(document.activeElement).toBe(declencheur);
    expect(fixture.componentInstance.detailProjetSelectionne()).toBeNull();
  });

  it('piège le focus dans le panneau de la modale (N7)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const fixture = creer(racine);
    poserParametreProjet(fixture, 'p1');
    const panneau =
      DomTestUtils.obtenirElementNatif(fixture).querySelector<HTMLElement>('.obsolescence-detail');
    // Sous-ensemble du sélecteur de `piegerFocus` (sans `input`/`[tabindex]`, absents de cette modale), suffisant
    // ici : le pied de la modale porte désormais un lien `<a>` (« Ouvrir la fiche projet », plan_16 groupe 1.1)
    // en plus du bouton « Fermer », d'où le premier/dernier focusable qui ne sont plus tous deux des `button`.
    const focusables =
      panneau?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [];
    const dernier = focusables[focusables.length - 1];
    dernier.focus();

    const evenement = new KeyboardEvent('keydown', { key: 'Tab' });
    const preventDefault = jest.spyOn(evenement, 'preventDefault');
    fixture.componentInstance.piegerFocus(evenement);

    expect(preventDefault).toHaveBeenCalled();
    expect(document.activeElement).toBe(focusables[0]);
  });

  it('indique « jamais audité » dans la modale d’un projet sans audit retenu', () => {
    const racine = DonneesDeTest.racine([DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [])]);
    const fixture = creer(racine);
    poserParametreProjet(fixture, 'p1');
    expect(fixture.componentInstance.detailProjetSelectionne()).toMatchObject({
      nomProjet: 'Projet 1',
      dateAudit: 'jamais audité',
      lignes: [],
    });
  });

  it('n’applique pas un filtre de catégorie ramené à sa pleine amplitude', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
      DonneesDeTest.groupe('g2', 'G2', 'p2', 'Projet 2', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;

    composant.onChangerBorne('cat-exec', 'max', '5');
    expect(composant.projetsAffiches()).toHaveLength(1);
    composant.onChangerBorne('cat-exec', 'max', '999');
    expect(composant.projetsAffiches()).toHaveLength(2);
  });

  it('restitue « — » dans la modale pour une dépendance hors référentiel', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'paquet-inconnu', version: '1.2.3', manifeste: 'package.json' },
        ]),
      ]),
    ]);
    const fixture = creer(racine);

    poserParametreProjet(fixture, 'p1');
    expect(fixture.componentInstance.detailProjetSelectionne()?.lignes[0]).toMatchObject({
      reference: 'paquet-inconnu',
      categorie: '—',
      retard: '—',
      estJava: false,
    });
  });

  it('construit l’infobulle d’un projet, catégorie sans dépendance incluse', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;
    const infobulle = composant.projetsAffiches()[0].infobulle;
    expect(infobulle).toContain('exec : 4 version(s) majeure(s) de retard');
    expect(infobulle).toContain('fmkBack : aucune dépendance');
  });

  describe('mode d’authentification (US-067, RG-067)', () => {
    /**
     * Construit une racine d'un projet unique, dont l'audit porte les dépendances fournies, avec deux règles de
     * détection (OIDC, CAS).
     * @param audits - Audits du projet.
     * @returns La racine de test.
     */
    function racineAuthentification(audits: readonly Audit[]): DonneesRacine {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', audits),
      ]);
      return {
        ...racine,
        referentiels: {
          ...racine.referentiels,
          reglesAuthentification: [
            { id: 'a1', mode: 'CAS', motif: 'org.jasig.cas.client:*' },
            { id: 'a2', mode: 'OIDC', motif: 'keycloak-js' },
          ],
        },
      };
    }

    it('affiche une icône réduite par mode détecté sur la tuile et enrichit l’infobulle', () => {
      const fixture = creer(
        racineAuthentification([
          DonneesDeTest.audit('2026-06-01', [
            {
              reference: 'org.jasig.cas.client:cas-client-core',
              version: '3.6.4',
              manifeste: 'pom.xml',
            },
            { reference: 'keycloak-js', version: '24.0.0', manifeste: 'package.json' },
          ]),
        ]),
      );
      const zone = DomTestUtils.obtenirElementNatif(fixture).querySelector(
        '.obsolescence__tuile .obsolescence__authentification',
      );
      const icones = Array.from(zone?.querySelectorAll('img') ?? []);
      expect(icones.map((icone) => icone.getAttribute('alt'))).toEqual([
        'Authentification OIDC',
        'Authentification CAS',
      ]);
      expect(icones[0]?.classList.contains('icone-authentification--sm')).toBe(true);
      expect(fixture.componentInstance.projetsAffiches()[0].infobulle).toContain(
        'Authentification : OIDC, CAS',
      );
    });

    it('affiche la mention neutre quand aucune règle ne correspond aux dépendances', () => {
      const fixture = creer(
        racineAuthentification([
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '17', manifeste: 'pom.xml' },
          ]),
        ]),
      );
      const icone = DomTestUtils.obtenirElementNatif(fixture).querySelector(
        '.obsolescence__authentification img',
      );
      expect(icone?.getAttribute('src')).toBe('authentification/aucun.svg');
      expect(fixture.componentInstance.projetsAffiches()[0].infobulle).toContain(
        'Authentification : aucune détectée',
      );
    });

    it('n’affiche aucune zone d’authentification quand l’audit retenu ne porte pas de résultat gitlab.dependances', () => {
      const audit = DonneesDeTest.audit('2026-06-01', []);
      const auditSansDependances: Audit = {
        ...audit,
        resultats: audit.resultats.filter((resultat) => resultat.type !== 'gitlab.dependances'),
      };
      const fixture = creer(racineAuthentification([auditSansDependances]));
      const tuile = DomTestUtils.obtenirElementNatif(fixture).querySelector('.obsolescence__tuile');
      expect(tuile).not.toBeNull();
      expect(tuile?.querySelector('.obsolescence__authentification')).toBeNull();
    });

    it('n’affiche aucune zone d’authentification pour un projet jamais audité', () => {
      const fixture = creer(racineAuthentification([]));
      const tuile = DomTestUtils.obtenirElementNatif(fixture).querySelector('.obsolescence__tuile');
      expect(tuile).not.toBeNull();
      expect(tuile?.querySelector('.obsolescence__authentification')).toBeNull();
      expect(fixture.componentInstance.projetsAffiches()[0].infobulle).not.toContain(
        'Authentification',
      );
    });
  });

  describe('langages principaux (US-057)', () => {
    it('affiche une icône par langage principal en fin de ligne du nom sur la tuile quand deux langages dépassent 10 %', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
          DonneesDeTest.audit(
            '2026-06-01',
            [{ reference: 'java', version: '17', manifeste: 'pom.xml' }],
            {
              java: 7000,
              ts: 3000,
            },
          ),
        ]),
      ]);
      const tuile = DomTestUtils.obtenirElementNatif(creer(racine)).querySelector(
        '.obsolescence__tuile',
      );
      const langages = tuile?.querySelector('.obsolescence__langages');
      expect(langages).not.toBeNull();
      expect(langages?.querySelectorAll('app-icone-langage')).toHaveLength(2);
    });

    it('n’affiche aucune zone de langages quand l’audit retenu ne porte pas de ventilation par langage', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '17', manifeste: 'pom.xml' },
          ]),
        ]),
      ]);
      const tuile = DomTestUtils.obtenirElementNatif(creer(racine)).querySelector(
        '.obsolescence__tuile',
      );
      expect(tuile?.querySelector('.obsolescence__langages')).toBeNull();
    });

    it('n’affiche aucune zone de langages pour un projet jamais audité', () => {
      const racine = DonneesDeTest.racine([DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [])]);
      const tuile = DomTestUtils.obtenirElementNatif(creer(racine)).querySelector(
        '.obsolescence__tuile',
      );
      expect(tuile).not.toBeNull();
      expect(tuile?.querySelector('.obsolescence__langages')).toBeNull();
    });

    it('n’affiche qu’une icône quand le second langage pèse moins de 10 %', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
          DonneesDeTest.audit(
            '2026-06-01',
            [{ reference: 'java', version: '17', manifeste: 'pom.xml' }],
            {
              java: 9500,
              ts: 500,
            },
          ),
        ]),
      ]);
      const tuile = DomTestUtils.obtenirElementNatif(creer(racine)).querySelector(
        '.obsolescence__tuile',
      );
      expect(tuile?.querySelectorAll('.obsolescence__langages app-icone-langage')).toHaveLength(1);
    });

    it('enrichit l’infobulle d’une ligne « Langages : … » quand la liste est non vide', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
          DonneesDeTest.audit(
            '2026-06-01',
            [{ reference: 'java', version: '17', manifeste: 'pom.xml' }],
            {
              java: 7000,
              ts: 3000,
            },
          ),
        ]),
      ]);
      const infobulle = creer(racine).componentInstance.projetsAffiches()[0].infobulle;
      expect(infobulle).toContain('Langages : java, ts');
    });
  });

  it('exclut un projet sous la borne min resserrée d’une catégorie', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'G1', 'p1', 'Projet 1', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '21', manifeste: 'pom.xml' }, // retard 0
        ]),
      ]),
      DonneesDeTest.groupe('g2', 'G2', 'p2', 'Projet 2', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '8', manifeste: 'pom.xml' }, // retard 13
        ]),
      ]),
    ]);
    const composant = creer(racine).componentInstance;

    composant.onChangerBorne('cat-exec', 'min', '5');
    expect(composant.projetsAffiches().map((ligne) => ligne.projetId)).toEqual(['p2']);
  });

  it('affiche un message quand aucune catégorie n’est définie', () => {
    const racine = DonneesDeTest.racine([]);
    const racineSansCategorie: DonneesRacine = {
      ...racine,
      referentiels: { ...racine.referentiels, categoriesDependances: [] },
    };
    const element = DomTestUtils.obtenirElementNatif(creer(racineSansCategorie));
    expect(element.textContent).toContain("Aucune catégorie de dépendance n'est définie");
  });

  it('associe une teinte distincte à chaque catégorie et cycle la palette au-delà de 6', () => {
    const racine = DonneesDeTest.racine([]);
    const septCategories = Array.from({ length: 7 }, (_valeur, index) => ({
      id: `c${index}`,
      libelle: `Cat ${index}`,
      sigle: 'CAT',
    }));
    const composant = creer({
      ...racine,
      referentiels: { ...racine.referentiels, categoriesDependances: septCategories },
    }).componentInstance;

    const couleurs = composant.couleurParCategorie();
    expect(couleurs.get('c0')).not.toBe(couleurs.get('c1'));
    expect(couleurs.get('c6')).toBe(couleurs.get('c0')); // 7e catégorie -> retour au début de la palette
    expect(couleurs.get('inconnue')).toBeUndefined();
  });

  it('exporte la grille en PNG et notifie du nom de fichier', async () => {
    jest.mocked(toPng).mockResolvedValue('data:image/png;base64,AAA');
    const succes = jest.spyOn(notification, 'succes');
    const composant = creer(DonneesDeTest.racine([])).componentInstance;

    await composant.exporterPng();

    expect(toPng).toHaveBeenCalledTimes(1);
    expect(succes).toHaveBeenCalledWith(expect.stringContaining('obsolescence-'));
  });

  it('applique un fond gris clair et une infobulle explicite à la tuile d’un projet « en stase » (US-064, RG-064)', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe(
        'g1',
        'Groupe 1',
        'p1',
        'Projet En Stase',
        [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '17', manifeste: 'pom.xml' },
          ]),
        ],
        true,
      ),
    ]);
    const tuile = DomTestUtils.obtenirElementNatif(creer(racine)).querySelector(
      '.obsolescence__tuile',
    );

    expect(tuile?.classList.contains('obsolescence__tuile--en-stase')).toBe(true);
    expect(tuile?.getAttribute('title')).toContain('Projet en stase');
  });

  it('n’applique aucun fond « en stase » à la tuile d’un projet actif', () => {
    const racine = DonneesDeTest.racine([
      DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet Actif', [
        DonneesDeTest.audit('2026-06-01', [
          { reference: 'java', version: '17', manifeste: 'pom.xml' },
        ]),
      ]),
    ]);
    const tuile = DomTestUtils.obtenirElementNatif(creer(racine)).querySelector(
      '.obsolescence__tuile',
    );

    expect(tuile?.classList.contains('obsolescence__tuile--en-stase')).toBe(false);
    expect(tuile?.getAttribute('title')).not.toContain('en stase');
  });

  describe('bouton « Top 10 » (US-065, RG-065, plan_20 Partie F)', () => {
    /**
     * Construit une racine portant `nombre` projets, chacun avec un unique constat `java` dont la version
     * détermine le score (`21 - version` = retard de la catégorie `cat-exec`, seule catégorie renseignée). Les
     * projets sont nommés `Projet00`, `Projet01`, … pour un départage alphabétique déterministe des ex æquo.
     * @param scores - Score voulu (retard, ≥ 0) pour chaque projet, dans l'ordre de création.
     * @returns La racine de test.
     */
    function racineAvecScores(scores: readonly number[]): DonneesRacine {
      return DonneesDeTest.racine(
        scores.map((score, index) => {
          const id = index.toString().padStart(2, '0');
          const version = 21 - score;
          return DonneesDeTest.groupe(`g${id}`, `Groupe${id}`, `p${id}`, `Projet${id}`, [
            DonneesDeTest.audit('2026-06-01', [
              { reference: 'java', version: String(version), manifeste: 'pom.xml' },
            ]),
          ]);
        }),
      );
    }

    it('reste inactif par défaut et conserve le tri par nom (aucune régression)', () => {
      const composant = creer(racineAvecScores([1, 5, 3])).componentInstance;
      expect(composant.topDixActif()).toBe(false);
      expect(composant.tuiles().map((t) => t.nomProjet)).toEqual([
        'Projet00',
        'Projet01',
        'Projet02',
      ]);
    });

    it('restreint la grille aux dix projets de plus grand score, triés par score décroissant puis nom croissant', () => {
      // 12 projets de scores distincts 1..12 : le Top 10 retient les scores 12..3, exclut 1 et 2.
      const scores = Array.from({ length: 12 }, (_, i) => i + 1);
      const composant = creer(racineAvecScores(scores)).componentInstance;

      composant.basculerTopDix();

      expect(composant.topDixActif()).toBe(true);
      const tuiles = composant.tuiles();
      expect(tuiles).toHaveLength(10);
      expect(tuiles[0].mesures.find((m) => m.categorieId === 'cat-exec')?.valeur).toBe(12);
      expect(tuiles.at(-1)?.mesures.find((m) => m.categorieId === 'cat-exec')?.valeur).toBe(3);
      expect(composant.total()).toBe(10);
    });

    it('conserve tous les projets ex æquo au score du dixième rang (décision 24)', () => {
      // 9 scores distincts (10..2) puis deux projets au score 1 (rangs 10 et 11 ex æquo) : la grille affiche 11 tuiles.
      const scores = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1];
      const composant = creer(racineAvecScores(scores)).componentInstance;

      composant.basculerTopDix();

      expect(composant.tuiles()).toHaveLength(11);
      expect(composant.total()).toBe(11);
    });

    it('exclut les projets de score nul même quand moins de dix projets sont en retard', () => {
      const composant = creer(racineAvecScores([0, 0, 3])).componentInstance;

      composant.basculerTopDix();

      expect(composant.tuiles()).toHaveLength(1);
      expect(composant.tuiles()[0].nomProjet).toBe('Projet02');
    });

    it('affiche un message d’état dédié quand le Top 10 actif ne retient aucun projet', () => {
      const fixture = creer(racineAvecScores([0, 0]));
      fixture.componentInstance.basculerTopDix();
      fixture.detectChanges();

      const element = DomTestUtils.obtenirElementNatif(fixture);
      expect(element.textContent).toContain('Aucun projet en retard ne correspond aux filtres.');
      expect(element.textContent).not.toContain('Aucun projet ne correspond aux filtres.');
    });

    it('applique le Top 10 après le filtre groupe/projet mutualisé (RG-053, décision 26)', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'ProjetG1', [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '11', manifeste: 'pom.xml' },
          ]),
        ]),
        DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'ProjetG2', [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '20', manifeste: 'pom.xml' },
          ]),
        ]),
      ]);
      const composant = creer(racine).componentInstance;
      composant.onSelectionGroupeProjet({ groupeId: 'g2', projetIds: null });

      composant.basculerTopDix();

      // Seul le projet du groupe filtré (score 1) doit apparaître, jamais celui du groupe exclu (score 10).
      expect(composant.tuiles().map((t) => t.nomProjet)).toEqual(['ProjetG2']);
    });

    it('recalcule le Top 10 quand un filtre est modifié après activation', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'ProjetG1', [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '11', manifeste: 'pom.xml' },
          ]),
        ]),
        DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'ProjetG2', [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '20', manifeste: 'pom.xml' },
          ]),
        ]),
      ]);
      const composant = creer(racine).componentInstance;
      composant.basculerTopDix();
      expect(
        composant
          .tuiles()
          .map((t) => t.nomProjet)
          .sort(),
      ).toEqual(['ProjetG1', 'ProjetG2']);

      composant.onSelectionGroupeProjet({ groupeId: 'g1', projetIds: null });

      expect(composant.tuiles().map((t) => t.nomProjet)).toEqual(['ProjetG1']);
    });

    it('bascule via le bouton, avec aria-pressed et un libellé « Top 10 »', () => {
      const fixture = creer(racineAvecScores([1, 2]));
      const element = DomTestUtils.obtenirElementNatif(fixture);
      const bouton = element.querySelector<HTMLButtonElement>('#obsolescence-bouton-top10');
      expect(bouton).not.toBeNull();
      expect(bouton?.getAttribute('aria-pressed')).toBe('false');

      bouton?.click();
      fixture.detectChanges();

      expect(bouton?.getAttribute('aria-pressed')).toBe('true');
      expect(element.textContent).toContain('projets les plus en retard');

      // Régression : la mention doit rester accolée au décompte total (même parent flex), pas un 3ᵉ enfant
      // direct du bandeau `justify-content: space-between` (qui la centrerait au lieu de l'accoler au total).
      const mention = element.querySelector('.obsolescence__mention-top10');
      const total = element.querySelector('.obsolescence__total');
      expect(mention?.parentElement).toBe(total?.parentElement);
    });

    it('redevient inactif à la reconstruction du composant (état local non persisté, décision 27)', () => {
      const racine = racineAvecScores([1, 2]);
      const premiereInstance = creer(racine).componentInstance;
      premiereInstance.basculerTopDix();
      expect(premiereInstance.topDixActif()).toBe(true);

      const nouvelleInstance = creer(racine).componentInstance;
      expect(nouvelleInstance.topDixActif()).toBe(false);
    });

    it('n’est jamais touché par l’application d’une vue enregistrée, qui ne porte que groupe/projet (US-028, RG-027)', () => {
      const composant = creer(racineAvecScores([1, 2])).componentInstance;
      composant.basculerTopDix();

      composant.appliquerVue({
        id: 'vue-1',
        nom: 'Vue',
        parDefaut: false,
        filtres: { groupeId: null, projetIds: null },
      });

      expect(composant.topDixActif()).toBe(true);
    });
  });

  describe('icônes d’état du dépôt et masquage (US-069, RG-069, plan_24)', () => {
    /**
     * Construit un audit régulier portant un constat `java` (version fixant le score de la catégorie `cat-exec`) et
     * un constat `gitlab.vitalite` par date de dernier commit fournie (une par source GitLab).
     * @param date - Date de l'audit (horodatage ou `AAAA-MM-JJ`).
     * @param datesDernierCommit - Dates de dernier commit, une par source ; vide pour un audit sans `gitlab.vitalite`.
     * @param versionJava - Version de `java` constatée.
     * @returns L'audit de test.
     */
    function auditAvecVitalite(
      date: string,
      datesDernierCommit: readonly string[],
      versionJava = '17',
    ): Audit {
      const audit = DonneesDeTest.audit(date, [
        { reference: 'java', version: versionJava, manifeste: 'pom.xml' },
      ]);
      return {
        ...audit,
        resultats: [
          ...audit.resultats,
          ...datesDernierCommit.map((dernierCommitLe, index): Resultat => ({
            type: 'gitlab.vitalite',
            sourceId: `source-${String(index + 1)}`,
            refEffective: 'main',
            shaTete: 'abc',
            dernierCommitLe,
          })),
        ],
      };
    }

    /**
     * Racine à quatre projets : actif, inactif (dernier commit 200 jours avant l'audit), en stase (dernier commit
     * récent) et sans constat `gitlab.vitalite`.
     * @returns La racine de test.
     */
    function racineQuatreEtats(): DonneesRacine {
      return DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Actif', [
          auditAvecVitalite('2026-06-01T10:00:00Z', ['2026-05-20']),
        ]),
        DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'Inactif', [
          auditAvecVitalite('2026-06-01T10:00:00Z', ['2025-11-13']),
        ]),
        DonneesDeTest.groupe(
          'g3',
          'Groupe 3',
          'p3',
          'EnStase',
          [auditAvecVitalite('2026-06-01T10:00:00Z', ['2026-05-30'])],
          true,
        ),
        DonneesDeTest.groupe('g4', 'Groupe 4', 'p4', 'SansVitalite', [
          auditAvecVitalite('2026-06-01T10:00:00Z', []),
        ]),
      ]);
    }

    /**
     * Source du pictogramme d'état du dépôt affiché sur la tuile d'un projet, `null` si aucune icône.
     * @param element - Élément racine rendu.
     * @param nomProjet - Nom du projet de la tuile.
     * @returns La source du pictogramme, ou `null`.
     */
    function sourceIconeTuile(element: HTMLElement, nomProjet: string): string | null {
      const tuile = Array.from(element.querySelectorAll('.obsolescence__tuile')).find(
        (candidate) =>
          candidate.querySelector('.obsolescence__nom-projet')?.textContent?.trim() === nomProjet,
      );
      return (
        tuile
          ?.querySelector('.obsolescence__ligne-nom app-icone-etat-depot img')
          ?.getAttribute('src') ?? null
      );
    }

    it('affiche « sommeil » pour un projet en stase, « tête de mort » pour un dépôt inactif, rien sinon', () => {
      const element = DomTestUtils.obtenirElementNatif(creer(racineQuatreEtats()));

      expect(sourceIconeTuile(element, 'Actif')).toBeNull();
      expect(sourceIconeTuile(element, 'Inactif')).toBe('etat-depot/inactif.svg');
      expect(sourceIconeTuile(element, 'EnStase')).toBe('etat-depot/sommeil.svg');
      expect(sourceIconeTuile(element, 'SansVitalite')).toBeNull();
    });

    it('n’affiche jamais la tête de mort sur un projet en stase, même au dépôt inactif', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe(
          'g1',
          'Groupe 1',
          'p1',
          'StaseAncien',
          [auditAvecVitalite('2026-06-01T10:00:00Z', ['2020-01-01'])],
          true,
        ),
      ]);
      const element = DomTestUtils.obtenirElementNatif(creer(racine));

      expect(sourceIconeTuile(element, 'StaseAncien')).toBe('etat-depot/sommeil.svg');
      expect(
        element.querySelectorAll('app-icone-etat-depot img[src="etat-depot/inactif.svg"]'),
      ).toHaveLength(
        1, // seule l'icône décorative du bouton de masquage
      );
    });

    it('porte l’ancienneté en infobulle de l’icône et de la tuile', () => {
      const composant = creer(racineQuatreEtats()).componentInstance;
      const tuile = composant.tuiles().find((t) => t.nomProjet === 'Inactif');

      expect(tuile?.etatDepot.type).toBe('inactif');
      expect(tuile?.infobulleEtatDepot).toBe('Dernier commit : 13/11/2025 (il y a 200 j)');
      expect(tuile?.infobulle).toContain('Dernier commit : 13/11/2025 (il y a 200 j)');
      expect(
        composant.tuiles().find((t) => t.nomProjet === 'Actif')?.infobulleEtatDepot,
      ).toBeUndefined();
    });

    it('retient la date de dernier commit la plus récente entre plusieurs sources GitLab', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'DeuxSources', [
          auditAvecVitalite('2026-06-01T10:00:00Z', ['2024-01-01', '2026-05-01']),
        ]),
      ]);
      const composant = creer(racine).componentInstance;

      expect(composant.tuiles()[0].etatDepot.type).toBe('aucun');
    });

    it('mesure l’ancienneté à la date de l’audit retenu par le filtre de date, jamais à la date du jour', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Projet', [
          auditAvecVitalite('2025-06-01T10:00:00Z', ['2024-01-01']),
          auditAvecVitalite('2026-06-01T10:00:00Z', ['2026-05-30']),
        ]),
      ]);
      const composant = creer(racine).componentInstance;
      // Audit retenu à la date du jour : celui du 2026-06-01, dernier commit de la veille -> aucun état.
      expect(composant.tuiles()[0].etatDepot.type).toBe('aucun');

      composant.onChangerDate('2025-12-31');

      // Audit retenu : celui du 2025-06-01, dernier commit 517 jours plus tôt -> inactif.
      expect(composant.tuiles()[0].etatDepot).toEqual({
        type: 'inactif',
        dernierCommitLe: '2024-01-01',
        joursDepuisDernierCommit: 517,
      });
    });

    it('masque les projets en stase et au dépôt inactif via le bouton, puis les réaffiche', () => {
      const fixture = creer(racineQuatreEtats());
      const element = DomTestUtils.obtenirElementNatif(fixture);
      const bouton = element.querySelector<HTMLButtonElement>(
        '#obsolescence-bouton-masquer-etat-depot',
      );
      expect(bouton?.getAttribute('aria-label')).toBe(
        'Masquer les dépôts inactifs et les projets en stase',
      );
      expect(bouton?.getAttribute('aria-pressed')).toBe('false');
      expect(bouton?.querySelector('.obsolescence__coche')).toBeNull();
      expect(fixture.componentInstance.total()).toBe(4);

      bouton?.click();
      fixture.detectChanges();

      expect(bouton?.getAttribute('aria-pressed')).toBe('true');
      expect(bouton?.querySelector('.obsolescence__coche')?.getAttribute('aria-hidden')).toBe(
        'true',
      );
      expect(fixture.componentInstance.tuiles().map((t) => t.nomProjet)).toEqual([
        'Actif',
        'SansVitalite',
      ]);
      expect(fixture.componentInstance.total()).toBe(2);
      // Aucune mention du masquage dans le bandeau (plan_24 décision 6).
      expect(element.querySelector('.obsolescence__bandeau')?.textContent).not.toContain('Masqu');

      bouton?.click();
      fixture.detectChanges();
      expect(fixture.componentInstance.total()).toBe(4);
    });

    it('applique le masquage avant le Top 10, qui retient alors dix projets parmi les projets visibles', () => {
      // 12 projets de scores 1..12 ; les deux plus en retard (11 et 12) sont inactifs.
      const racine = DonneesDeTest.racine(
        Array.from({ length: 12 }, (_, index) => {
          const id = index.toString().padStart(2, '0');
          const score = index + 1;
          const dernierCommit = score >= 11 ? '2020-01-01' : '2026-05-30';
          return DonneesDeTest.groupe(`g${id}`, `Groupe${id}`, `p${id}`, `Projet${id}`, [
            auditAvecVitalite('2026-06-01T10:00:00Z', [dernierCommit], String(21 - score)),
          ]);
        }),
      );
      const composant = creer(racine).componentInstance;

      composant.basculerMasquageEtatDepot();
      composant.basculerTopDix();

      const valeurs = composant
        .tuiles()
        .map((t) => t.mesures.find((m) => m.categorieId === 'cat-exec')?.valeur);
      expect(valeurs).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    });

    it('conserve les ex æquo au rang 10 du Top 10 calculé après le masquage', () => {
      // 13 projets : le plus en retard (score 20) est inactif ; parmi les 12 visibles, les scores 10..2 puis trois
      // projets au score 1 : le Top 10 retient 9 + 3 = 12 projets (ex æquo au rang 10 inclus).
      const scores = [20, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1];
      const racine = DonneesDeTest.racine(
        scores.map((score, index) => {
          const id = index.toString().padStart(2, '0');
          const dernierCommit = index === 0 ? '2020-01-01' : '2026-05-30';
          return DonneesDeTest.groupe(`g${id}`, `Groupe${id}`, `p${id}`, `Projet${id}`, [
            auditAvecVitalite('2026-06-01T10:00:00Z', [dernierCommit], String(21 - score)),
          ]);
        }),
      );
      const composant = creer(racine).componentInstance;

      composant.basculerMasquageEtatDepot();
      composant.basculerTopDix();

      expect(composant.tuiles()).toHaveLength(12);
      expect(composant.tuiles().map((t) => t.nomProjet)).not.toContain('Projet00');
      expect(composant.total()).toBe(12);
    });

    it('recalcule les médianes du bandeau sur les seuls projets restés visibles après masquage', () => {
      // Retards cat-exec : Actif 4, Inactif 13, EnStase 13, SansVitalite 4 -> médiane différente de 4 avant masquage,
      // égale à 4 après (seuls Actif et SansVitalite restent visibles).
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Actif', [
          auditAvecVitalite('2026-06-01T10:00:00Z', ['2026-05-20'], '17'),
        ]),
        DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'Inactif', [
          auditAvecVitalite('2026-06-01T10:00:00Z', ['2025-11-13'], '8'),
        ]),
        DonneesDeTest.groupe(
          'g3',
          'Groupe 3',
          'p3',
          'EnStase',
          [auditAvecVitalite('2026-06-01T10:00:00Z', ['2026-05-30'], '8')],
          true,
        ),
        DonneesDeTest.groupe('g4', 'Groupe 4', 'p4', 'SansVitalite', [
          auditAvecVitalite('2026-06-01T10:00:00Z', [], '17'),
        ]),
      ]);
      const composant = creer(racine).componentInstance;
      const medianeAvant = composant.medianeParCategorie().get('cat-exec');

      composant.basculerMasquageEtatDepot();

      expect(medianeAvant).not.toBe(4);
      expect(composant.medianeParCategorie().get('cat-exec')).toBe(4);
    });

    it('marque le bouton « Top 10 » d’une coche à l’état actif, au style du bouton d’export PNG', () => {
      const fixture = creer(racineQuatreEtats());
      const element = DomTestUtils.obtenirElementNatif(fixture);
      const bouton = element.querySelector<HTMLButtonElement>('#obsolescence-bouton-top10');
      expect(bouton?.classList.contains('bouton--marque')).toBe(true);
      expect(bouton?.querySelector('.obsolescence__coche')).toBeNull();

      bouton?.click();
      fixture.detectChanges();

      expect(bouton?.querySelector('.obsolescence__coche')).not.toBeNull();
      expect(
        element
          .querySelector('#obsolescence-bouton-masquer-etat-depot')
          ?.classList.contains('bouton--marque'),
      ).toBe(true);
    });

    it('redevient inactif à la reconstruction du composant et ignore les vues enregistrées (RG-027)', () => {
      const racine = racineQuatreEtats();
      const premiereInstance = creer(racine).componentInstance;
      premiereInstance.basculerMasquageEtatDepot();
      premiereInstance.appliquerVue({
        id: 'vue-1',
        nom: 'Vue',
        parDefaut: false,
        filtres: { groupeId: null, projetIds: null },
      });
      expect(premiereInstance.masquageEtatDepotActif()).toBe(true);

      expect(creer(racine).componentInstance.masquageEtatDepotActif()).toBe(false);
    });
  });

  describe('filtre par motif de dépendance (US-068, RG-068, plan_23)', () => {
    /**
     * Racine à trois projets : `Alpha` (spring-core 5.0.0 et 6.0.0 dans deux manifestes, spring-web 5.0.0, java 17),
     * `Beta` (java 11 seul), `Gamma` (jamais audité).
     * @returns La racine de test.
     */
    function racineDependances(): DonneesRacine {
      return DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Alpha', [
          DonneesDeTest.audit('2026-06-01', [
            {
              reference: 'org.springframework:spring-core',
              version: '6.0.0',
              manifeste: 'b/pom.xml',
            },
            {
              reference: 'org.springframework:spring-core',
              version: '5.0.0',
              manifeste: 'a/pom.xml',
            },
            {
              reference: 'org.springframework:spring-web',
              version: '5.0.0',
              manifeste: 'a/pom.xml',
            },
            { reference: 'java', version: '17', manifeste: 'pom.xml' },
          ]),
        ]),
        DonneesDeTest.groupe('g2', 'Groupe 2', 'p2', 'Beta', [
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '11', manifeste: 'pom.xml' },
          ]),
        ]),
        DonneesDeTest.groupe('g3', 'Groupe 3', 'p3', 'Gamma', []),
      ]);
    }

    /**
     * Saisit un motif dans le champ de filtre de dépendance, comme l'utilisateur.
     * @param fixture - Fixture du composant.
     * @param motif - Motif saisi.
     */
    function saisir(fixture: ComponentFixture<SqmObsolescenceComponent>, motif: string): void {
      const champ = DomTestUtils.obtenirElementNatif(fixture).querySelector(
        '#obsolescence-filtre-dependance',
      );
      if (!(champ instanceof HTMLInputElement)) {
        throw new Error('Champ de filtre de dépendance introuvable');
      }
      champ.value = motif;
      champ.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }

    it('est inactif par défaut : tous les projets sont affichés, sans liste de dépendances', () => {
      const fixture = creer(racineDependances());
      const composant = fixture.componentInstance;
      expect(composant.motifDependance()).toBeNull();
      expect(composant.total()).toBe(3);
      expect(
        DomTestUtils.obtenirElementNatif(fixture).querySelector('.obsolescence__dependances'),
      ).toBeNull();
      expect(composant.tuiles().every((t) => t.dependancesCorrespondantes.length === 0)).toBe(true);
    });

    it('ne conserve que les projets portant une dépendance correspondante, projet jamais audité exclu', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, 'java');
      expect(fixture.componentInstance.tuiles().map((t) => t.nomProjet)).toEqual(['Alpha', 'Beta']);

      saisir(fixture, 'Spring');
      expect(fixture.componentInstance.tuiles().map((t) => t.nomProjet)).toEqual(['Alpha']);
      expect(fixture.componentInstance.total()).toBe(1);
    });

    it('liste sur la tuile les couples « artifactId:version » correspondants, triés, et rappelle le motif dans le bandeau', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, ' org.springframework:spring-* ');

      const tuile = fixture.componentInstance.tuiles()[0];
      expect(tuile.dependancesCorrespondantes).toEqual([
        {
          reference: 'org.springframework:spring-core',
          artefact: 'spring-core',
          version: '5.0.0',
        },
        {
          reference: 'org.springframework:spring-core',
          artefact: 'spring-core',
          version: '6.0.0',
        },
        { reference: 'org.springframework:spring-web', artefact: 'spring-web', version: '5.0.0' },
      ]);
      expect(tuile.nombreDependancesMasquees).toBe(0);
      const element = DomTestUtils.obtenirElementNatif(fixture);
      const lignes = element.querySelectorAll('.obsolescence__tuile .obsolescence__dependance');
      expect(lignes).toHaveLength(3);
      // La tuile n'affiche que `artifactId:version`, le groupId restant réservé à l'infobulle.
      expect(lignes[0].textContent?.trim()).toBe('spring-core:5.0.0');
      expect(tuile.infobulle).toContain('  org.springframework:spring-core 5.0.0');
      expect(element.querySelector('.obsolescence__mention-dependance')?.textContent).toContain(
        '« org.springframework:spring-* »',
      );
    });

    it('limite la liste de la tuile à trois couples, mentionne le reste et complète l’infobulle', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, 'a');

      const tuile = fixture.componentInstance.tuiles().find((t) => t.nomProjet === 'Alpha');
      expect(tuile?.dependancesCorrespondantes).toHaveLength(3);
      expect(tuile?.nombreDependancesMasquees).toBe(1);
      expect(tuile?.infobulle).toContain('Dépendances correspondantes :');
      expect(tuile?.infobulle).toContain('  java 17');
      expect(tuile?.infobulle).toContain('  org.springframework:spring-web 5.0.0');
      expect(
        DomTestUtils.obtenirElementNatif(fixture).querySelector(
          '.obsolescence__dependances-masquees',
        )?.textContent,
      ).toContain('+ 1 autre(s)');
    });

    it('laisse les barres de catégorie et la valeur maximale inchangées (RG-051)', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, 'spring-web');

      const tuile = fixture.componentInstance.tuiles()[0];
      expect(tuile.mesures.find((m) => m.categorieId === 'cat-exec')?.valeur).toBe(4);
      expect(tuile.mesures.find((m) => m.categorieId === 'cat-exec')?.valeurMax).toBe(10);
      expect(fixture.componentInstance.medianeParCategorie().get('cat-exec')).toBe(4);
    });

    it('affiche un message dédié quand aucun projet ne porte de dépendance correspondante', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, 'log4j');

      expect(fixture.componentInstance.total()).toBe(0);
      expect(DomTestUtils.obtenirElementNatif(fixture).textContent).toContain(
        'Aucun projet ne comporte de dépendance correspondant à « log4j ».',
      );
    });

    it('conserve le message générique quand la dépendance existe mais que les projets la portant sont écartés par un autre filtre', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, 'spring');
      fixture.componentInstance.onSelectionGroupeProjet({ groupeId: 'g2', projetIds: null });
      fixture.detectChanges();

      const texte = DomTestUtils.obtenirElementNatif(fixture).textContent;
      expect(fixture.componentInstance.total()).toBe(0);
      expect(texte).toContain('Aucun projet ne correspond aux filtres.');
      expect(texte).not.toContain('Aucun projet ne comporte de dépendance');
    });

    it('examine les dépendances de l’audit retenu à la date du filtre', () => {
      const racine = DonneesDeTest.racine([
        DonneesDeTest.groupe('g1', 'Groupe 1', 'p1', 'Alpha', [
          DonneesDeTest.audit('2026-03-01', [
            { reference: 'log4j:log4j', version: '1.2.17', manifeste: 'pom.xml' },
          ]),
          DonneesDeTest.audit('2026-06-01', [
            { reference: 'java', version: '17', manifeste: 'pom.xml' },
          ]),
        ]),
      ]);
      const fixture = creer(racine);
      saisir(fixture, 'log4j');
      expect(fixture.componentInstance.total()).toBe(0);

      fixture.componentInstance.onChangerDate('2026-04-01');
      fixture.detectChanges();
      expect(fixture.componentInstance.tuiles()[0].dependancesCorrespondantes).toEqual([
        { reference: 'log4j:log4j', artefact: 'log4j', version: '1.2.17' },
      ]);
    });

    it('se combine en ET avec les bornes min/max et fait suivre la médiane au sous-ensemble affiché', () => {
      const fixture = creer(racineDependances());
      const composant = fixture.componentInstance;
      saisir(fixture, 'java');
      // Alpha exec 4, Beta exec 10 -> médiane 7 sur les deux projets affichés.
      expect(composant.medianeParCategorie().get('cat-exec')).toBe(7);

      composant.onChangerBorne('cat-exec', 'min', '5');
      expect(composant.tuiles().map((t) => t.nomProjet)).toEqual(['Beta']);
      expect(composant.medianeParCategorie().get('cat-exec')).toBe(10);

      saisir(fixture, 'spring');
      expect(composant.total()).toBe(0);
    });

    it('retient avec le motif « * » tous les projets portant au moins une dépendance', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, '*');
      expect(fixture.componentInstance.tuiles().map((t) => t.nomProjet)).toEqual(['Alpha', 'Beta']);
    });

    it('redevient inactif quand le motif est vidé ou ne contient que des espaces', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, 'log4j');
      saisir(fixture, '   ');

      expect(fixture.componentInstance.motifDependance()).toBeNull();
      expect(fixture.componentInstance.total()).toBe(3);
      expect(
        DomTestUtils.obtenirElementNatif(fixture).querySelector(
          '.obsolescence__mention-dependance',
        ),
      ).toBeNull();
    });

    it('se combine en ET avec le filtre groupe/projet mutualisé et précède le Top 10 (RG-053, RG-065)', () => {
      const fixture = creer(racineDependances());
      const composant = fixture.componentInstance;
      saisir(fixture, 'java');
      composant.onSelectionGroupeProjet({ groupeId: 'g2', projetIds: null });
      expect(composant.tuiles().map((t) => t.nomProjet)).toEqual(['Beta']);

      composant.onSelectionGroupeProjet({ groupeId: null, projetIds: null });
      composant.basculerTopDix();
      // Alpha : exec 4 + fmkBack 1 = 5 ; Beta : exec 10 -> Beta en tête.
      expect(composant.tuiles().map((t) => t.nomProjet)).toEqual(['Beta', 'Alpha']);
      expect(composant.tuiles()[0].dependancesCorrespondantes).toEqual([
        { reference: 'java', artefact: 'java', version: '11' },
      ]);
    });

    it('met en évidence dans la modale les lignes correspondant au motif, sans filtrer le tableau', () => {
      const fixture = creer(racineDependances());
      saisir(fixture, 'spring-web');
      poserParametreProjet(fixture, 'p1');

      const lignes = fixture.componentInstance.detailProjetSelectionne()?.lignes ?? [];
      expect(lignes).toHaveLength(4);
      expect(
        lignes.filter((ligne) => ligne.correspondMotif).map((ligne) => ligne.reference),
      ).toEqual(['org.springframework:spring-web']);
      expect(
        DomTestUtils.obtenirElementNatif(fixture).querySelectorAll(
          '.obsolescence-detail__correspondance',
        ),
      ).toHaveLength(1);
    });

    it('ne met aucune ligne en évidence dans la modale quand le filtre est inactif', () => {
      const fixture = creer(racineDependances());
      poserParametreProjet(fixture, 'p1');
      expect(
        fixture.componentInstance.detailProjetSelectionne()?.lignes.some((l) => l.correspondMotif),
      ).toBe(false);
    });

    it('n’est jamais enregistré dans une vue (filtres limités à groupe/projet, RG-027)', async () => {
      const racine = racineDependances();
      const fixture = creer(racine);
      TestBed.inject(EtatSessionService).ouvrirFichier('/tmp/donnees-test.sqm');
      jest.mocked(invoke).mockResolvedValue(racine);
      saisir(fixture, 'java');

      await fixture.componentInstance.enregistrerVue({
        id: undefined,
        nom: 'Vue',
        parDefaut: false,
        motDePasse: 'mot-de-passe',
      });

      expect(invoke).toHaveBeenCalledWith(
        'definir_vue',
        expect.objectContaining({ filtres: { groupeId: null, projetIds: null } }),
      );
    });
  });

  describe('vues enregistrées (US-028, RG-027 amendée, plan_16 incrément 3)', () => {
    it('applique la sélection groupe/projet portée par une vue choisie', () => {
      const composant = creer(DonneesDeTest.racine([])).componentInstance;

      composant.appliquerVue({
        id: 'v1',
        nom: 'Mon périmètre',
        parDefaut: false,
        filtres: { groupeId: 'g1', projetIds: ['p1'] },
      });

      expect(composant.filtreGroupeId()).toBe('g1');
      expect(composant.filtreProjetIds()).toEqual(['p1']);
    });

    it('ignore silencieusement une vue dont les filtres ne correspondent pas à la forme attendue', () => {
      const composant = creer(DonneesDeTest.racine([])).componentInstance;
      composant.onSelectionGroupeProjet({ groupeId: 'g1', projetIds: null });

      composant.appliquerVue({ id: 'v1', nom: 'Invalide', parDefaut: false, filtres: 'texte' });
      composant.appliquerVue({
        id: 'v2',
        nom: 'Projets invalides',
        parDefaut: false,
        filtres: { groupeId: 'g1', projetIds: [42] },
      });

      expect(composant.filtreGroupeId()).toBe('g1');
    });

    it('enregistre une vue avec la sélection groupe/projet courante et met à jour la racine (US-028)', async () => {
      const racineInitiale = DonneesDeTest.racine([]);
      donneesApplication.chargerRacine(racineInitiale);
      TestBed.inject(EtatSessionService).ouvrirFichier('/tmp/donnees-test.sqm');
      const racineMiseAJour = { ...racineInitiale, versionSchema: 11 };
      jest.mocked(invoke).mockResolvedValue(racineMiseAJour);

      const composant = TestBed.createComponent(SqmObsolescenceComponent).componentInstance;
      composant.onSelectionGroupeProjet({ groupeId: 'g1', projetIds: null });

      await composant.enregistrerVue({
        id: undefined,
        nom: 'Ma vue',
        parDefaut: true,
        motDePasse: 'mot-de-passe',
      });

      expect(invoke).toHaveBeenCalledWith(
        'definir_vue',
        expect.objectContaining({
          ecran: 'obsolescence',
          versionFiltres: 1,
          parDefaut: true,
          filtres: { groupeId: 'g1', projetIds: null },
          motDePasse: 'mot-de-passe',
        }),
      );
      expect(notification.liste()).toEqual([expect.objectContaining({ type: 'succes' })]);
      expect(donneesApplication.racine()).toBe(racineMiseAJour);
    });

    it("affiche un message d'erreur lorsque l'enregistrement d'une vue échoue", async () => {
      donneesApplication.chargerRacine(DonneesDeTest.racine([]));
      TestBed.inject(EtatSessionService).ouvrirFichier('/tmp/donnees-test.sqm');
      jest.mocked(invoke).mockRejectedValue({ type: 'erreurInterne' });

      const composant = TestBed.createComponent(SqmObsolescenceComponent).componentInstance;
      await composant.enregistrerVue({
        id: undefined,
        nom: 'Ma vue',
        parDefaut: false,
        motDePasse: 'mot-de-passe',
      });

      expect(notification.liste()).toEqual([expect.objectContaining({ type: 'erreur' })]);
    });

    it('supprime une vue et met à jour la racine (US-028)', async () => {
      const racineInitiale = DonneesDeTest.racine([]);
      donneesApplication.chargerRacine(racineInitiale);
      TestBed.inject(EtatSessionService).ouvrirFichier('/tmp/donnees-test.sqm');
      const racineMiseAJour = { ...racineInitiale, versionSchema: 11 };
      jest.mocked(invoke).mockResolvedValue(racineMiseAJour);

      const composant = TestBed.createComponent(SqmObsolescenceComponent).componentInstance;
      await composant.supprimerVue({ id: 'v1', motDePasse: 'mot-de-passe' });

      expect(invoke).toHaveBeenCalledWith(
        'supprimer_vue',
        expect.objectContaining({ id: 'v1', motDePasse: 'mot-de-passe' }),
      );
      expect(donneesApplication.racine()).toBe(racineMiseAJour);
    });

    it('amorce le filtre partagé avec la vue par défaut de cet écran à l’ouverture (RG-053)', () => {
      const racine = DonneesDeTest.racine([]);
      const racineAvecVueParDefaut: DonneesRacine = {
        ...racine,
        vuesEnregistrees: [
          {
            id: 'v1',
            nom: 'Vue par défaut',
            ecran: 'obsolescence',
            versionFiltres: 1,
            parDefaut: true,
            filtres: { groupeId: 'g1', projetIds: null },
          },
        ],
      };
      const composant = creer(racineAvecVueParDefaut).componentInstance;

      expect(composant.filtreGroupeId()).toBe('g1');
      expect(composant.contexte.filtreModifieParUtilisateur()).toBe(false);
    });

    it('fait primer le paramètre de requête `groupeId` sur la vue par défaut de l’écran (RG-053 [B.4] n°1)', () => {
      routeStub.snapshot.queryParamMap = convertToParamMap({ groupeId: 'g2' });
      const racine = DonneesDeTest.racine([]);
      const racineAvecVueParDefaut: DonneesRacine = {
        ...racine,
        vuesEnregistrees: [
          {
            id: 'v1',
            nom: 'Vue par défaut',
            ecran: 'obsolescence',
            versionFiltres: 1,
            parDefaut: true,
            filtres: { groupeId: 'g1', projetIds: null },
          },
        ],
      };
      const composant = creer(racineAvecVueParDefaut).componentInstance;

      expect(composant.filtreGroupeId()).toBe('g2');
      expect(composant.contexte.filtreModifieParUtilisateur()).toBe(true);
    });

    it('ignore une vue dont la version de filtres est obsolète et avertit l’utilisateur', () => {
      const racine = DonneesDeTest.racine([]);
      const racineAvecVueObsolete: DonneesRacine = {
        ...racine,
        vuesEnregistrees: [
          {
            id: 'v1',
            nom: 'Ancienne vue',
            ecran: 'obsolescence',
            versionFiltres: 0,
            parDefaut: false,
            filtres: { groupeId: 'g1', projetIds: null },
          },
        ],
      };
      const composant = creer(racineAvecVueObsolete).componentInstance;

      expect(composant.vuesApplicables()).toHaveLength(0);
      expect(composant.nombreVuesIgnorees()).toBe(1);
    });
  });
});
