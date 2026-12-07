// Fichier généré avec l'assistance de l'IA (Claude Code), conformément à la mention d'origine requise par
// .claude/rules/01-usage-ia-et-conventions.md.
//
// Modale de détail pilotée par l'URL (plan_16, incrément 5 — US-052, RG-052) : l'ouverture de la modale du dernier
// audit d'un projet n'est plus un état interne du composant mais un paramètre de requête `projet` de la route
// `/obsolescence` (`withComponentInputBinding()`, `app.config.ts`), l'écran restant monté sous la modale. Ouvrir la
// modale revient à naviguer vers `/obsolescence?projet=<id>` (nouvelle étape d'historique) ; la fermer revient à
// reculer dans l'historique si possible, sinon à naviguer vers `/obsolescence` sans paramètre. Un paramètre
// désignant un projet supprimé depuis est ignoré sans erreur (modale close). Les autres écrans n'exposent aucune
// superposition dans l'URL ; seule cette modale l'est.
//
// Écran Obsolescence (US-051) : grille dense de tuiles, une par projet, portant un indicateur de retard en versions
// majeures par catégorie de dépendance (RG-050, RG-051). Toutes les valeurs sont recalculées à l'affichage depuis
// les constats bruts du dernier audit retenu de chaque projet et le référentiel courant (RG-011, RG-022) — aucun
// verdict n'est jamais stocké.
//
// Décisions arbitraires (à valider par un humain, cf. rapport de développement de cet incrément), faute de maquette
// haute-fidélité :
// - Audit retenu par projet : dernier audit RÉGULIER (`typeAudit !== 'historique'`) dont la date est antérieure ou
//   égale à la date du filtre (initialisée à aujourd'hui), sur le modèle de sélection de la Synthèse des audits.
// - Filtre par catégorie : un couple valeur min / valeur max par catégorie, appliqués en ET ; un couple laissé à
//   pleine amplitude (`[0, max]`) n'est pas un filtre actif (un projet sans valeur pour cette catégorie n'est alors
//   pas exclu) ; dès qu'un couple est resserré, un projet sans valeur pour cette catégorie est exclu (choix
//   surprenant relevé en relecture, N10 : conservé faute d'un comportement plus intuitif consensuel).
// - Palette : une teinte constante par catégorie, indexée par la position de la catégorie dans le référentiel
//   (`PALETTE_CATEGORIES`, cycle si plus de catégories que de teintes) ; la valeur est encodée par la seule
//   longueur de barre, la valeur numérique restant toujours affichée (RNF-020).
// - Médiane d'une catégorie : médiane des valeurs des projets AFFICHÉS ayant une valeur pour cette catégorie (les
//   projets sans valeur sont exclus du calcul, jamais comptés `0`).
//
// Toutes les données par tuile (mesures, infobulle) et la table des couleurs sont précalculées dans des `computed`
// (N9, relecture) : aucune méthode en O(n) n'est appelée depuis le gabarit dans une boucle de rendu.
//
// Évolution plan_22 (US-067, RG-067) : chaque tuile restitue en icônes réduites, avant les langages principaux, le
// ou les modes d'authentification détectés à partir des dépendances de l'audit retenu
// (`ModeAuthentificationUtils.detecter`, règles `referentiels.reglesAuthentification`), ou la mention neutre
// « aucune authentification détectée » ; rien sans constat `gitlab.dependances`.
//
// Évolution plan_23 (US-068, RG-068) : filtre textuel par motif de référence de dépendance (inclusion simple, ou
// glob ancré si le motif contient `*`, insensible à la casse et aux accents, `FiltreDependanceUtils`). Motif actif :
// seuls les projets dont l'audit retenu porte une dépendance correspondante sont affichés, chaque tuile listant les
// couples correspondants sous la forme `artifactId:version`, sans groupId (au plus
// {@link NOMBRE_MAX_DEPENDANCES_TUILE}, liste complète des références `référence version` en infobulle) et la modale mettant en évidence les lignes correspondantes. Barres de catégorie inchangées. Donnée
// locale transitoire, jamais persistée dans une vue enregistrée (RG-027), comme le Top 10.
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import type { InputSignal, Signal, WritableSignal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toPng } from 'html-to-image';
import { SqmBarreMesureComponent } from '../../composants/barre-mesure/barre-mesure.component';
import { SqmIconeLangageComponent } from '../../composants/icone-langage/icone-langage.component';
import { SqmIconeAuthentificationComponent } from '../../composants/icone-authentification/icone-authentification.component';
import { SqmIconeEtatDepotComponent } from '../../composants/icone-etat-depot/icone-etat-depot.component';
import { SqmSelecteurVueComponent } from '../../composants/selecteur-vue/selecteur-vue.component';
import type {
  DemandeEnregistrementVue,
  DemandeSuppressionVue,
  VueSelectionnable,
} from '../../composants/selecteur-vue/selecteur-vue.component';
import { SqmFiltreGroupeProjetComponent } from '../../composants/filtre-groupe-projet/filtre-groupe-projet.component';
import type {
  GroupeFiltrable,
  ProjetFiltrable,
  SelectionGroupeProjet,
} from '../../composants/filtre-groupe-projet/filtre-groupe-projet.component';
import { DonneesApplicationService } from '../../services/avecetat/etat/donnees-application.service';
import { ContexteConsultationService } from '../../services/avecetat/etat/contexte-consultation.service';
import { HistoriqueNavigationService } from '../../services/avecetat/etat/historique-navigation.service';
import type { EtatFiltreGroupeProjet } from '../../services/avecetat/etat/contexte-consultation.service';
import { NotificationService } from '../../services/avecetat/etat/notification.service';
import type { Audit, Resultat } from '../../services/avecetat/etat/types-donnees';
import { VuesEnregistreesUtils } from '../../services/sansetat/jugement/vues-enregistrees.utils';
import type {
  ResultatFiltrageVues,
  VueEnregistreeConnue,
} from '../../services/sansetat/jugement/vues-enregistrees.utils';
import { AgregationThemeFicheProjetUtils } from '../../services/sansetat/jugement/agregation-theme-fiche-projet.utils';
import { ExportImageUtils } from '../../services/sansetat/jugement/export-image.utils';
import {
  FiltreDependanceUtils,
  type DependanceCorrespondante,
} from '../../services/sansetat/jugement/filtre-dependance.utils';
import { LangagesPrincipauxUtils } from '../../services/sansetat/jugement/langages-principaux.utils';
import type { LangagePrincipal } from '../../services/sansetat/jugement/langages-principaux.utils';
import {
  ModeAuthentificationUtils,
  type DetectionAuthentification,
} from '../../services/sansetat/jugement/mode-authentification.utils';
import {
  ObsolescenceRetardUtils,
  type ObsolescenceCategorie,
} from '../../services/sansetat/jugement/obsolescence-retard.utils';
import { ObsolescenceTopUtils } from '../../services/sansetat/jugement/obsolescence-top.utils';
import { EtatDepotUtils, type EtatDepot } from '../../services/sansetat/jugement/etat-depot.utils';
import {
  ParametresJugementUtils,
  type CategorieDependance,
  type LectureDefensive,
  type RegleAuthentification,
  type RegleDependance,
  type SeuilsVitalite,
} from '../../services/sansetat/jugement/parametres-jugement.utils';
import {
  StatutObsolescenceUtils,
  type DependanceConstatee,
} from '../../services/sansetat/jugement/statut-obsolescence.utils';
import { TriAlphabetiqueUtils } from '../../services/sansetat/jugement/tri-alphabetique.utils';

