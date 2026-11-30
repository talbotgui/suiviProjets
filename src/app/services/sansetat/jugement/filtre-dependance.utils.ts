// Fichier généré avec l'assistance de l'IA (Claude Code), conformément à la mention d'origine requise par
// .claude/rules/01-usage-ia-et-conventions.md.
//
// Filtre par motif de référence de dépendance de l'écran Obsolescence (US-068, RG-068,
// docs/03_plan/plan_23_filtreDependanceObsolescence.md) : fonctions pures de normalisation du motif saisi, de
// confrontation d'une référence de dépendance à ce motif et de sélection des couples `référence version`
// correspondants d'un audit.
//
// Syntaxe du motif (arbitrage utilisateur du 2026-11-30) : comparaison insensible à la casse et aux accents ; sans
// `*`, inclusion simple (comme la recherche transversale, `IndexRechercheUtils.rechercher`) ; avec `*`, glob ancré
// (`ParametresJugementUtils.correspondMotifGlob`, même syntaxe que les motifs de `referentiels.reglesDependances`).
//
// Repli des accents : même principe que `IndexRechercheUtils.replierAccents` (`services/avecetat/recherche/`),
// logique dupliquée ici plutôt qu'importée, ce module relevant du Moteur de jugement (`services/sansetat/jugement/`)
// qui ne dépend jamais de `services/avecetat/` — même choix que `ExportImageUtils` (`export-image.utils.ts`).
import { ParametresJugementUtils } from './parametres-jugement.utils';
import type { DependanceConstatee } from './statut-obsolescence.utils';

/** Couple `référence version` d'une dépendance correspondant au motif de filtre (RG-068). */
export interface DependanceCorrespondante {
  /** Référence de la dépendance, telle que constatée. */
  readonly reference: string;
  /** Version constatée brute (préfixe `^`/`~` éventuel conservé, décision 7 de plan_23). */
  readonly version: string;
}

/**
 * Utilitaires purs du filtre par motif de dépendance de l'écran Obsolescence (US-068, RG-068).
 */
export class FiltreDependanceUtils {
  /** Marques diacritiques combinantes (bloc Unicode U+0300–U+036F) isolées par la décomposition NFD. */
  private static readonly MARQUES_DIACRITIQUES = /[\u0300-\u036f]/g;

  /** Caractère joker du motif : sa présence fait basculer de l'inclusion simple au glob ancré (RG-068). */
  private static readonly JOKER = '*';

  /**
   * Normalise une chaîne pour comparaison : minuscules puis accents repliés (décomposition NFD et suppression des
   * marques diacritiques combinantes).
   * @param valeur - Chaîne à normaliser.
   * @returns La chaîne normalisée.
   */
  private static normaliser(valeur: string): string {
    return valeur
      .toLowerCase()
      .normalize('NFD')
      .replace(FiltreDependanceUtils.MARQUES_DIACRITIQUES, '');
  }

  /**
   * Normalise le motif saisi par l'utilisateur (RG-068) : espaces de tête et de queue retirés, casse et accents
   * repliés.
   * @param motif - Motif brut saisi.
   * @returns Le motif normalisé, ou `null` si le motif est vide (filtre inactif).
   */
  public static normaliserMotif(motif: string): string | null {
    const normalise = FiltreDependanceUtils.normaliser(motif.trim());
    return normalise.length === 0 ? null : normalise;
  }

  /**
   * Indique si une référence de dépendance correspond à un motif déjà normalisé (RG-068) : inclusion simple si le
   * motif ne contient pas `*`, glob ancré sinon ; comparaison insensible à la casse et aux accents.
   * @param motifNormalise - Motif issu de {@link normaliserMotif}.
   * @param reference - Référence de la dépendance constatée.
   * @returns `true` si la référence correspond au motif.
   */
  public static correspond(motifNormalise: string, reference: string): boolean {
    const referenceNormalisee = FiltreDependanceUtils.normaliser(reference);
    return motifNormalise.includes(FiltreDependanceUtils.JOKER)
      ? ParametresJugementUtils.correspondMotifGlob(motifNormalise, referenceNormalisee)
      : referenceNormalisee.includes(motifNormalise);
  }

  /**
   * Extrait le libellé court d'une référence de dépendance pour l'affichage sur la tuile de l'écran Obsolescence
   * (US-068, RG-068) : segment situé après le dernier `:` (l'`artifactId` d'une référence Maven ou Gradle
   * `groupId:artifactId`), ou la référence entière si elle n'en contient aucun (paquet npm, y compris à portée
   * `@scope/nom`, référence `java`). L'infobulle conserve la référence complète.
   * @param reference - Référence de la dépendance constatée.
   * @returns Le libellé court de la référence.
   */
  public static extraireArtefact(reference: string): string {
    return reference.slice(reference.lastIndexOf(':') + 1);
  }

  /**
   * Sélectionne les couples `référence version` d'une liste de dépendances correspondant à un motif déjà normalisé
   * (RG-068) : couples identiques dédoublonnés (même coordonnée déclarée dans plusieurs manifestes à la même
   * version), tri par référence puis par version (comparaison relationnelle brute sur les points de code, pour un
   * rendu déterministe : une référence en majuscules précède donc une référence en minuscules — décision arbitraire
   * à valider par un humain, les références Maven et npm étant en pratique en minuscules).
   * @param dependances - Dépendances constatées de l'audit retenu.
   * @param motifNormalise - Motif issu de {@link normaliserMotif}.
   * @returns Les couples correspondants, dédoublonnés et triés ; liste vide si aucune correspondance.
   */
  public static selectionner(
    dependances: readonly DependanceConstatee[],
    motifNormalise: string,
  ): readonly DependanceCorrespondante[] {
    const parCle = new Map<string, DependanceCorrespondante>();
    for (const dependance of dependances) {
      if (FiltreDependanceUtils.correspond(motifNormalise, dependance.reference)) {
        parCle.set(`${dependance.reference}\u0000${dependance.version}`, {
          reference: dependance.reference,
          version: dependance.version,
        });
      }
    }
    // Clés uniques après dédoublonnage (jamais d'égalité) ; le séparateur U+0000, inférieur à tout caractère
    // imprimable, fait suivre l'ordre de la référence puis celui de la version.
    return Array.from(parCle.entries())
      .sort(([cleA], [cleB]) => (cleA < cleB ? -1 : 1))
      .map(([, dependance]) => dependance);
  }
}
