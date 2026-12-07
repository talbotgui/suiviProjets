// Test du composant Icône d'état du dépôt (cf. icone-etat-depot.component.ts, US-069, RG-069), généré avec
// l'assistance de l'IA (Claude Code), conformément à .claude/rules/01-usage-ia-et-conventions.md.
import { TestBed } from '@angular/core/testing';
import { SqmIconeEtatDepotComponent } from './icone-etat-depot.component';
import { DomTestUtils } from '../../testing/dom-test.utils';

describe('SqmIconeEtatDepotComponent (RG-069)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SqmIconeEtatDepotComponent],
    }).compileComponents();
  });

  it.each([
    ['sommeil', 'etat-depot/sommeil.svg', 'Projet en stase'],
    ['inactif', 'etat-depot/inactif.svg', 'Dépôt inactif'],
  ])('rend le pictogramme local de la variante « %s »', (variante, sourceAttendue, libelle) => {
    const fixture = TestBed.createComponent(SqmIconeEtatDepotComponent);
    fixture.componentRef.setInput('variante', variante);
    fixture.detectChanges();

    const image = DomTestUtils.obtenirElementNatif(fixture).querySelector('img.icone-etat-depot');
    expect(image?.getAttribute('src')).toBe(sourceAttendue);
    expect(image?.getAttribute('alt')).toBe(libelle);
    expect(image?.getAttribute('title')).toBe(libelle);
    expect(image?.hasAttribute('aria-hidden')).toBe(false);
  });

  it('affiche l’infobulle fournie', () => {
    const fixture = TestBed.createComponent(SqmIconeEtatDepotComponent);
    fixture.componentRef.setInput('variante', 'inactif');
    fixture.componentRef.setInput('infobulle', 'Dernier commit : 11/02/2026 (il y a 293 j)');
    fixture.detectChanges();

    const image = DomTestUtils.obtenirElementNatif(fixture).querySelector('img');
    expect(image?.getAttribute('title')).toBe('Dernier commit : 11/02/2026 (il y a 293 j)');
    expect(image?.getAttribute('alt')).toBe('Dépôt inactif');
  });

  it('masque l’icône aux technologies d’assistance en rendu décoratif', () => {
    const fixture = TestBed.createComponent(SqmIconeEtatDepotComponent);
    fixture.componentRef.setInput('variante', 'sommeil');
    fixture.componentRef.setInput('decorative', true);
    fixture.detectChanges();

    const image = DomTestUtils.obtenirElementNatif(fixture).querySelector('img');
    expect(image?.getAttribute('alt')).toBe('');
    expect(image?.getAttribute('aria-hidden')).toBe('true');
    expect(image?.hasAttribute('title')).toBe(false);
  });

  it('bascule sur la puce de repli quand le pictogramme ne se charge pas, puis réarme au changement de variante', () => {
    const fixture = TestBed.createComponent(SqmIconeEtatDepotComponent);
    fixture.componentRef.setInput('variante', 'inactif');
    fixture.componentRef.setInput('taille', 'sm');
    fixture.detectChanges();

    const racine = DomTestUtils.obtenirElementNatif(fixture);
    racine.querySelector('img.icone-etat-depot')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(racine.querySelector('img')).toBeNull();
    const puce = racine.querySelector('span.icone-etat-depot--repli');
    expect(puce?.textContent?.trim()).toBe('☠');
    expect(puce?.getAttribute('aria-label')).toBe('Dépôt inactif');
    expect(puce?.classList.contains('icone-etat-depot--sm')).toBe(true);

    fixture.componentRef.setInput('decorative', true);
    fixture.detectChanges();
    expect(puce?.hasAttribute('aria-label')).toBe(false);
    expect(puce?.getAttribute('aria-hidden')).toBe('true');

    fixture.componentRef.setInput('variante', 'sommeil');
    fixture.detectChanges();
    expect(racine.querySelector('img')?.getAttribute('src')).toBe('etat-depot/sommeil.svg');
  });
});
