// Fichier généré avec l'assistance de l'IA (Claude Code), conformément à la mention d'origine requise par
// .claude/rules/01-usage-ia-et-conventions.md.
//
// État du dépôt d'un projet (US-069, RG-069, plan_24) : détermine l'icône d'état affichée à gauche du nom du projet
// sur l'écran Obsolescence et sur la Synthèse des audits — « sommeil » pour un projet qualifié « en stase »
// (RG-064, prioritaire), sinon « tête de mort » pour un dépôt dont le dernier commit est ancien d'au moins
// `parametres.seuils.vitalite.mourantJours` jours à la date de l'audit retenu, sinon aucune icône. Fonctions pures,
// sans effet de bord.
//
// Classé sous `services/sansetat/` : n'importe rien de `services/avecetat/` (frontière de couches du projet). Le
// type `Resultat` étant déclaré côté `services/avecetat/etat/types-donnees.ts`, {@link EtatDepotUtils.dateDernierCommit}
// accepte une forme structurelle minimale à laquelle chaque variante de `Resultat` reste assignable, sur le modèle
// de `dernier-audit-regulier.utils.ts`.
import { DateCalendaireUtils } from './date-calendaire.utils';
import type { LectureDefensive, SeuilsVitalite } from './parametres-jugement.utils';

/**
 * Forme minimale d'un résultat d'audit consommée par ce module : discriminant `type` et, pour `gitlab.vitalite`,
 * la date du dernier commit (mirroir structurel de `Resultat`, non importable ici, cf. commentaire d'en-tête).
 */
interface ResultatMinimal {
  /** Discriminant du résultat (ex. `gitlab.vitalite`). */
  readonly type: string;
  /** Date du dernier commit, portée par `gitlab.vitalite` (et par `croise.fraicheur_sonar`, ignoré ici). */
  readonly dernierCommitLe?: string;
}

/**
 * État du dépôt d'un projet (RG-069), discriminé par `type`.
 */
export type EtatDepot =
  | { readonly type: 'enStase' }
  | {
      readonly type: 'inactif';
      /** Date du dernier commit retenue (la plus récente entre les sources GitLab de l'audit). */
      readonly dernierCommitLe: string;
      /** Ancienneté du dernier commit à la date de l'audit retenu, en jours civils, jamais négative. */
      readonly joursDepuisDernierCommit: number;
    }
  | { readonly type: 'aucun' };

/**
 * Calcul de l'état du dépôt d'un projet (US-069, RG-069).
 */
export class EtatDepotUtils {
  /**
   * Date du dernier commit d'un audit : la plus récente des dates `dernierCommitLe` des constats `gitlab.vitalite`
   * (un par source GitLab), comparées sur leur jour civil (RG-069, plan_24 décision 16 : un projet n'est inactif
   * que si toutes ses sources le sont).
   * @param resultats - Résultats de l'audit retenu.
   * @returns La date la plus récente, telle que constatée, `undefined` sans constat `gitlab.vitalite` exploitable.
   */
  public static dateDernierCommit(resultats: readonly ResultatMinimal[]): string | undefined {
    let plusRecente: string | undefined;
    let jourPlusRecent: string | undefined;
    for (const resultat of resultats) {
      if (resultat.type !== 'gitlab.vitalite' || resultat.dernierCommitLe === undefined) {
        continue;
      }
      const jour = DateCalendaireUtils.jourCivil(resultat.dernierCommitLe);
      if (jour === null) {
        continue;
      }
      if (jourPlusRecent === undefined || jour > jourPlusRecent) {
        jourPlusRecent = jour;
        plusRecente = resultat.dernierCommitLe;
      }
    }
    return plusRecente;
  }

  /**
   * Calcule l'état du dépôt selon l'ordre de priorité de RG-069 : stase, puis inactivité, puis aucun état.
   * Cas limite documenté : une ancienneté exactement égale à `mourantJours` rend le dépôt inactif (comparaison
   * `>=`, même sens que l'étiquette « Mourant » de la Synthèse des audits, plan_24 décision 15).
   * @param enStase - Qualification « en stase » du projet (RG-064).
   * @param dernierCommitLe - Date du dernier commit ({@link dateDernierCommit}), `undefined` si indisponible.
   * @param dateAudit - Date de l'audit retenu par l'écran, `undefined` si le projet n'a aucun audit retenu.
   * @param seuils - Seuils de vitalité courants, lus défensivement.
   * @returns L'état du dépôt.
   */
  public static calculer(
    enStase: boolean,
    dernierCommitLe: string | undefined,
    dateAudit: string | undefined,
    seuils: LectureDefensive<SeuilsVitalite>,
  ): EtatDepot {
    if (enStase) {
      return { type: 'enStase' };
    }
    if (dernierCommitLe === undefined || dateAudit === undefined || seuils.type === 'absent') {
      return { type: 'aucun' };
    }
    const ecart = DateCalendaireUtils.ecartJours(dernierCommitLe, dateAudit);
    if (ecart === null) {
      return { type: 'aucun' };
    }
    // RG-069 : ancienneté négative (dernier commit postérieur à l'audit) ramenée à 0 (plan_24 décision 19).
    const jours = Math.max(0, ecart);
    return jours >= seuils.valeur.mourantJours
      ? { type: 'inactif', dernierCommitLe, joursDepuisDernierCommit: jours }
      : { type: 'aucun' };
  }

  /**
   * Libellé d'infobulle d'un dépôt inactif (RG-069) : « Dernier commit : JJ/MM/AAAA (il y a N j) ».
   * @param dernierCommitLe - Date du dernier commit, calendaire ou horodatage.
   * @param joursDepuisDernierCommit - Ancienneté en jours.
   * @returns Le libellé, la date restant affichée telle quelle si elle n'est pas exploitable.
   */
  public static libelleDernierCommit(
    dernierCommitLe: string,
    joursDepuisDernierCommit: number,
  ): string {
    const jour = DateCalendaireUtils.jourCivil(dernierCommitLe);
    const date = jour === null ? dernierCommitLe : DateCalendaireUtils.formaterFr(jour);
    return `Dernier commit : ${date} (il y a ${String(joursDepuisDernierCommit)} j)`;
  }
}
