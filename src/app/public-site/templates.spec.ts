import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SiteCoupon, SiteData } from '../core/site.models';
import { emptySite, makeSite } from '../testing/site.fixture';
import { PublicSiteEditorial } from './editorial/public-site-editorial';
import { PublicSiteFresca } from './fresca/public-site-fresca';
import { PublicSiteNocturna } from './nocturna/public-site-nocturna';
import { SiteRenderer } from './site-renderer';
import { SiteTemplateBase } from './shared/site-template';
import { TEMPLATES, TemplateId } from './shared/template-registry';

const coupons: SiteCoupon[] = [
  { id: 'k1', code: 'HOLA10', type: 'DESCUENTO', title: '10% de descuento', benefit: 'En tu primera visita', validity: null, endsOn: null, schedule: 'Mar a Vie', featured: true, remaining: 5 },
];

const CASES: { id: Exclude<TemplateId, 'terraza'>; component: Type<SiteTemplateBase> }[] = [
  { id: 'nocturna', component: PublicSiteNocturna },
  { id: 'fresca', component: PublicSiteFresca },
  { id: 'editorial', component: PublicSiteEditorial },
];

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

describe.each(CASES)('template $id', ({ id, component }) => {
  async function render(site: SiteData, preview = false, table: number | null = null): Promise<{ fixture: ComponentFixture<SiteTemplateBase>; root: HTMLElement }> {
    const fixture = TestBed.createComponent(component);
    fixture.componentRef.setInput('site', site);
    fixture.componentRef.setInput('preview', preview);
    fixture.componentRef.setInput('table', table);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [component] }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  it('shows the business name, descriptor and hero title with its emphasis', async () => {
    const { root } = await render(makeSite());
    expect(text(root.querySelector('nav a'))).toContain('Café Demo');
    expect(text(root.querySelector('nav a'))).toContain('Bar & Cocina');
    const h1 = root.querySelector('h1')!;
    expect(text(h1)).toContain('Donde la noche');
    expect(h1.querySelector('em')?.textContent?.trim()).toBe('sabe mejor');
  });

  it('shows every optional section when the business filled it in', async () => {
    const { root } = await render(makeSite({ coupons }));
    for (const section of ['inicio', 'nosotros', 'menu', 'cupones', 'galeria', 'reservas', 'contacto']) {
      expect(root.querySelector(`#${section}`), section).not.toBeNull();
    }
    expect(root.querySelectorAll('.story-gallery img').length).toBe(3);
    expect(root.querySelectorAll('.atmosphere-gallery img').length).toBe(2);
    expect(text(root.querySelector('[data-coupon]'))).toContain('HOLA10');
    expect(text(root.querySelector('footer'))).toContain('Lun a Vie · 18 a 02');
    expect(root.querySelector('footer a[href="mailto:hola@cafedemo.test"]')).not.toBeNull();
    expect(root.querySelector('#waFooter')?.getAttribute('href')).toContain('https://wa.me/59899111222');
  });

  it('drops the sections the business left empty without breaking the page', async () => {
    const { root } = await render(emptySite());
    for (const section of ['nosotros', 'cupones', 'galeria']) {
      expect(root.querySelector(`#${section}`), section).toBeNull();
    }
    expect(root.querySelector('#menu')).not.toBeNull();
    expect(text(root.querySelector('#menu'))).toContain('La carta se está preparando');
    expect(text(root.querySelector('h1'))).toContain('Café Demo');
    expect(root.querySelector('#reservas')).not.toBeNull();
  });

  it('lists only categories with items, switches between them and formats prices', async () => {
    const { fixture, root } = await render(makeSite());
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('#menu button[aria-pressed]'));
    expect(tabs.map(tab => text(tab))).toEqual(['Cocteles', 'Postres']);
    expect(Array.from(root.querySelectorAll('[data-menu-item] h3')).map(h => text(h))).toEqual(['Negroni', 'Spritz']);
    expect(text(root.querySelector('#menu'))).toContain('$ 180');
    expect(text(root.querySelector('#menu'))).toContain('$ 150,5');

    tabs[1].click();
    fixture.detectChanges();
    expect(Array.from(root.querySelectorAll('[data-menu-item] h3')).map(h => text(h))).toEqual(['Flan']);
    expect(root.querySelector('#menu button[aria-pressed="true"]')?.textContent?.trim()).toBe('Postres');
  });

  it('renders items with and without photo, description and tag', async () => {
    const { root } = await render(makeSite());
    const items = Array.from(root.querySelectorAll('[data-menu-item]'));
    expect(items[0].querySelector('img')?.getAttribute('src')).toBe('/media/i1');
    expect(text(items[0])).toContain('Gin y vermut');
    expect(text(items[0])).toContain('Clásico');
    expect(text(items[1])).toContain('Spritz');
    expect(text(items[1])).not.toContain('null');
  });

  it('offers to book only the bookable spaces and opens the form with the zone preselected', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { fixture, root } = await render(makeSite());
    const spaces = Array.from(root.querySelectorAll('[data-space]'));
    expect(spaces.map(space => text(space.querySelector('h3')))).toEqual(['Terraza', 'Barra', 'Happy hour']);
    expect(spaces.map(space => space.querySelector('.space-reserve') !== null)).toEqual([true, true, false]);

    (root.querySelectorAll('.space-reserve')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(root.querySelector<HTMLSelectElement>('#f-zona')!.value).toBe('Barra');

    for (const [fieldId, value] of [['f-nombre', 'Ana'], ['f-fecha', '2999-03-05']]) {
      const field = root.querySelector<HTMLInputElement>(`#${fieldId}`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
    root.querySelector<HTMLFormElement>('#reservaForm')!.dispatchEvent(new Event('submit'));
    const message = decodeURIComponent(String((open.mock.calls[0] as [string])[0]).split('text=')[1]);
    expect(message).toContain('reserva en Café Demo Bar & Cocina');
    expect(message).toContain('Zona: Barra');
    expect(message).toContain('Quedo pendiente de su confirmación');
  });

  it('includes the table number in the reservation when the page is opened from a table QR', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { fixture, root } = await render(makeSite(), false, 7);
    expect(text(root.querySelector('[data-table-pill]'))).toContain('Mesa 7');
    root.querySelector<HTMLButtonElement>('#reservaOpen')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    for (const [fieldId, value] of [['f-nombre', 'Ana'], ['f-fecha', '2999-03-05']]) {
      const field = root.querySelector<HTMLInputElement>(`#${fieldId}`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
    root.querySelector<HTMLFormElement>('#reservaForm')!.dispatchEvent(new Event('submit'));
    expect(decodeURIComponent(String((open.mock.calls[0] as [string])[0]))).toContain('Mesa: 7');
  });

  it('hides every reservation entry point when reservations are disabled', async () => {
    const { root } = await render(makeSite({ reservationsEnabled: false }));
    expect(root.querySelector('#reservaOpen')).toBeNull();
    expect(root.querySelector('#waFloat')).toBeNull();
    expect(root.querySelector('.space-reserve')).toBeNull();
    expect(root.querySelector('a[href="#reservas"]')).toBeNull();
    expect(text(root.querySelector('[data-reservations-off]'))).toContain('Las reservas no están disponibles por ahora');
  });

  it('opens the photo viewer from the gallery', async () => {
    const { fixture, root } = await render(makeSite());
    root.querySelector<HTMLButtonElement>('.atmosphere-gallery button')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(root.querySelector('app-site-lightbox')).not.toBeNull();
  });

  it('shows the final stat numbers in the preview without waiting for scroll', async () => {
    const { root } = await render(makeSite(), true);
    expect(root.classList.contains('is-preview')).toBe(true);
    expect(text(root)).toContain('14+');
    expect(text(root)).toContain('120+');
  });

  it('keeps the template palette when the business never customized its colors', async () => {
    const palette = TEMPLATES[id].palette;
    const site = makeSite({ theme: { primaryColor: '#e4572e', accentColor: '#17bebb', backgroundColor: '#FFF6EC', headingColor: '#3D1D2E' } });
    const { root } = await render(site);
    expect(root.style.getPropertyValue('--site-bg')).toBe(palette.backgroundColor);
    expect(root.style.getPropertyValue('--site-heading')).toBe(palette.headingColor);
    expect(root.style.getPropertyValue('--coral')).toBe(palette.primaryColor);
  });

  it('applies colors the business did customize', async () => {
    const { root } = await render(makeSite({ theme: { primaryColor: '#112233', accentColor: '#445566', backgroundColor: '#101010' } }));
    expect(root.style.getPropertyValue('--coral')).toBe('#112233');
    expect(root.style.getPropertyValue('--teal')).toBe('#445566');
    expect(root.style.getPropertyValue('--site-bg')).toBe('#101010');
  });

  it('uses the template font unless the business picked another one', async () => {
    const { root: byDefault } = await render(makeSite({ theme: { primaryColor: '#112233', accentColor: '#445566', fontFamily: 'fraunces' } }));
    expect(byDefault.style.getPropertyValue('--site-font')).toBe('');
    const { root: custom } = await render(makeSite({ theme: { primaryColor: '#112233', accentColor: '#445566', fontFamily: 'courier' } }));
    expect(custom.style.getPropertyValue('--site-font')).toContain('Courier');
  });
});

describe('SiteRenderer', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SiteRenderer] }).compileComponents();
  });

  async function renderWith(template: string | null | undefined): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(SiteRenderer);
    fixture.componentRef.setInput('site', makeSite({ template }));
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it.each([
    ['nocturna', 'app-public-site-nocturna'],
    ['fresca', 'app-public-site-fresca'],
    ['editorial', 'app-public-site-editorial'],
    ['terraza', 'app-public-site'],
    [null, 'app-public-site'],
    ['desconocida', 'app-public-site'],
  ])('renders %s with %s', async (template, selector) => {
    const root = await renderWith(template);
    expect(root.querySelector(selector)).not.toBeNull();
  });
});
