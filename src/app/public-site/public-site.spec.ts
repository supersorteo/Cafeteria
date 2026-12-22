import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SiteData } from '../core/site.models';
import { emptySite, makeSite } from '../testing/site.fixture';
import { PublicSite } from './public-site';

async function render(site: SiteData): Promise<ComponentFixture<PublicSite>> {
  const fixture = TestBed.createComponent(PublicSite);
  fixture.componentRef.setInput('site', site);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}

async function openReservation(fixture: ComponentFixture<PublicSite>): Promise<void> {
  (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#reservaOpen')!.click();
  fixture.detectChanges();
  await fixture.whenStable();
}

const html = (fixture: ComponentFixture<PublicSite>) => fixture.nativeElement as HTMLElement;
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/ /g, ' ');

describe('PublicSite', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PublicSite] }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  it('should render the tenant name, descriptor and hero with an emphasized second line', async () => {
    const root = html(await render(makeSite()));
    expect(text(root.querySelector('nav a')).replace(/\s+/g, ' ').trim()).toBe('Café Demo Bar & Cocina');
    const h1 = root.querySelector('h1')!;
    expect(text(h1)).toContain('Donde la noche');
    expect(h1.querySelector('br')).not.toBeNull();
    expect(text(h1.querySelector('span.italic'))).toBe('sabe mejor');
    expect(text(root.querySelector('header p'))).toContain('Desde 2012');
  });

  it('should show the default logo in the header and the business logo once it uploads one', async () => {
    const withoutLogo = html(await render(makeSite()));
    expect(withoutLogo.querySelector('nav app-brand-mark img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);

    const withLogo = html(await render(makeSite({ logoUrl: '/media/logo-1' })));
    expect(withLogo.querySelector('nav app-brand-mark img')?.getAttribute('src')).toBe('/media/logo-1');
    expect(text(withLogo.querySelector('nav a')).replace(/\s+/g, ' ').trim()).toBe('Café Demo Bar & Cocina');
  });

  it('should apply the tenant theme colors as CSS variables', async () => {
    const fixture = await render(makeSite());
    const host = html(fixture);
    expect(host.style.getPropertyValue('--coral')).toBe('#112233');
    expect(host.style.getPropertyValue('--teal')).toBe('#445566');
  });

  it('should pick a readable text color for the footer and the marquee from their background', async () => {
    const dark = html(await render({ ...makeSite(), theme: { ...makeSite().theme, footerColor: '#2A1420', marqueeColor: '#3D1D2E' } }));
    expect(dark.style.getPropertyValue('--site-footer-fg')).toBe('255 255 255');
    expect(dark.style.getPropertyValue('--site-marquee-fg')).toBe('255 255 255');

    const light = html(await render({ ...makeSite(), theme: { ...makeSite().theme, footerColor: '#FFF6EC', marqueeColor: '#FFE9A8' } }));
    expect(light.style.getPropertyValue('--site-footer-fg')).toBe('42 20 32');
    expect(light.style.getPropertyValue('--site-marquee-fg')).toBe('42 20 32');
  });

  it('should list only categories that have items and switch between them', async () => {
    const fixture = await render(makeSite());
    const root = html(fixture);
    const tabs = Array.from(root.querySelectorAll('button.tab-btn'));
    expect(tabs.map(tab => text(tab))).toEqual(['Cocteles', 'Postres']);
    expect(text(root.querySelector('.menu-card h3'))).toBe('Negroni');

    (tabs[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(text(root.querySelector('.menu-card h3'))).toBe('Flan');
    expect(tabs[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('should render items without a photo and without description gracefully', async () => {
    const fixture = await render(makeSite());
    const root = html(fixture);
    const cards = root.querySelectorAll('.menu-card');
    expect(cards[1].querySelector('p.text-sm')).toBeNull();

    (root.querySelectorAll('button.tab-btn')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    const flan = root.querySelector('.menu-card')!;
    expect(flan.querySelector('img')).toBeNull();
    expect(text(flan.querySelector('.menu-tag-inline'))).toBe('Dulce');
  });

  it('should format prices with the tenant currency and locale', async () => {
    const root = html(await render(makeSite()));
    const prices = Array.from(root.querySelectorAll('.menu-card .text-coral')).map(el => text(el));
    expect(prices[0]).toMatch(/^\$\s?180$/);
    expect(prices[1]).toMatch(/150[,.]5/);
  });

  it('should show every optional section when the tenant has content', async () => {
    const root = html(await render(makeSite()));
    expect(root.querySelector('#nosotros')).not.toBeNull();
    expect(root.querySelector('#galeria')).not.toBeNull();
    expect(root.querySelector('.marquee-track')).not.toBeNull();
    expect(text(root.querySelector('.marquee-track'))).toContain('Música en vivo · Happy hour');
    expect(root.querySelectorAll('.story-gallery img').length).toBe(3);
    expect(root.querySelectorAll('.atmosphere-gallery .atmosphere-image').length).toBe(2);
    expect(root.querySelector('.hero-visual')).not.toBeNull();
    expect(text(root.querySelector('.hero-image-caption'))).toContain('Una noche para disfrutar');
    expect(text(root.querySelector('footer'))).toContain('Lun a Vie · 18 a 02');
  });

  it('should show every space with its photo, name and description, and offer to book only the bookable ones', async () => {
    const root = html(await render(makeSite()));
    const spaces = Array.from(root.querySelectorAll('[data-space]'));
    expect(spaces.map(space => text(space.querySelector('h3')))).toEqual(['Terraza', 'Barra', 'Happy hour']);
    expect(spaces[0].querySelector('img.atmosphere-image')?.getAttribute('src')).toBe('/media/s1');
    expect(text(spaces[0].querySelector('p'))).toBe('Aire libre');
    expect(spaces[1].querySelector('img')).toBeNull();
    expect(spaces.map(space => space.querySelector('.space-reserve') !== null)).toEqual([true, true, false]);
  });

  it('should open the reservation with the chosen space preselected and send it in the message', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const fixture = await render(makeSite());
    const root = html(fixture);
    (root.querySelectorAll('.space-reserve')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const zona = root.querySelector<HTMLSelectElement>('#f-zona')!;
    expect(zona.value).toBe('Barra');
    const setValue = (id: string, value: string) => {
      const field = root.querySelector<HTMLInputElement>('#' + id)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    setValue('f-nombre', 'Ana');
    setValue('f-fecha', '2999-03-05');
    fixture.detectChanges();
    root.querySelector<HTMLFormElement>('#reservaForm')!.dispatchEvent(new Event('submit'));
    expect(decodeURIComponent(String(open.mock.calls[0][0]))).toContain('Zona: Barra');
  });

  it('should hide every reservation entry point and say so when reservations are disabled', async () => {
    const fixture = await render(makeSite({ reservationsEnabled: false }));
    const root = html(fixture);

    expect(root.querySelector('#reservaOpen')).toBeNull();
    expect(root.querySelector('#waFloat')).toBeNull();
    expect(root.querySelector('.space-reserve')).toBeNull();
    expect(root.querySelector('a[href="#reservas"]')).toBeNull();
    expect(text(root.querySelector('[data-reservations-off]'))).toContain('Las reservas no están disponibles por ahora');
    expect(text(root.querySelector('#menu'))).toContain('Negroni');
    expect(text(root.querySelector('#galeria'))).toContain('Terraza');
  });

  it('should keep every reservation entry point when reservations are enabled', async () => {
    const root = html(await render(makeSite()));

    expect(root.querySelector('#reservaOpen')).not.toBeNull();
    expect(root.querySelector('#waFloat')).not.toBeNull();
    expect(root.querySelectorAll('.space-reserve').length).toBeGreaterThan(0);
    expect(root.querySelector('[data-reservations-off]')).toBeNull();
  });

  it('should count up the stats', async () => {
    const root = html(await render(makeSite()));
    const values = Array.from(root.querySelectorAll('#nosotros .font-display.text-3xl')).map(el => text(el));
    expect(values).toEqual(['14+', '120+']);
  });

  it('should hide every optional section for a brand-new tenant and never invent content', async () => {
    const fixture = await render(emptySite());
    await openReservation(fixture);
    const root = html(fixture);
    expect(root.querySelector('#nosotros')).toBeNull();
    expect(root.querySelector('#galeria')).toBeNull();
    expect(root.querySelector('.marquee-track')).toBeNull();
    expect(root.querySelector('.hero-visual')).toBeNull();
    expect(root.querySelector('a[href="#nosotros"]')).toBeNull();
    expect(root.querySelector('a[href="#galeria"]')).toBeNull();
    expect(text(root.querySelector('h1'))).toContain('Café Demo');
    expect(text(root.querySelector('#menu'))).toContain('La carta se está preparando');
    expect(root.querySelector('button.tab-btn')).toBeNull();
    expect(root.querySelector('#f-zona')).toBeNull();
    expect(Array.from(root.querySelectorAll('#f-personas option')).map(o => text(o))).toContain('+10 (evento)');
    expect(root.innerHTML).not.toContain('mailto:');
    expect(root.innerHTML).not.toContain('Horarios');
  });

  it('should pick up to three hero cards spread across categories', async () => {
    const category = (id: string, image: string) => ({
      id, name: id, items: [{ id: `${id}-1`, name: id, description: null, price: 1, tag: null, imageUrl: image }],
    });
    const site = makeSite({
      categories: [category('a', '/m/a'), category('b', '/m/b'), category('c', '/m/c'), category('d', '/m/d'), category('e', '/m/e')],
    });
    const cards = Array.from(html(await render(site)).querySelectorAll('.hero-photo-card img')).map(i => i.getAttribute('src'));
    expect(cards).toEqual(['/m/a', '/m/c', '/m/e']);
  });

  it('should associate every form label with its field', async () => {
    const fixture = await render(makeSite());
    await openReservation(fixture);
    const root = html(fixture);
    const labels = Array.from(root.querySelectorAll('#reservaForm label')) as HTMLLabelElement[];
    expect(labels.length).toBe(8);
    for (const label of labels) {
      expect(label.htmlFor, text(label)).not.toBe('');
      expect(root.querySelector(`#${label.htmlFor}`), label.htmlFor).not.toBeNull();
    }
  });

  it('should render a mailto link and avoid Cloudflare email protection', async () => {
    const root = html(await render(makeSite()));
    expect(root.querySelector('a[href="mailto:hola@cafedemo.test"]')).not.toBeNull();
    expect(root.innerHTML).not.toContain('cdn-cgi');
  });

  describe('reservation form', () => {
    async function fill(fixture: ComponentFixture<PublicSite>, values: Record<string, string>): Promise<HTMLFormElement> {
      await openReservation(fixture);
      const root = html(fixture);
      for (const [id, value] of Object.entries(values)) {
        const field = root.querySelector(`#${id}`) as HTMLInputElement;
        field.value = value;
        field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'));
      }
      fixture.detectChanges();
      await fixture.whenStable();
      return root.querySelector('#reservaForm') as HTMLFormElement;
    }

    it('should block a blank name and show an error without opening WhatsApp', async () => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      const fixture = await render(makeSite());
      const form = await fill(fixture, { 'f-nombre': '   ', 'f-fecha': '2999-01-01' });
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      expect(open).not.toHaveBeenCalled();
      expect(text(html(fixture).querySelector('[role="alert"]'))).toContain('Escribe tu nombre');
    });

    it('should block dates in the past according to the tenant time zone', async () => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      const fixture = await render(makeSite());
      const form = await fill(fixture, { 'f-nombre': 'Ana', 'f-fecha': '2000-01-01' });
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      expect(open).not.toHaveBeenCalled();
      expect(text(html(fixture).querySelector('[role="alert"]'))).toContain('fecha');
    });

    it('should open WhatsApp with a pending request, never a confirmed reservation', async () => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      const fixture = await render(makeSite());
      const form = await fill(fixture, { 'f-nombre': '  Ana  ', 'f-fecha': '2999-03-05', 'f-personas': '4', 'f-zona': 'Barra' });
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();

      expect(open).toHaveBeenCalledTimes(1);
      const [url, target] = open.mock.calls[0] as [string, string];
      expect(target).toBe('_blank');
      expect(url.startsWith('https://wa.me/59899111222?text=')).toBe(true);
      const message = decodeURIComponent(url.split('text=')[1]);
      expect(message).toContain('reserva en Café Demo Bar & Cocina');
      expect(message).toContain('Nombre: Ana');
      expect(message).toContain('Personas: 4');
      expect(message).toContain('Zona: Barra');
      expect(message).toContain('marzo');
      expect(message).toContain('Quedo pendiente de su confirmación');
      expect(message.toLowerCase()).not.toContain('confirmada');
    });

    it('should omit the zone line when the tenant defines no zones', async () => {
      const open = vi.spyOn(window, 'open').mockReturnValue(null);
      const fixture = await render(makeSite({ reservation: { areas: [], partySizes: [] } }));
      const form = await fill(fixture, { 'f-nombre': 'Ana', 'f-fecha': '2999-03-05' });
      form.dispatchEvent(new Event('submit'));
      const message = decodeURIComponent((open.mock.calls[0] as [string])[0].split('text=')[1]);
      expect(message).not.toContain('Zona:');
      expect(message).toContain('Personas: 2');
    });
  });

  describe('preview mode', () => {
    it('should mark the host and ignore scroll and hash handling', async () => {
      const fixture = TestBed.createComponent(PublicSite);
      fixture.componentRef.setInput('site', makeSite());
      fixture.componentRef.setInput('preview', true);
      fixture.detectChanges();
      await fixture.whenStable();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.classList.contains('is-preview')).toBe(true);

      Object.defineProperty(window, 'scrollY', { value: 500, configurable: true });
      window.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();
      expect(host.querySelector('.site-nav')?.classList.contains('scrolled')).toBe(false);
      Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    });

    it('should show the final stat numbers without waiting for the scroll', async () => {
      const fixture = TestBed.createComponent(PublicSite);
      fixture.componentRef.setInput('site', makeSite());
      fixture.componentRef.setInput('preview', true);
      fixture.detectChanges();
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('14+');
    });

    it('should not carry the preview class on the real page', async () => {
      const fixture = await render(makeSite());
      expect((fixture.nativeElement as HTMLElement).classList.contains('is-preview')).toBe(false);
    });
  });
});