/**
 * Identifiant stable de cet écran pour les vues enregistrées (US-028, RG-027), distinct de `syntheseAudits`,
 * `syntheseGraphique` et `listeTravail`. Écran ajouté au périmètre des vues par le plan_16 (RG-027 amendée).
 */
const ECRAN_OBSOLESCENCE = 'obsolescence';

/**
 * Version courante du schéma de filtres, commune à tous les écrans depuis le palier de migration `9` → `10`
 * (plan_16, incrément 2) : la forme de {@link FiltresObsolescence} (`{ groupeId, projetIds }`) est partagée.
 */
const VERSION_FILTRES_OBSOLESCENCE = 1;

/**
 * Forme des filtres persistée par une vue enregistrée (RG-027 amendée) : uniquement la sélection de groupe et de
 * projets, commune à tous les écrans. La date de l'audit retenu et les bornes min/max par catégorie n'entrent
 * jamais dans une vue (filtres complémentaires propres à l'écran, gérés localement).
 */
interface FiltresObsolescence {
  /** Identifiant du groupe sélectionné, `null` = tous les groupes. */
  readonly groupeId: string | null;
  /** Identifiants des projets sélectionnés, `null` = aucune restriction de projet. */
  readonly projetIds: readonly string[] | null;
}

/**
 * Origine d'une application de vue, pour distinguer une sélection explicite de l'utilisateur (qui prend le pas sur
 * la vue par défaut d'un écran, RG-053) de l'amorçage automatique par la vue par défaut à la première visite.
 */
type OrigineApplicationVue = 'utilisateur' | 'vueParDefaut';

/**
 * Nombre de projets déterminant le score seuil du bouton « Top 10 » (US-065, RG-065, décision 24 du plan_20 Partie
 * F) : valeur de présentation fixée arbitrairement par l'utilisateur (2026-09-11), distincte d'un seuil de
 * référentiel — aucun N configurable à ce stade (cf. plan_20 §15).
 */
const TAILLE_TOP_OBSOLESCENCE = 10;

/**
 * Nombre maximal de couples `référence version` correspondant au filtre de dépendance listés sur une tuile (US-068,
 * RG-068) : constante de présentation (décision 6 de plan_23, à valider par un humain), non un seuil de référentiel ;
 * au-delà, une mention « + N autre(s) » est affichée et la liste complète figure dans l'infobulle.
 */
const NOMBRE_MAX_DEPENDANCES_TUILE = 3;

/** Teintes catégorielles (même clarté/saturation) ; cyclées si le référentiel porte davantage de catégories. */
const PALETTE_CATEGORIES: readonly string[] = [
  'hsl(215 65% 52%)',
  'hsl(150 48% 42%)',
  'hsl(28 72% 52%)',
  'hsl(280 42% 55%)',
  'hsl(190 55% 45%)',
  'hsl(340 55% 55%)',
];

/** Retard d'obsolescence d'un projet, par catégorie, pour l'audit retenu (données brutes, avant filtrage). */
interface LigneObsolescence {
  readonly projetId: string;
  readonly nomProjet: string;
  readonly groupeId: string;
  readonly nomGroupe: string;
  /** Audit régulier retenu (le plus récent à la date du filtre), `undefined` si le projet n'en a aucun. */
  readonly audit: Audit | undefined;
  /** Retard par identifiant de catégorie ; une catégorie absente signifie « aucune valeur » (jamais `0`). */
  readonly valeurParCategorie: ReadonlyMap<string, number>;
  /** Qualification « en stase » du projet (US-064, RG-064) : fond gris clair de la tuile, purement visuel. */
  readonly enStase: boolean;
  /**
   * Langages principaux du projet (RG-057), sélectionnés à partir de la ventilation Sonar `ncloc_language_distribution`
   * de l'audit retenu. Liste vide si la ventilation par langage est indisponible.
   */
  readonly langagesPrincipaux: readonly LangagePrincipal[];
  /**
   * Mode(s) d'authentification détecté(s) à partir des dépendances de l'audit retenu (RG-067), `undefined` si
   * aucun constat `gitlab.dependances` n'est disponible.
   */
  readonly modeAuthentification: DetectionAuthentification | undefined;
  /**
   * Dépendances constatées de l'audit retenu (fusionnées entre sources), confrontées au filtre de dépendance
   * (US-068, RG-068) ; liste vide sans audit retenu ou sans constat `gitlab.dependances`.
   */
  readonly dependances: readonly DependanceConstatee[];
  /**
   * État du dépôt (US-069, RG-069) : projet en stase, dépôt inactif à la date de l'audit retenu, ou aucun état ;
   * porte l'icône à gauche du nom et le masquage associé.
   */
  readonly etatDepot: EtatDepot;
  /** Texte de l'infobulle native de la tuile, précalculé. */
  readonly infobulle: string;
}

/** Mesure affichée d'une catégorie sur une tuile (une barre). */
interface MesureCategorie {
  readonly categorieId: string;
  readonly sigle: string;
  readonly couleur: string;
  readonly valeur: number | null;
  readonly valeurMax: number;
}

/** Tuile affichée : projet + une mesure par catégorie, après application des filtres. */
interface TuileObsolescence {
  readonly projetId: string;
  readonly nomProjet: string;
  readonly infobulle: string;
  /** Qualification « en stase » du projet (US-064, RG-064) : fond gris clair de la tuile, purement visuel. */
  readonly enStase: boolean;
  /** Langages principaux du projet (RG-057), recopiés de la ligne source pour l'affichage en icônes sur la tuile. */
  readonly langagesPrincipaux: readonly LangagePrincipal[];
  /** Mode(s) d'authentification détecté(s) (RG-067), recopié(s) de la ligne source. */
  readonly modeAuthentification: DetectionAuthentification | undefined;
  /** État du dépôt (US-069, RG-069), recopié de la ligne source. */
  readonly etatDepot: EtatDepot;
  /** Infobulle de l'icône « tête de mort » (RG-069), `undefined` si le dépôt n'est pas inactif. */
  readonly infobulleEtatDepot: string | undefined;
  /**
   * Couples correspondant au filtre de dépendance (US-068, RG-068), affichés `artifactId:version`, limités à
   * {@link NOMBRE_MAX_DEPENDANCES_TUILE} ; liste vide si le filtre est inactif.
   */
  readonly dependancesCorrespondantes: readonly DependanceTuile[];
  /** Nombre de couples correspondants non listés sur la tuile (mention « + N autre(s) »), `0` sinon. */
  readonly nombreDependancesMasquees: number;
  readonly mesures: readonly MesureCategorie[];
}

/**
 * Dépendance correspondant au filtre, telle qu'affichée sur une tuile (US-068, RG-068) : libellé court
 * `artifactId:version`, la référence complète (`groupId` compris) restant réservée à l'infobulle.
 */
