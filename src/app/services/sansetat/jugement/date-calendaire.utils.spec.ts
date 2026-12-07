// Test de la mise en forme d'une date calendaire (cf. date-calendaire.utils.ts, plan_20 Partie B), généré avec
// l'assistance de l'IA (Claude Code), conformément à .claude/rules/01-usage-ia-et-conventions.md.
import { DateCalendaireUtils } from './date-calendaire.utils';

describe('DateCalendaireUtils', () => {
  describe('formaterFr', () => {
    it('met en forme une date calendaire ISO en JJ/MM/AAAA', () => {
      expect(DateCalendaireUtils.formaterFr('2026-09-01')).toBe('01/09/2026');
      expect(DateCalendaireUtils.formaterFr('2026-12-31')).toBe('31/12/2026');
    });

    it("restitue la valeur telle quelle lorsqu'elle ne respecte pas le format AAAA-MM-JJ", () => {
      expect(DateCalendaireUtils.formaterFr('2026-9-1')).toBe('2026-9-1');
      expect(DateCalendaireUtils.formaterFr('')).toBe('');
      expect(DateCalendaireUtils.formaterFr('2026-09-01T10:00:00Z')).toBe('2026-09-01T10:00:00Z');
    });

    it("reste invariant au fuseau horaire du poste, faute de toute construction d'objet Date", () => {
      const original = process.env['TZ'];
      try {
        for (const fuseau of ['Etc/UTC', 'Europe/Paris', 'America/New_York']) {
          process.env['TZ'] = fuseau;
          expect(DateCalendaireUtils.formaterFr('2026-09-01')).toBe('01/09/2026');
        }
      } finally {
        if (original === undefined) {
          delete process.env['TZ'];
        } else {
          process.env['TZ'] = original;
        }
      }
    });
  });

  describe('joursEcoules', () => {
    it('calcule le nombre de jours calendaires écoulés depuis une date calendaire', () => {
      expect(DateCalendaireUtils.joursEcoules('2026-09-01', new Date(2026, 8, 15, 10, 0, 0))).toBe(
        14,
      );
    });

    it('ne renvoie jamais un nombre négatif pour une date calendaire postérieure à la référence', () => {
      expect(DateCalendaireUtils.joursEcoules('2026-09-20', new Date(2026, 8, 15, 10, 0, 0))).toBe(
        0,
      );
    });

    it('reste invariant au fuseau horaire du poste (comparaison par triplets année/mois/jour, jamais par soustraction d’instants)', () => {
      const original = process.env['TZ'];
      try {
        const resultats = ['Etc/UTC', 'Europe/Paris', 'America/New_York'].map((fuseau) => {
          process.env['TZ'] = fuseau;
          return DateCalendaireUtils.joursEcoules('2026-09-01', new Date(2026, 8, 15, 23, 59, 0));
        });
        expect(new Set(resultats).size).toBe(1);
        expect(resultats[0]).toBe(14);
      } finally {
        if (original === undefined) {
          delete process.env['TZ'];
        } else {
          process.env['TZ'] = original;
        }
      }
    });

    it('restitue 0 pour une entrée qui ne respecte pas le format AAAA-MM-JJ', () => {
      expect(DateCalendaireUtils.joursEcoules('2026-9-1', new Date())).toBe(0);
    });
  });

  describe('estDateCalendaire', () => {
    it('reconnaît une date calendaire ISO valide', () => {
      expect(DateCalendaireUtils.estDateCalendaire('2026-09-01')).toBe(true);
    });

    it('rejette une valeur ne respectant pas le format AAAA-MM-JJ', () => {
      expect(DateCalendaireUtils.estDateCalendaire('2026-9-1')).toBe(false);
      expect(DateCalendaireUtils.estDateCalendaire('2026-09-01T10:00:00Z')).toBe(false);
      expect(DateCalendaireUtils.estDateCalendaire('')).toBe(false);
    });
  });

  describe('jourCivil (RG-069)', () => {
    it('extrait le jour civil UTC d’une date calendaire ou d’un horodatage', () => {
      expect(DateCalendaireUtils.jourCivil('2026-09-01')).toBe('2026-09-01');
      expect(DateCalendaireUtils.jourCivil('2026-09-01T23:30:00Z')).toBe('2026-09-01');
    });

    it('ramène un horodatage à décalage à son jour UTC, y compris à travers minuit', () => {
      expect(DateCalendaireUtils.jourCivil('2026-09-02T01:30:00.000+02:00')).toBe('2026-09-01');
      expect(DateCalendaireUtils.jourCivil('2026-09-01T22:30:00-03:00')).toBe('2026-09-02');
      expect(DateCalendaireUtils.jourCivil('2026-09-01T10:00+02:00')).toBe('2026-09-01');
    });

    it('restitue null pour une valeur illisible ou un horodatage sans fuseau', () => {
      expect(DateCalendaireUtils.jourCivil('01/09/2026')).toBeNull();
      expect(DateCalendaireUtils.jourCivil('')).toBeNull();
      expect(DateCalendaireUtils.jourCivil('2026-09-01T10:00:00')).toBeNull();
      expect(DateCalendaireUtils.jourCivil('2026-13-45T10:00:00Z')).toBeNull();
    });
  });

  describe('ecartJours (RG-069)', () => {
    it('calcule un écart signé en jours civils, y compris à travers un changement d’heure', () => {
      expect(DateCalendaireUtils.ecartJours('2026-03-28', '2026-03-30')).toBe(2);
      expect(DateCalendaireUtils.ecartJours('2026-10-30T23:00:00Z', '2026-10-26')).toBe(-4);
      expect(DateCalendaireUtils.ecartJours('2026-12-01', '2026-12-01T12:00:00Z')).toBe(0);
    });

    it('restitue null si l’une des valeurs est illisible', () => {
      expect(DateCalendaireUtils.ecartJours('x', '2026-12-01')).toBeNull();
      expect(DateCalendaireUtils.ecartJours('2026-12-01', 'y')).toBeNull();
    });
  });
});
