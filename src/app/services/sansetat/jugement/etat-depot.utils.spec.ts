// Test du calcul de l'état du dépôt (cf. etat-depot.utils.ts, US-069, RG-069, plan_24), généré avec l'assistance
// de l'IA (Claude Code), conformément à .claude/rules/01-usage-ia-et-conventions.md.
import { EtatDepotUtils } from './etat-depot.utils';
import type { LectureDefensive, SeuilsVitalite } from './parametres-jugement.utils';

const SEUILS: LectureDefensive<SeuilsVitalite> = {
  type: 'valeur',
  valeur: { mourantJours: 180, mortJours: 365 },
};

describe('EtatDepotUtils (RG-069)', () => {
  describe('dateDernierCommit', () => {
    it('retient la date la plus récente entre plusieurs sources GitLab', () => {
      expect(
        EtatDepotUtils.dateDernierCommit([
          { type: 'gitlab.vitalite', dernierCommitLe: '2026-01-10' },
          { type: 'gitlab.vitalite', dernierCommitLe: '2026-06-05T08:00:00Z' },
          { type: 'gitlab.vitalite', dernierCommitLe: '2026-03-01' },
        ]),
      ).toBe('2026-06-05T08:00:00Z');
    });

    it('ignore les autres constats, dont croise.fraicheur_sonar, et les dates illisibles', () => {
      expect(
        EtatDepotUtils.dateDernierCommit([
          { type: 'croise.fraicheur_sonar', dernierCommitLe: '2026-12-01' },
          { type: 'gitlab.branches' },
          { type: 'gitlab.vitalite', dernierCommitLe: 'illisible' },
          { type: 'gitlab.vitalite', dernierCommitLe: '2026-02-11' },
        ]),
      ).toBe('2026-02-11');
    });

    it('restitue undefined sans constat gitlab.vitalite exploitable', () => {
      expect(EtatDepotUtils.dateDernierCommit([])).toBeUndefined();
      expect(EtatDepotUtils.dateDernierCommit([{ type: 'gitlab.vitalite' }])).toBeUndefined();
    });
  });

  describe('calculer', () => {
    it('donne la priorité à la stase, quels que soient les constats', () => {
      expect(EtatDepotUtils.calculer(true, '2020-01-01', '2026-12-01T10:00:00Z', SEUILS)).toEqual({
        type: 'enStase',
      });
      expect(EtatDepotUtils.calculer(true, undefined, undefined, { type: 'absent' })).toEqual({
        type: 'enStase',
      });
    });

    it('rend le dépôt inactif dès que l’ancienneté atteint exactement le seuil (>=)', () => {
      // 2026-06-04 -> 2026-12-01 : 180 jours.
      expect(EtatDepotUtils.calculer(false, '2026-06-04', '2026-12-01T23:30:00Z', SEUILS)).toEqual({
        type: 'inactif',
        dernierCommitLe: '2026-06-04',
        joursDepuisDernierCommit: 180,
      });
    });

    it('ne signale rien juste en deçà du seuil', () => {
      expect(EtatDepotUtils.calculer(false, '2026-06-05', '2026-12-01T00:10:00Z', SEUILS)).toEqual({
        type: 'aucun',
      });
    });

    it('compare des jours civils UTC, pour un dernier commit horodaté', () => {
      expect(
        EtatDepotUtils.calculer(false, '2026-06-04T23:59:59Z', '2026-12-01T00:00:01Z', SEUILS),
      ).toEqual({
        type: 'inactif',
        dernierCommitLe: '2026-06-04T23:59:59Z',
        joursDepuisDernierCommit: 180,
      });
    });

    it('ramène un dernier commit horodaté avec décalage à son jour UTC (committed_date GitLab)', () => {
      // 2026-06-05T01:00+02:00 = 2026-06-04T23:00Z : 180 jours avant le 2026-12-01, donc inactif.
      expect(
        EtatDepotUtils.calculer(
          false,
          '2026-06-05T01:00:00.000+02:00',
          '2026-12-01T10:00:00Z',
          SEUILS,
        ),
      ).toEqual({
        type: 'inactif',
        dernierCommitLe: '2026-06-05T01:00:00.000+02:00',
        joursDepuisDernierCommit: 180,
      });
      expect(EtatDepotUtils.libelleDernierCommit('2026-06-05T01:00:00.000+02:00', 180)).toBe(
        'Dernier commit : 04/06/2026 (il y a 180 j)',
      );
    });

    it('ramène une ancienneté négative à 0', () => {
      const seuilNul: LectureDefensive<SeuilsVitalite> = {
        type: 'valeur',
        valeur: { mourantJours: 0, mortJours: 0 },
      };
      expect(EtatDepotUtils.calculer(false, '2026-12-05', '2026-12-01', seuilNul)).toEqual({
        type: 'inactif',
        dernierCommitLe: '2026-12-05',
        joursDepuisDernierCommit: 0,
      });
    });

    it('ne signale rien sans date de dernier commit, sans audit, avec seuil absent ou date illisible', () => {
      expect(EtatDepotUtils.calculer(false, undefined, '2026-12-01', SEUILS)).toEqual({
        type: 'aucun',
      });
      expect(EtatDepotUtils.calculer(false, '2020-01-01', undefined, SEUILS)).toEqual({
        type: 'aucun',
      });
      expect(
        EtatDepotUtils.calculer(false, '2020-01-01', '2026-12-01', { type: 'absent' }),
      ).toEqual({ type: 'aucun' });
      expect(EtatDepotUtils.calculer(false, 'illisible', '2026-12-01', SEUILS)).toEqual({
        type: 'aucun',
      });
    });
  });

  describe('libelleDernierCommit', () => {
    it('met en forme la date (calendaire ou horodatage) et l’ancienneté', () => {
      expect(EtatDepotUtils.libelleDernierCommit('2026-02-11', 293)).toBe(
        'Dernier commit : 11/02/2026 (il y a 293 j)',
      );
      expect(EtatDepotUtils.libelleDernierCommit('2026-02-11T22:00:00Z', 1)).toBe(
        'Dernier commit : 11/02/2026 (il y a 1 j)',
      );
    });

    it('restitue la date telle quelle si elle est illisible', () => {
      expect(EtatDepotUtils.libelleDernierCommit('inconnue', 3)).toBe(
        'Dernier commit : inconnue (il y a 3 j)',
      );
    });
  });
});