interface DependanceTuile {
  /** Référence complète, conservée pour l'unicité du suivi `@for` (deux `groupId` peuvent partager un `artifactId`). */
  readonly reference: string;
  /** Libellé court de la référence (`FiltreDependanceUtils.extraireArtefact`). */
  readonly artefact: string;
  /** Version constatée brute. */
  readonly version: string;
}

/** Couple de bornes d'un filtre par catégorie. */
interface BornesFiltre {
  readonly min: number;
  readonly max: number;
}

/** Ligne de détail d'une dépendance dans la modale du dernier audit d'un projet. */
interface LigneDetailDependance {
  readonly reference: string;
  readonly manifeste: string;
  readonly version: string;
  readonly categorie: string;
  readonly retard: string;
  readonly estJava: boolean;
  /** Vrai si la référence correspond au filtre de dépendance actif (mise en évidence, US-068, RG-068). */
  readonly correspondMotif: boolean;
}

/** Contenu de la modale de détail. */
interface DetailProjet {
  /** Identifiant du projet, pour le lien « Ouvrir la fiche projet » du pied de la modale (plan_16, groupe 1.1). */
  readonly projetId: string;
  readonly nomProjet: string;
  readonly dateAudit: string;
  readonly lignes: readonly LigneDetailDependance[];
}

/**
 * Écran Obsolescence : filtres (groupe, date, valeur min/max par catégorie), bandeau de légende (médiane par
 * catégorie, décompte), grille de tuiles projet, modale de détail du dernier audit, export PNG.
 */
