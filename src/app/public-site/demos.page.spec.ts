import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DemosPage } from './demos.page';

describe('DemosPage', () => {
  let root: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'demos', component: DemosPage }])] });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/demos');
    harness.detectChanges();
    root = harness.routeNativeElement as HTMLElement;
  });

  it('should offer one demo per design with the platform return mode', () => {
    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('.demo-body a.btn-primary')).map(a => a.getAttribute('href'));
    expect(links).toEqual([
      '/la-terraza?ref=plataforma',
      '/demo-nocturna?ref=plataforma',
      '/demo-fresca?ref=plataforma',
      '/demo-editorial?ref=plataforma',
    ]);
  });

  it('should name each design and describe it', () => {
    const cards = Array.from(root.querySelectorAll('[data-demo]'));
    expect(cards.map(card => card.querySelector('h2')?.textContent)).toEqual(['Terraza', 'Nocturna', 'Fresca', 'Editorial']);
    cards.forEach(card => expect(card.querySelector('.demo-body p')?.textContent?.length).toBeGreaterThan(10));
  });

  it('should link back to the platform and to the plans', () => {
    expect(root.querySelector('.demos-back')?.getAttribute('href')).toBe('/');
    expect(root.querySelector('.demos-foot a')?.getAttribute('href')).toBe('/precios');
  });
});
