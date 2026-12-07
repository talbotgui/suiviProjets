// Fichier généré avec l'assistance de l'IA (Claude Code), conformément à la mention d'origine requise par
// .claude/rules/01-usage-ia-et-conventions.md.
//
// Composant partagé « icône d'état du dépôt » (US-069, RG-069, plan_24) : restitue l'icône « sommeil » d'un projet
// qualifié « en stase » ou l'icône « tête de mort » d'un dépôt inactif, réutilisé par l'écran Obsolescence (tuile
// et bouton de masquage) et par la Synthèse des audits. Rend un `<img>` référençant un pictogramme SVG maison local
// sous `public/etat-depot/` (aucune ressource externe, aucun `[innerHTML]`, cf. .claude/rules/10-normes-securite.md),
// sur le patron de `SqmIconeAuthentificationComponent` : tout échec de chargement bascule sur une puce textuelle de
// repli, jamais une absence silencieuse. En variante décorative (bouton de masquage, dont le nom accessible est porté
// par le bouton lui-même), l'icône est masquée aux technologies d'assistance (`alt` vide, `aria-hidden`).
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import type { InputSignal, Signal, WritableSignal } from '@angular/core';

/** Taille d'affichage de l'icône : `md` par défaut, `sm` sur les tuiles et lignes denses. */
export type TailleIconeEtatDepot = 'md' | 'sm';

/** Variante restituée (RG-069) : projet en stase, ou dépôt inactif. */
export type VarianteIconeEtatDepot = 'sommeil' | 'inactif';

/** Entrée de la table de correspondance interne : fichier SVG (sans extension), libellé et repli textuel. */
interface EntreeCorrespondanceEtatDepot {
  /** Nom de base du fichier `public/etat-depot/<fichier>.svg`. */
  readonly fichier: string;
  /** Libellé accessible, porté par `alt`/`aria-label`. */
  readonly libelle: string;
  /** Texte court de la puce de repli. */
  readonly repli: string;
}

/**
 * Icône d'état du dépôt d'un projet (RG-069). Reçoit une variante, une infobulle optionnelle, une taille et un
 * indicateur de rendu décoratif.
 */
@Component({
  selector: 'app-icone-etat-depot',
  templateUrl: './icone-etat-depot.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './icone-etat-depot.component.scss',
})
export class SqmIconeEtatDepotComponent {
  /** Variante restituée. */
  public readonly variante: InputSignal<VarianteIconeEtatDepot> =
    input.required<VarianteIconeEtatDepot>();

  /** Infobulle ; à défaut, le libellé accessible de la variante. */
  public readonly infobulle: InputSignal<string | undefined> = input<string | undefined>(undefined);

  /** Taille d'affichage souhaitée ; `md` par défaut. */
  public readonly taille: InputSignal<TailleIconeEtatDepot> = input<TailleIconeEtatDepot>('md');

  /** `true` si l'icône est purement décorative (nom accessible porté par l'élément englobant). */
  public readonly decorative: InputSignal<boolean> = input<boolean>(false);

  /** Table de correspondance variante → pictogramme local et libellés (RG-069), exhaustive. */
  private static readonly CORRESPONDANCE: Readonly<
    Record<VarianteIconeEtatDepot, EntreeCorrespondanceEtatDepot>
  > = {
    sommeil: { fichier: 'sommeil', libelle: 'Projet en stase', repli: 'zz' },
    inactif: { fichier: 'inactif', libelle: 'Dépôt inactif', repli: '☠' },
  };

  /** Entrée de correspondance de la variante courante. */
  protected readonly entree: Signal<EntreeCorrespondanceEtatDepot> = computed(
    () => SqmIconeEtatDepotComponent.CORRESPONDANCE[this.variante()],
  );

  /** Texte alternatif de l'image : libellé de la variante, vide en rendu décoratif. */
  protected readonly texteAlternatif: Signal<string> = computed(() =>
    this.decorative() ? '' : this.entree().libelle,
  );

  /** Infobulle effective : celle fournie, sinon le libellé ; aucune en rendu décoratif. */
  protected readonly infobulleEffective: Signal<string | null> = computed(() =>
    this.decorative() ? null : (this.infobulle() ?? this.entree().libelle),
  );

  /**
   * `true` si le chargement du fichier SVG a échoué : bascule alors sur le repli textuel. Se réinitialise à chaque
   * changement de variante, via {@link linkedSignal}.
   */
  private readonly imageEnEchec: WritableSignal<boolean> = linkedSignal<
    VarianteIconeEtatDepot,
    boolean
  >({
    source: () => this.variante(),
    computation: () => false,
  });

  /** Chemin relatif du pictogramme, ou `null` si son chargement a échoué (repli textuel). */
  protected readonly source: Signal<string | null> = computed(() =>
    this.imageEnEchec() ? null : `etat-depot/${this.entree().fichier}.svg`,
  );

  /** Signale l'échec de chargement du pictogramme : bascule sur le repli textuel. */
  protected onErreurImage(): void {
    this.imageEnEchec.set(true);
  }
}