@Component({
  selector: 'app-obsolescence',
  imports: [
    SqmBarreMesureComponent,
    SqmIconeLangageComponent,
    SqmIconeAuthentificationComponent,
    SqmIconeEtatDepotComponent,
    SqmSelecteurVueComponent,
    SqmFiltreGroupeProjetComponent,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './obsolescence.component.html',
  styleUrl: './obsolescence.component.scss',
  host: { '(document:keydown.escape)': 'fermerDetail()' },
})
export class SqmObsolescenceComponent {
  private readonly donneesApplication: DonneesApplicationService =
    inject(DonneesApplicationService);
  private readonly notification: NotificationService = inject(NotificationService);
  private readonly injector: Injector = inject(Injector);
  private readonly router: Router = inject(Router);
  private readonly routeActive: ActivatedRoute = inject(ActivatedRoute);
  private readonly historique: HistoriqueNavigationService = inject(HistoriqueNavigationService);

  /**
   * Filtre groupe/projet mutualisé, partagé avec les autres écrans de restitution (RG-053). Exposé au gabarit pour
   * alimenter `SqmFiltreGroupeProjetComponent` et lire l'état courant.
   */
  public readonly contexte: ContexteConsultationService = inject(ContexteConsultationService);

  /**
   * Indique que la vue par défaut de cet écran (US-028, RG-027) a déjà été appliquée une fois, pour ne l'appliquer
   * qu'une seule fois par instance de ce composant.
   */
  private vueParDefautDejaAppliquee = false;

  public constructor() {
    // Priorité RG-053 n°1 (plan_16 [B.4], groupe 1.1) : un lien contextuel pré-filtrant (« Fiche projet → voir
    // l'obsolescence du groupe ») porte le paramètre de requête `groupeId` ; à l'entrée sur l'écran, il écrase le
    // filtre partagé et la vue par défaut en repositionnant `ContexteConsultationService` (sélection utilisateur,
    // `filtreModifieParUtilisateur` passe à `true`, ce qui neutralise l'amorçage par vue par défaut ci-dessous).
    // Lecture du seul `snapshot` : le constructeur n'est exécuté qu'une fois par entrée sur l'écran, l'ouverture/
    // fermeture de la modale ne réévaluant jamais ce paramètre (le filtre reste alors celui déjà mémorisé).
    const groupeIdPreFiltre = this.routeActive.snapshot.queryParamMap.get('groupeId');
    if (groupeIdPreFiltre !== null && groupeIdPreFiltre.length > 0) {
      this.contexte.definirParUtilisateur({ groupeId: groupeIdPreFiltre, projetIds: null });
    }

    effect(() => {
      if (this.vueParDefautDejaAppliquee) {
        return;
      }
      // Priorité RG-053 : dès que l'utilisateur a touché le filtre partagé pendant la session, son choix le suit
      // d'un écran à l'autre et prime sur la vue par défaut de cet écran.
      if (this.contexte.filtreModifieParUtilisateur()) {
        this.vueParDefautDejaAppliquee = true;
        return;
      }
      const vueParDefaut = VuesEnregistreesUtils.trouverVueParDefaut(
        this.resultatFiltrageVues().applicables,
      );
      if (vueParDefaut === undefined) {
        return;
      }
      this.vueParDefautDejaAppliquee = true;
      this.appliquerVue(vueParDefaut, 'vueParDefaut');
    });

    // Gestion du focus de la modale de détail (RNF-019) : l'ouverture/fermeture étant désormais pilotée par l'URL
    // (paramètre de requête `projet`), c'est cette transition d'affichage qui déplace le focus dans le panneau à
    // l'ouverture et le rend à l'élément déclencheur à la fermeture, plutôt que les méthodes d'ouverture/fermeture
    // (asynchrones depuis qu'elles naviguent).
    effect(() => {
      const affichee = this.detailProjetSelectionne() !== null;
      if (affichee === this.modaleAffichee) {
        return;
      }
      this.modaleAffichee = affichee;
      if (affichee) {
        afterNextRender(() => this.panneauModale()?.nativeElement.focus(), {
          injector: this.injector,
        });
      } else {
        this.elementFocusAvantModale?.focus();
        this.elementFocusAvantModale = null;
      }
    });
  }

  private readonly conteneurExport: Signal<ElementRef<HTMLElement> | undefined> =
    viewChild<ElementRef<HTMLElement>>('conteneurExport');

  /** Panneau de la modale de détail, résolu une fois la modale rendue (gestion du focus). */
  private readonly panneauModale: Signal<ElementRef<HTMLElement> | undefined> =
    viewChild<ElementRef<HTMLElement>>('panneauModale');

  /** Élément qui avait le focus avant l'ouverture de la modale, pour le lui rendre à la fermeture. */
  private elementFocusAvantModale: HTMLElement | null = null;

  /**
   * Identifiant du groupe sélectionné dans le filtre partagé, `null` = tous les groupes. Dérivé de
   * {@link ContexteConsultationService} (RG-053) : la sélection est partagée avec les autres écrans de restitution.
   */
  public readonly filtreGroupeId: Signal<string | null> = computed(
    () => this.contexte.etat().groupeId,
  );

  /**
   * Identifiants des projets sélectionnés dans le filtre partagé, `null` = aucune restriction. Dérivé de
   * {@link ContexteConsultationService} (RG-053).
   */
  public readonly filtreProjetIds: Signal<readonly string[] | null> = computed(
    () => this.contexte.etat().projetIds,
  );

  /** Date de l'audit retenu (dernier audit régulier à cette date ou avant), initialisée à aujourd'hui. */
  public readonly filtreDate: WritableSignal<string> = signal(
    SqmObsolescenceComponent.aujourdhui(),
  );

  /**
   * Bornes de filtre resserrées par l'utilisateur, par identifiant de catégorie. Une catégorie absente de cette
   * table n'est pas filtrée (pleine amplitude).
   */
  private readonly bornesFiltre: WritableSignal<ReadonlyMap<string, BornesFiltre>> = signal(
    new Map<string, BornesFiltre>(),
  );

  /**
   * Motif brut saisi dans le filtre de dépendance (US-068, RG-068) : donnée locale transitoire de l'écran, jamais
   * persistée dans une vue enregistrée (RG-027), réinitialisée à vide à chaque (re)construction de ce composant.
   */
  public readonly filtreDependance: WritableSignal<string> = signal('');

  /** Motif de dépendance normalisé (`FiltreDependanceUtils.normaliserMotif`), `null` si le filtre est inactif. */
  public readonly motifDependance: Signal<string | null> = computed(() =>
    FiltreDependanceUtils.normaliserMotif(this.filtreDependance()),
  );

  /**
   * Identifiant du projet dont la modale de détail est ouverte, lié au paramètre de requête `projet` de la route
   * `/obsolescence` (`withComponentInputBinding()`, US-052, RG-052). Absent hors modale ouverte.
   */
  public readonly projet: InputSignal<string | undefined> = input<string>();

  /**
   * Projet dont la modale de détail est ouverte, `null` si aucune : dérivé du paramètre de requête `projet`
   * ({@link projet}). Un identifiant désignant un projet inconnu (supprimé depuis) est pris en compte ici mais
   * ignoré sans erreur par {@link detailProjetSelectionne} (modale close).
   */
  public readonly projetSelectionne: Signal<string | null> = computed(() => this.projet() ?? null);

  /** Vrai tant que la modale de détail est effectivement affichée, pour n'agir sur le focus qu'aux transitions. */
  private modaleAffichee = false;

  /**
   * Date du jour au format `AAAA-MM-JJ`, en UTC : {@link auditRetenu} compare cette valeur à `Audit.date` (`new
   * Date().toISOString()`, RG-046), lui-même un instant UTC — jamais la date civile locale du poste
   * (`ExportImageUtils.construireHorodatage`, réservée à l'horodatage local des noms de fichier d'export), qui
   * décalerait cette comparaison d'un jour selon le fuseau du poste dans la fenêtre où le jour civil local est en
   * retard sur le jour UTC (même défaut que R18-W-09, cf. `date-calendaire.utils.ts`), excluant alors à tort le
   * dernier audit du jour de {@link auditRetenu}.
   * @returns La date du jour en UTC.
   */
  private static aujourdhui(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /** Groupes proposés au composant de filtre mutualisé (forme structurelle minimale, RG-053), triés par nom. */
  public readonly groupesFiltrables: Signal<readonly GroupeFiltrable[]> = computed(() =>
    this.donneesApplication.groupes().map((groupe) => ({ id: groupe.id, nom: groupe.nom })),
  );

  /**
   * Ensemble des projets (tous groupes confondus) proposés au composant de filtre mutualisé (RG-053). La liste
   * réellement affichée est restreinte au groupe sélectionné par le composant lui-même.
   */
  public readonly projetsFiltrables: Signal<readonly ProjetFiltrable[]> = computed(() =>
    this.donneesApplication
      .groupes()
      .flatMap((groupe) =>
        groupe.projets.map((projet) => ({ id: projet.id, nom: projet.nom, groupeId: groupe.id })),
      ),
  );

  /**
   * Résultat du filtrage des vues enregistrées de cet écran par version de filtres courante (US-028, RG-027).
   */
  private readonly resultatFiltrageVues: Signal<ResultatFiltrageVues> = computed(() => {
    const connues: readonly VueEnregistreeConnue[] =
      this.donneesApplication.racine()?.vuesEnregistrees ?? [];
    return VuesEnregistreesUtils.filtrerPourEcran(
      connues,
      ECRAN_OBSOLESCENCE,
      VERSION_FILTRES_OBSOLESCENCE,
    );
  });

  /** Vues enregistrées applicables à cet écran (US-028, RG-027). */
  public readonly vuesApplicables: Signal<readonly VueSelectionnable[]> = computed(
    () => this.resultatFiltrageVues().applicables,
  );

  /** Nombre de vues enregistrées de cet écran ignorées pour cause de version de filtres obsolète (US-028). */
  public readonly nombreVuesIgnorees: Signal<number> = computed(
    () => this.resultatFiltrageVues().nombreIgnorees,
  );

  /** Catégories de dépendance du référentiel courant (fixent aussi l'ordre d'affichage des indicateurs). */
  public readonly categories: Signal<readonly CategorieDependance[]> = computed(() => {
    const lecture = ParametresJugementUtils.lireCategoriesDependances(
      this.donneesApplication.racine()?.referentiels,
    );
    return lecture.type === 'valeur' ? lecture.valeur : [];
  });

  /** Couleur de barre associée à chaque catégorie (par position dans le référentiel), précalculée. */
  public readonly couleurParCategorie: Signal<ReadonlyMap<string, string>> = computed(() => {
    const table = new Map<string, string>();
    this.categories().forEach((categorie, index) => {
      table.set(categorie.id, PALETTE_CATEGORIES[index % PALETTE_CATEGORIES.length]);
    });
    return table;
  });

  /** Règles de dépendances courantes (lues une seule fois par cycle, RG-022). */
  private readonly regles: Signal<readonly RegleDependance[]> = computed(() => {
    const lecture = ParametresJugementUtils.lireReglesDependances(
      this.donneesApplication.racine()?.referentiels,
    );
    return lecture.type === 'valeur' ? lecture.valeur : [];
  });

  /** Seuils de vitalité courants (RG-069 : `mourantJours`), lus défensivement une seule fois par cycle. */
  private readonly seuilsVitalite: Signal<LectureDefensive<SeuilsVitalite>> = computed(() =>
    ParametresJugementUtils.lireSeuilsVitalite(this.donneesApplication.racine()?.parametres.seuils),
  );

  /** Règles de détection du mode d'authentification courantes (RG-067), lues une seule fois par cycle. */
  private readonly reglesAuthentification: Signal<readonly RegleAuthentification[]> = computed(
    () => {
      const lecture = ParametresJugementUtils.lireReglesAuthentification(
        this.donneesApplication.racine()?.referentiels,
      );
      return lecture.type === 'valeur' ? lecture.valeur : [];
    },
  );

  /** Retard d'obsolescence de chaque projet (tous groupes), pour la date de filtre courante. */
  private readonly lignesTousProjets: Signal<readonly LigneObsolescence[]> = computed(() => {
    const racine = this.donneesApplication.racine();
    if (racine === null) {
      return [];
    }
    const regles = this.regles();
    const reglesAuthentification = this.reglesAuthentification();
    const categories = this.categories();
    const dateLimite = this.filtreDate();
    const seuilsVitalite = this.seuilsVitalite();

    const lignes: LigneObsolescence[] = [];
    for (const groupe of racine.groupes) {
      for (const projet of groupe.projets) {
        const audit = SqmObsolescenceComponent.auditRetenu(projet.audits, dateLimite);
        const themes =
          audit === undefined
            ? undefined
            : AgregationThemeFicheProjetUtils.regrouper(audit.resultats);
        const obsolescence: readonly ObsolescenceCategorie[] =
          themes === undefined
            ? []
            : ObsolescenceRetardUtils.calculerObsolescenceParCategorie(
                themes.dependances,
                regles,
                categories,
              );
        const modeAuthentification =
          themes?.dependancesDisponibles === true
            ? ModeAuthentificationUtils.detecter(themes.dependances, reglesAuthentification)
            : undefined;
        const valeurParCategorie = new Map(
          obsolescence.map((entree) => [entree.categorieId, entree.valeur]),
        );
        const langagesPrincipaux =
          audit === undefined
            ? []
            : LangagesPrincipauxUtils.selectionner(
                SqmObsolescenceComponent.extraireParLangage(audit),
              );
        // RG-069 : état du dépôt mesuré à la date de l'audit retenu (jamais à la date du jour).
        const etatDepot = EtatDepotUtils.calculer(
          projet.enStase,
          audit === undefined ? undefined : EtatDepotUtils.dateDernierCommit(audit.resultats),
          audit?.date,
          seuilsVitalite,
        );
        lignes.push({
          projetId: projet.id,
          nomProjet: projet.nom,
          groupeId: groupe.id,
          nomGroupe: groupe.nom,
          audit,
          valeurParCategorie,
          langagesPrincipaux,
          modeAuthentification,
          dependances: themes?.dependances ?? [],
          enStase: projet.enStase,
          etatDepot,
          infobulle: SqmObsolescenceComponent.construireInfobulle(
            projet.nom,
            groupe.nom,
            categories,
            valeurParCategorie,
            langagesPrincipaux,
            modeAuthentification,
            projet.enStase,
            etatDepot,
          ),
        });
      }
    }
    return lignes
      .slice()
      .sort((a, b) => TriAlphabetiqueUtils.comparerTextes(a.nomProjet, b.nomProjet));
  });

  /**
   * Dernier audit régulier d'un projet dont la date (jour) est antérieure ou égale à la date limite.
   * @param audits - Audits du projet.
   * @param dateLimite - Date limite au format `AAAA-MM-JJ`.
   * @returns L'audit retenu, ou `undefined`.
   */
  private static auditRetenu(audits: readonly Audit[], dateLimite: string): Audit | undefined {
    return audits
      .filter(
        (candidat) =>
          candidat.typeAudit !== 'historique' && candidat.date.slice(0, 10) <= dateLimite,
      )
      .at(-1);
  }

  /**
   * Extrait la ventilation Sonar par langage (`ncloc_language_distribution`) de l'audit retenu d'un projet
   * (RG-057), sans assertion de type : type-guard sur le discriminant `sonar.ncloc` de l'union `Resultat`.
   * @param audit - Audit retenu du projet.
   * @returns La répartition `{ clé Sonar → lignes de code }`, objet vide si l'audit ne porte pas ce constat.
   */
  private static extraireParLangage(audit: Audit): Readonly<Record<string, number>> {
    const resultat = audit.resultats.find(
      (candidat): candidat is Extract<Resultat, { type: 'sonar.ncloc' }> =>
        candidat.type === 'sonar.ncloc',
    );
    return resultat?.parLangage ?? {};
  }

  /**
   * Construit le texte de l'infobulle d'une tuile.
   * @param nomProjet - Nom du projet.
   * @param nomGroupe - Nom du groupe.
   * @param categories - Catégories du référentiel.
   * @param valeurParCategorie - Retard par identifiant de catégorie.
   * @param langagesPrincipaux - Langages principaux du projet (RG-057), ligne ajoutée si la liste est non vide.
   * @param modeAuthentification - Mode(s) d'authentification détecté(s) (RG-067), ligne ajoutée si défini.
   * @param enStase - Qualification « en stase » du projet (US-064, RG-064), ligne ajoutée si vrai.
   * @param etatDepot - État du dépôt (RG-069), ligne « Dernier commit… » ajoutée pour un dépôt inactif.
   * @returns Le texte de l'infobulle.
   */
  private static construireInfobulle(
    nomProjet: string,
    nomGroupe: string,
    categories: readonly CategorieDependance[],
    valeurParCategorie: ReadonlyMap<string, number>,
    langagesPrincipaux: readonly LangagePrincipal[],
    modeAuthentification: DetectionAuthentification | undefined,
    enStase: boolean,
    etatDepot: EtatDepot,
  ): string {
    const details = categories.map((categorie) => {
      const valeur = valeurParCategorie.get(categorie.id);
      const texte =
        valeur === undefined ? 'aucune dépendance' : `${valeur} version(s) majeure(s) de retard`;
      return `${categorie.libelle} : ${texte}`;
    });
    // Point ouvert du plan (incrément 5) : la clé Sonar brute est affichée ici, faute d'extraire la table de
    // correspondance libellé du composant d'icône ; décision arbitraire à valider par un humain.
    const ligneLangages =
      langagesPrincipaux.length === 0
        ? []
        : [`Langages : ${langagesPrincipaux.map((langage) => langage.cleSonar).join(', ')}`];
    const ligneAuthentification: readonly string[] =
      modeAuthentification === undefined
        ? []
        : modeAuthentification.type === 'detecte'
          ? [
              `Authentification : ${modeAuthentification.modes.map((detecte) => detecte.mode).join(', ')}`,
            ]
          : ['Authentification : aucune détectée'];
    const ligneEnStase = enStase ? ['Projet en stase'] : [];
    const ligneDernierCommit =
      etatDepot.type === 'inactif'
        ? [
            EtatDepotUtils.libelleDernierCommit(
              etatDepot.dernierCommitLe,
              etatDepot.joursDepuisDernierCommit,
            ),
          ]
        : [];
    return [
      `${nomProjet} (${nomGroupe})`,
      ...details,
      ...ligneLangages,
      ...ligneAuthentification,
      ...ligneEnStase,
      ...ligneDernierCommit,
    ].join('\n');
  }

  /**
   * Valeur maximale de chaque catégorie, tous filtres ignorés (borne haute des curseurs de filtre, cf. maquette).
   */
  public readonly maxParCategorie: Signal<ReadonlyMap<string, number>> = computed(() => {
    const max = new Map<string, number>();
    for (const ligne of this.lignesTousProjets()) {
      for (const [categorieId, valeur] of ligne.valeurParCategorie) {
        max.set(categorieId, Math.max(max.get(categorieId) ?? 0, valeur));
      }
    }
    return max;
  });

  /**
   * Couples `référence version` correspondant au filtre de dépendance, par identifiant de projet (US-068, RG-068),
   * tous projets confondus ; `null` si le filtre est inactif. Précalculé une fois par changement de motif ou de
   * données, jamais depuis le gabarit.
   */
  private readonly correspondancesParProjet: Signal<ReadonlyMap<
    string,
    readonly DependanceCorrespondante[]
  > | null> = computed(() => {
    const motif = this.motifDependance();
    if (motif === null) {
      return null;
    }
    return new Map(
      this.lignesTousProjets().map((ligne) => [
        ligne.projetId,
        FiltreDependanceUtils.selectionner(ligne.dependances, motif),
      ]),
    );
  });

  /**
   * Projets affichés après application des filtres (groupe/projet partagés, dépendance, min/max par catégorie, en
   * ET).
   */
  public readonly projetsAffiches: Signal<readonly LigneObsolescence[]> = computed(() => {
    const { groupeId, projetIds } = this.contexte.etat();
    const bornes = this.bornesFiltre();
    const maxParCategorie = this.maxParCategorie();
    const categories = this.categories();
    const correspondances = this.correspondancesParProjet();
    return this.lignesTousProjets().filter((ligne) => {
      if (groupeId !== null && ligne.groupeId !== groupeId) {
        return false;
      }
      if (projetIds !== null && !projetIds.includes(ligne.projetId)) {
        return false;
      }
      // RG-068 : filtre de dépendance actif -> au moins une dépendance correspondante dans l'audit retenu.
      if (correspondances !== null && (correspondances.get(ligne.projetId) ?? []).length === 0) {
        return false;
      }
      for (const categorie of categories) {
        const filtre = bornes.get(categorie.id);
        if (filtre === undefined) {
          continue;
        }
        const amplitudeMax = maxParCategorie.get(categorie.id) ?? 0;
        const pleineAmplitude = filtre.min <= 0 && filtre.max >= amplitudeMax;
        if (pleineAmplitude) {
          continue;
        }
        const valeur = ligne.valeurParCategorie.get(categorie.id);
        if (valeur === undefined || valeur < filtre.min || valeur > filtre.max) {
          return false;
        }
      }
      return true;
    });
  });

  /**
   * État actif/inactif du bouton « Top 10 » (US-065, RG-065) : donnée locale transitoire de l'écran, jamais
   * persistée dans une vue enregistrée (US-028/RG-027), réinitialisée à `false` à chaque (re)construction de ce
   * composant (décision 27).
   */
  public readonly topDixActif: WritableSignal<boolean> = signal(false);

  /**
   * Bascule l'état actif/inactif du bouton « Top 10 ».
   */
  public basculerTopDix(): void {
    this.topDixActif.update((actif) => !actif);
  }

  /**
   * État actif/inactif du bouton « Masquer les [tête de mort] et [sommeil] » (US-069, RG-069) : donnée locale
   * transitoire de l'écran, jamais persistée dans une vue enregistrée (RG-027), réinitialisée à `false` à chaque
   * (re)construction de ce composant, comme le Top 10.
   */
  public readonly masquageEtatDepotActif: WritableSignal<boolean> = signal(false);

  /**
   * Bascule l'état actif/inactif du bouton de masquage des projets en stase ou au dépôt inactif.
   */
  public basculerMasquageEtatDepot(): void {
    this.masquageEtatDepotActif.update((actif) => !actif);
  }

  /**
   * Projets affichés après le masquage RG-069, si actif : retire de {@link projetsAffiches} les projets portant
   * l'icône « sommeil » ou « tête de mort ». Appliqué après les autres filtres et AVANT le Top 10 (RG-065 modifiée
   * le 2026-12-07), pour que celui-ci se calcule sur les seuls projets restant visibles.
   */
  private readonly projetsAffichesApresMasquage: Signal<readonly LigneObsolescence[]> = computed(
    () => {
      const projetsAffiches = this.projetsAffiches();
      if (!this.masquageEtatDepotActif()) {
        return projetsAffiches;
      }
      return projetsAffiches.filter((ligne) => ligne.etatDepot.type === 'aucun');
    },
  );

  /**
   * Projets affichés après application du Top 10 (RG-065), si actif : restreint
   * {@link projetsAffichesApresMasquage} aux projets cumulant le plus grand retard d'obsolescence (score décroissant
   * puis nom croissant, coupe au score du dixième projet, ex æquo inclus, scores nuls exclus — décisions 22 à 25).
   * Le Top 10 s'applique donc toujours APRÈS les autres filtres (décision 26) et après le masquage RG-069
   * (plan_24) ; inactif, restitue {@link projetsAffichesApresMasquage} sans changement (aucune régression du tri
   * par nom).
   */
  public readonly projetsAffichesOuTop: Signal<readonly LigneObsolescence[]> = computed(() => {
    const projetsAffiches = this.projetsAffichesApresMasquage();
    if (!this.topDixActif()) {
      return projetsAffiches;
    }
    return ObsolescenceTopUtils.classerTop(
      projetsAffiches,
      this.categories(),
      TAILLE_TOP_OBSOLESCENCE,
    );
  });

  /** Tuiles à afficher : projet + une mesure par catégorie, tout précalculé pour le gabarit. */
  public readonly tuiles: Signal<readonly TuileObsolescence[]> = computed(() => {
    const categories = this.categories();
    const couleurs = this.couleurParCategorie();
    const maxParCategorie = this.maxParCategorie();
    const correspondances = this.correspondancesParProjet();
    return this.projetsAffichesOuTop().map((ligne) => {
      const dependancesCorrespondantes = correspondances?.get(ligne.projetId) ?? [];
      return {
        projetId: ligne.projetId,
        nomProjet: ligne.nomProjet,
        infobulle: SqmObsolescenceComponent.completerInfobulle(
          ligne.infobulle,
          dependancesCorrespondantes,
        ),
        langagesPrincipaux: ligne.langagesPrincipaux,
        modeAuthentification: ligne.modeAuthentification,
        enStase: ligne.enStase,
        etatDepot: ligne.etatDepot,
        infobulleEtatDepot:
          ligne.etatDepot.type === 'inactif'
            ? EtatDepotUtils.libelleDernierCommit(
                ligne.etatDepot.dernierCommitLe,
                ligne.etatDepot.joursDepuisDernierCommit,
              )
            : undefined,
        dependancesCorrespondantes: dependancesCorrespondantes
          .slice(0, NOMBRE_MAX_DEPENDANCES_TUILE)
          .map((dependance) => ({
            reference: dependance.reference,
            artefact: FiltreDependanceUtils.extraireArtefact(dependance.reference),
            version: dependance.version,
          })),
        nombreDependancesMasquees: Math.max(
          0,
          dependancesCorrespondantes.length - NOMBRE_MAX_DEPENDANCES_TUILE,
        ),
        mesures: categories.map((categorie) => ({
          categorieId: categorie.id,
          sigle: categorie.sigle,
          couleur: couleurs.get(categorie.id) ?? PALETTE_CATEGORIES[0],
          valeur: ligne.valeurParCategorie.get(categorie.id) ?? null,
          valeurMax: maxParCategorie.get(categorie.id) ?? 0,
        })),
      };
    });
  });

  /**
   * Complète l'infobulle d'une tuile de la liste complète des couples `référence version` correspondant au filtre
   * de dépendance (US-068, RG-068).
   * @param infobulle - Infobulle de base de la ligne.
   * @param dependancesCorrespondantes - Couples correspondants (liste vide si le filtre est inactif).
   * @returns L'infobulle complétée, ou `infobulle` inchangée si la liste est vide.
   */
  private static completerInfobulle(
    infobulle: string,
    dependancesCorrespondantes: readonly DependanceCorrespondante[],
  ): string {
    if (dependancesCorrespondantes.length === 0) {
      return infobulle;
    }
    return [
      infobulle,
      'Dépendances correspondantes :',
      ...dependancesCorrespondantes.map(
        (dependance) => `  ${dependance.reference} ${dependance.version}`,
      ),
    ].join('\n');
  }

  /**
   * Message de grille vide : dédié au Top 10 actif (RG-065), puis au filtre de dépendance actif lorsque AUCUN projet
   * (tous groupes, avant les autres filtres) ne porte de dépendance correspondante (RG-068) — si des projets en
   * portent mais sont écartés par un autre filtre (groupe/projet, date, bornes), le message générique est conservé
   * pour ne pas affirmer à tort l'absence de la dépendance (relecture plan_23) ; sinon générique.
   */
  public readonly messageGrilleVide: Signal<string> = computed(() => {
    if (this.topDixActif()) {
      return 'Aucun projet en retard ne correspond aux filtres.';
    }
    const correspondances = this.correspondancesParProjet();
    if (
      correspondances !== null &&
      Array.from(correspondances.values()).every((liste) => liste.length === 0)
    ) {
      return `Aucun projet ne comporte de dépendance correspondant à « ${this.filtreDependance().trim()} ».`;
    }
    return 'Aucun projet ne correspond aux filtres.';
  });

  /** Médiane de chaque catégorie sur les projets affichés (projets sans valeur exclus, Top 10 inclus s'il est actif). */
  public readonly medianeParCategorie: Signal<ReadonlyMap<string, number>> = computed(() => {
    const mediane = new Map<string, number>();
    const lignes = this.projetsAffichesOuTop();
    for (const categorie of this.categories()) {
      const valeurs = lignes
        .map((ligne) => ligne.valeurParCategorie.get(categorie.id))
        .filter((valeur): valeur is number => valeur !== undefined)
        .sort((a, b) => a - b);
      if (valeurs.length === 0) {
        continue;
      }
      const milieu = Math.floor(valeurs.length / 2);
      mediane.set(
        categorie.id,
        valeurs.length % 2 === 0 ? (valeurs[milieu - 1] + valeurs[milieu]) / 2 : valeurs[milieu],
      );
    }
    return mediane;
  });

  /** Nombre de projets affichés (décompte du bandeau, Top 10 inclus s'il est actif). */
  public readonly total: Signal<number> = computed(() => this.projetsAffichesOuTop().length);

  /** Détail des dépendances du dernier audit retenu du projet sélectionné (modale). */
  public readonly detailProjetSelectionne: Signal<DetailProjet | null> = computed(() => {
    const projetId = this.projetSelectionne();
    if (projetId === null) {
      return null;
    }
    const ligne = this.lignesTousProjets().find((candidat) => candidat.projetId === projetId);
    if (ligne === undefined) {
      return null;
    }
    if (ligne.audit === undefined) {
      return { projetId, nomProjet: ligne.nomProjet, dateAudit: 'jamais audité', lignes: [] };
    }
    const regles = this.regles();
    const motif = this.motifDependance();
    const libelleParCategorie = new Map(
      this.categories().map((categorie) => [categorie.id, categorie.libelle]),
    );
    const dependances = AgregationThemeFicheProjetUtils.regrouper(
      ligne.audit.resultats,
    ).dependances;
    const lignesDetail: LigneDetailDependance[] = dependances.map((dependance) => {
      const regle = StatutObsolescenceUtils.trouverRegle(dependance.reference, regles);
      const retard =
        regle === undefined
          ? undefined
          : ObsolescenceRetardUtils.calculerRetardDependance(dependance, regle);
      const categorieId = regle?.categorie;
      return {
        reference: dependance.reference,
        manifeste: dependance.manifeste,
        version: dependance.version,
        categorie: categorieId === undefined ? '—' : (libelleParCategorie.get(categorieId) ?? '—'),
        retard: retard === undefined ? '—' : String(retard),
        estJava: dependance.reference === 'java',
        correspondMotif:
          motif !== null && FiltreDependanceUtils.correspond(motif, dependance.reference),
      };
    });
    return {
      projetId,
      nomProjet: ligne.nomProjet,
      dateAudit: ligne.audit.date.slice(0, 10),
      lignes: lignesDetail
        .slice()
        .sort(
          (a, b) =>
            a.reference.localeCompare(b.reference) ||
            a.manifeste.localeCompare(b.manifeste) ||
            a.version.localeCompare(b.version),
        ),
    };
  });

  /**
   * Borne minimale actuelle du filtre d'une catégorie (0 par défaut).
   * @param categorieId - Identifiant de la catégorie.
   * @returns La borne minimale.
   */
  public minFiltre(categorieId: string): number {
    return this.bornesFiltre().get(categorieId)?.min ?? 0;
  }

  /**
   * Borne maximale actuelle du filtre d'une catégorie (max de la catégorie par défaut).
   * @param categorieId - Identifiant de la catégorie.
   * @returns La borne maximale.
   */
  public maxFiltre(categorieId: string): number {
    return (
      this.bornesFiltre().get(categorieId)?.max ?? this.maxParCategorie().get(categorieId) ?? 0
    );
  }

  /**
   * Applique une borne de filtre saisie pour une catégorie.
   * @param categorieId - Identifiant de la catégorie.
   * @param borne - Borne concernée.
   * @param valeur - Nouvelle valeur brute saisie.
   */
  public onChangerBorne(categorieId: string, borne: 'min' | 'max', valeur: string): void {
    const nombre = Number.parseInt(valeur, 10);
    const amplitudeMax = this.maxParCategorie().get(categorieId) ?? 0;
    const courant: BornesFiltre = {
      min: this.minFiltre(categorieId),
      max: this.maxFiltre(categorieId),
    };
    const nouveau: BornesFiltre =
      borne === 'min'
        ? { ...courant, min: Number.isNaN(nombre) ? 0 : Math.max(0, Math.min(nombre, courant.max)) }
        : {
            ...courant,
            max: Number.isNaN(nombre)
              ? amplitudeMax
              : Math.min(amplitudeMax, Math.max(nombre, courant.min)),
          };
    const table = new Map(this.bornesFiltre());
    table.set(categorieId, nouveau);
    this.bornesFiltre.set(table);
  }

  /**
   * Reporte dans le filtre partagé (RG-053) la sélection émise par `SqmFiltreGroupeProjetComponent`, la marquant
   * comme modifiée par l'utilisateur (elle prime désormais sur toute vue par défaut d'écran).
   * @param selection - Sélection de groupe et de projets résultante.
   */
  public onSelectionGroupeProjet(selection: SelectionGroupeProjet): void {
    this.contexte.definirParUtilisateur({
      groupeId: selection.groupeId,
      projetIds: selection.projetIds,
    });
  }

  /**
   * Applique la sélection groupe/projet portée par une vue enregistrée (RG-027 amendée). Ignore silencieusement une
   * vue dont les filtres ne correspondent pas structurellement à {@link FiltresObsolescence} (aucun accès non sûr à
   * une valeur JSON externe). Selon l'origine, reporte la sélection dans le filtre partagé soit comme un choix
   * explicite de l'utilisateur (`utilisateur`), soit comme un amorçage par la vue par défaut (`vueParDefaut`,
   * n'écrase jamais un choix déjà fait).
   * @param vue - Vue choisie, dont `filtres` reste typé `unknown` côté composant transverse.
   * @param origine - Origine de l'application (défaut : sélection explicite de l'utilisateur).
   */
  public appliquerVue(
    vue: VueSelectionnable,
    origine: OrigineApplicationVue = 'utilisateur',
  ): void {
    if (!SqmObsolescenceComponent.estFiltresObsolescence(vue.filtres)) {
      return;
    }
    const selection: EtatFiltreGroupeProjet = {
      groupeId: vue.filtres.groupeId,
      projetIds: vue.filtres.projetIds ?? null,
    };
    if (origine === 'vueParDefaut') {
      this.contexte.amorcerParVueParDefaut(selection);
    } else {
      this.contexte.definirParUtilisateur(selection);
    }
  }

  /**
   * Vérifie structurellement qu'une valeur JSON externe (`VueEnregistree.filtres`) correspond bien à
   * {@link FiltresObsolescence}, avant tout accès à ses champs.
   * @param valeur - Valeur à vérifier.
   * @returns `true` si `valeur` correspond à la forme attendue.
   */
  private static estFiltresObsolescence(valeur: unknown): valeur is FiltresObsolescence {
    if (typeof valeur !== 'object' || valeur === null || !('groupeId' in valeur)) {
      return false;
    }
    const groupeId: unknown = valeur.groupeId;
    if (groupeId !== null && typeof groupeId !== 'string') {
      return false;
    }
    const projetIds: unknown = 'projetIds' in valeur ? valeur.projetIds : null;
    return (
      projetIds === null ||
      (Array.isArray(projetIds) && projetIds.every((element) => typeof element === 'string'))
    );
  }

  /**
   * Crée ou met à jour une vue enregistrée avec la sélection groupe/projet courante (US-028, RG-027, RG-002).
   * @param demande - Nom, statut par défaut, identifiant de mise à jour éventuel et mot de passe déjà confirmés par
   * `SqmSelecteurVueComponent`.
   */
  public async enregistrerVue(demande: DemandeEnregistrementVue): Promise<void> {
    const etat = this.contexte.etat();
    const filtres: FiltresObsolescence = { groupeId: etat.groupeId, projetIds: etat.projetIds };
    const resultat = await this.donneesApplication.definirVue(
      demande.id,
      demande.nom,
      ECRAN_OBSOLESCENCE,
      VERSION_FILTRES_OBSOLESCENCE,
      demande.parDefaut,
      filtres,
      demande.motDePasse,
    );
    if (resultat.type === 'echec') {
      this.notification.erreur(
        "Une erreur inattendue est survenue lors de l'enregistrement de la vue.",
      );
      return;
    }
    this.notification.succes('La vue a été enregistrée.');
  }

  /**
   * Supprime une vue enregistrée (US-028, RG-002).
   * @param demande - Identifiant de la vue et mot de passe déjà confirmés par `SqmSelecteurVueComponent`.
   */
  public async supprimerVue(demande: DemandeSuppressionVue): Promise<void> {
    const resultat = await this.donneesApplication.supprimerVue(demande.id, demande.motDePasse);
    if (resultat.type === 'echec') {
      this.notification.erreur(
        'Une erreur inattendue est survenue lors de la suppression de la vue.',
      );
    }
  }

  /**
   * Met à jour la date de l'audit retenu.
   * @param valeur - Date saisie au format `AAAA-MM-JJ`.
   */
  public onChangerDate(valeur: string): void {
    if (valeur.length > 0) {
      this.filtreDate.set(valeur);
    }
  }

  /**
   * Met à jour le motif du filtre de dépendance (US-068, RG-068), à chaque frappe.
   * @param valeur - Motif brut saisi.
   */
  public onChangerFiltreDependance(valeur: string): void {
    this.filtreDependance.set(valeur);
  }

  /**
   * Ouvre la modale de détail du dernier audit d'un projet, en naviguant vers `/obsolescence?projet=<id>` : une
   * nouvelle étape d'historique de navigation (US-052, RG-052), l'écran restant monté sous la modale. Le focus est
   * déplacé dans le panneau par l'effet dédié du constructeur, à la transition d'affichage.
   *
   * `queryParamsHandling: 'merge'` (plan_16, groupe 1.1) : le paramètre de pré-filtrage `groupeId` d'un lien
   * contextuel (« Fiche projet → voir l'obsolescence du groupe ») survit à l'ouverture de la modale, de sorte
   * qu'un rafraîchissement (F5) sur `/obsolescence?groupeId=<id>&projet=<id>` restaure le même contexte.
   * @param projetId - Identifiant du projet.
   */
  public ouvrirDetail(projetId: string): void {
    this.elementFocusAvantModale =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    void this.router.navigate(['/obsolescence'], {
      queryParams: { projet: projetId },
      queryParamsHandling: 'merge',
    });
  }

  /**
   * Ferme la modale de détail (bouton ou touche Échap) : recule dans l'historique de navigation si possible, sinon
   * navigue vers `/obsolescence` sans paramètre (US-052, RG-052). Le focus est rendu à l'élément déclencheur par
   * l'effet dédié du constructeur.
   *
   * Reculer suppose que l'étape d'historique précédente est l'écran sans paramètre `projet` — toujours vrai dans le
   * périmètre actuel : la modale ne s'ouvre que via {@link ouvrirDetail} depuis l'écran lui-même, et le seul lien
   * contextuel pré-filtrant atterrissant sur cet écran (plan_16, groupe 1.1) porte `groupeId`, jamais `projet`.
   * La branche de repli retire le seul paramètre `projet` (`queryParamsHandling: 'merge'`), conservant un éventuel
   * `groupeId` de pré-filtrage dans l'URL.
   */
  public fermerDetail(): void {
    if (this.projetSelectionne() === null) {
      return;
    }
    if (this.historique.peutReculer()) {
      this.historique.reculer();
      return;
    }
    void this.router.navigate(['/obsolescence'], {
      queryParams: { projet: null },
      queryParamsHandling: 'merge',
    });
  }

  /**
   * Piège le focus à l'intérieur du panneau de la modale (Tab / Maj+Tab en boucle, RNF-019).
   * @param evenement - Évènement `keydown` lié à la touche `Tab` (`$event` du gabarit, typé `Event` par Angular).
   */
  public piegerFocus(evenement: Event): void {
    const panneau = this.panneauModale()?.nativeElement;
    if (!(evenement instanceof KeyboardEvent) || panneau === undefined) {
      return;
    }
    const focusables = Array.from(
      panneau.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusables.length === 0) {
      return;
    }
    const premier = focusables[0];
    const dernier = focusables[focusables.length - 1];
    const actif = document.activeElement;
    if (evenement.shiftKey && (actif === premier || actif === panneau)) {
      evenement.preventDefault();
      dernier.focus();
    } else if (!evenement.shiftKey && actif === dernier) {
      evenement.preventDefault();
      premier.focus();
    }
  }

  /**
   * Exporte la grille courante en image PNG et déclenche son téléchargement (US-047, RG-047).
   */
  public async exporterPng(): Promise<void> {
    const conteneur = this.conteneurExport()?.nativeElement;
    if (conteneur === undefined) {
      return;
    }
    const dataUrl = await toPng(conteneur);
    const nomFichier = `obsolescence-${ExportImageUtils.construireHorodatage(new Date())}.png`;
    const lien = document.createElement('a');
    lien.href = dataUrl;
    lien.download = nomFichier;
    lien.click();
    this.notification.succes(
      `L'image ${nomFichier} a été téléchargée dans le dossier de téléchargements de votre navigateur/système.`,
    );
  }
}
