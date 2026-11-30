// Test de l'utilitaire FiltreDependanceUtils (cf. filtre-dependance.utils.ts, US-068, RG-068), généré avec
// l'assistance de l'IA (Claude Code), conformément à .claude/rules/01-usage-ia-et-conventions.md.
import { FiltreDependanceUtils } from './filtre-dependance.utils';

describe('FiltreDependanceUtils', () => {
  describe('normaliserMotif', () => {
    it('renvoie null pour un motif vide', () => {
      expect(FiltreDependanceUtils.normaliserMotif('')).toBeNull();
    });

    it('renvoie null pour un motif fait uniquement d’espaces', () => {
      expect(FiltreDependanceUtils.normaliserMotif('   ')).toBeNull();
    });

    it('retire les espaces de tête et de queue, passe en minuscules et replie les accents', () => {
      expect(FiltreDependanceUtils.normaliserMotif('  Spring-Écran ')).toBe('spring-ecran');
    });
  });

  describe('correspond', () => {
    it('sans joker, correspond par inclusion simple', () => {
      expect(FiltreDependanceUtils.correspond('spring', 'org.springframework:spring-core')).toBe(
        true,
      );
      expect(FiltreDependanceUtils.correspond('log4j', 'org.springframework:spring-core')).toBe(
        false,
      );
    });

    it('est insensible à la casse et aux accents de la référence', () => {
      expect(FiltreDependanceUtils.correspond('jackson', 'com.FasterXML.Jackson:core')).toBe(true);
      expect(FiltreDependanceUtils.correspond('librairie', 'org.exemple:Librairié')).toBe(true);
    });

    it('avec joker, applique un glob ancré (en fin de motif)', () => {
      expect(
        FiltreDependanceUtils.correspond(
          'org.springframework:*',
          'org.springframework:spring-core',
        ),
      ).toBe(true);
      expect(
        FiltreDependanceUtils.correspond(
          'org.springframework:*',
          'org.springframework.boot:spring-boot-starter',
        ),
      ).toBe(false);
    });

    it('avec joker, applique un glob ancré (en tête et au milieu du motif)', () => {
      expect(
        FiltreDependanceUtils.correspond('*:log4j-core', 'org.apache.logging.log4j:log4j-core'),
      ).toBe(true);
      expect(
        FiltreDependanceUtils.correspond('org.*:spring-core', 'org.springframework:spring-core'),
      ).toBe(true);
    });

    it('avec joker, ne se réduit pas à une inclusion (ancrage du glob)', () => {
      expect(FiltreDependanceUtils.correspond('spring*', 'org.springframework:spring-core')).toBe(
        false,
      );
    });

    it('traite littéralement les caractères spéciaux d’expression régulière', () => {
      expect(FiltreDependanceUtils.correspond('@angular/*', '@angular/core')).toBe(true);
      expect(FiltreDependanceUtils.correspond('a.b*', 'axb-c')).toBe(false);
      expect(FiltreDependanceUtils.correspond('(test)', 'lib(test)')).toBe(true);
    });
  });

  describe('selectionner', () => {
    it('renvoie une liste vide si aucune dépendance ne correspond', () => {
      expect(
        FiltreDependanceUtils.selectionner(
          [{ reference: 'org.springframework:spring-core', version: '5.3.0' }],
          'log4j',
        ),
      ).toEqual([]);
    });

    it('dédoublonne les couples identiques et trie par référence puis version', () => {
      const resultat = FiltreDependanceUtils.selectionner(
        [
          { reference: 'org.springframework:spring-web', version: '5.3.0' },
          { reference: 'org.springframework:spring-core', version: '6.0.0' },
          { reference: 'org.springframework:spring-core', version: '5.3.0' },
          { reference: 'org.springframework:spring-core', version: '5.3.0' },
          { reference: 'org.apache.logging.log4j:log4j-core', version: '2.17.0' },
        ],
        'spring',
      );
      expect(resultat).toEqual([
        { reference: 'org.springframework:spring-core', version: '5.3.0' },
        { reference: 'org.springframework:spring-core', version: '6.0.0' },
        { reference: 'org.springframework:spring-web', version: '5.3.0' },
      ]);
    });

    it('produit le même ordre quel que soit l’ordre des dépendances en entrée', () => {
      const a = { reference: 'a:lib', version: '1.0.0' };
      const b = { reference: 'b:lib', version: '1.0.0' };
      expect(FiltreDependanceUtils.selectionner([a, b], 'lib')).toEqual([a, b]);
      expect(FiltreDependanceUtils.selectionner([b, a], 'lib')).toEqual([a, b]);
    });

    it('conserve la version brute constatée (préfixe ^ ou ~)', () => {
      expect(
        FiltreDependanceUtils.selectionner([{ reference: 'rxjs', version: '^7.8.1' }], 'rxjs'),
      ).toEqual([{ reference: 'rxjs', version: '^7.8.1' }]);
    });
  });

  describe('extraireArtefact', () => {
    it('retient l’artifactId d’une référence Maven ou Gradle `groupId:artifactId`', () => {
      expect(FiltreDependanceUtils.extraireArtefact('org.springframework:spring-core')).toBe(
        'spring-core',
      );
    });

    it('conserve entière une référence sans `:` (npm, npm à portée, java)', () => {
      expect(FiltreDependanceUtils.extraireArtefact('rxjs')).toBe('rxjs');
      expect(FiltreDependanceUtils.extraireArtefact('@angular/core')).toBe('@angular/core');
      expect(FiltreDependanceUtils.extraireArtefact('java')).toBe('java');
    });

    it('retient le segment suivant le dernier `:` d’une référence à plusieurs `:`', () => {
      expect(FiltreDependanceUtils.extraireArtefact('a:b:c')).toBe('c');
    });
  });
});
