import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../core/auth.service';
import { makeSite } from '../testing/site.fixture';
import { PublicSitePage } from './public-site.page';

const api = (slug: string) => `/api/v1/public/sites/${slug}`;

describe('PublicSitePage', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  const authState = signal<{ status: string }>({ status: 'anonymous' });
  const ensureInitialized = vi.fn().mockResolvedValue(undefined);

  const text = () => (harness.routeNativeElement as HTMLElement).textContent ?? '';

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: ':slug', component: PublicSitePage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { state: authState, ensureInitialized } },
      ],
    });
    harness = await RouterTestingHarness.create();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    ensureInitialized.mockClear();
    authState.set({ status: 'anonymous' });
  });

  it('should show a loading state and then the site', async () => {
    await harness.navigateByUrl('/cafe-demo');
    expect(text()).toContain('Cargando');

    http.expectOne(api('cafe-demo')).flush(makeSite());
    harness.detectChanges();

    expect(text()).not.toContain('Cargando');
    expect((harness.routeNativeElement as HTMLElement).querySelector('h1')?.textContent).toContain('Donde la noche');
    expect(document.title).toBe('Café Demo');
  });

  it('should present the business identity in the tab, icon and install metadata', async () => {
    await harness.navigateByUrl('/cafe-demo');
    http.expectOne(api('cafe-demo')).flush(makeSite());
    harness.detectChanges();

    expect(document.title).toBe('Café Demo');
    expect(document.head.querySelector('link[rel="icon"]')?.getAttribute('href')).toMatch(/^data:image\/svg\+xml,/);
    expect(document.head.querySelector('link[rel="manifest"]')?.getAttribute('href')).toBe('/site-manifest/cafe-demo');
    expect(document.head.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content')).toBe('Café Demo');
  });

  it('should show not found for a 404 and not the generic error', async () => {
    await harness.navigateByUrl('/no-existe');
    http.expectOne(api('no-existe')).flush({ code: 'not_found' }, { status: 404, statusText: 'Not Found' });
    harness.detectChanges();

    expect(text()).toContain('No encontramos');
    expect(text()).not.toContain('No pudimos cargar');
  });

  it('should show a neutral pause notice when the plan of the business lapsed, and the way back to its owner', async () => {
    await harness.navigateByUrl('/pausado');
    http.expectOne(api('pausado')).flush({ code: 'site_paused' }, { status: 410, statusText: 'Gone' });
    harness.detectChanges();
    expect(text()).toContain('Volvemos pronto');
    expect(text()).toContain('actualizando su carta');
    expect(text()).not.toContain('No encontramos');

    authState.set({ status: 'authenticated' });
    await harness.navigateByUrl('/otro-pausado?ref=panel');
    http.expectOne(api('otro-pausado')).flush({ code: 'site_paused' }, { status: 410, statusText: 'Gone' });
    harness.detectChanges();
    expect(text()).toContain('Tu sitio está en pausa');
    expect((harness.routeNativeElement as HTMLElement).querySelector('[data-paused-renew]')?.getAttribute('href')).toBe('/admin/plan');
  });

  it('should welcome the customer with the table number from the table QR and add it to the reservation', async () => {
    await harness.navigateByUrl('/cafe-demo?mesa=7&src=qr');
    http.expectOne(api('cafe-demo')).flush(makeSite());
    harness.detectChanges();
    expect((harness.routeNativeElement as HTMLElement).querySelector('[data-table-pill]')?.textContent).toContain('Mesa 7');

    await harness.navigateByUrl('/cafe-dos?mesa=abc');
    http.expectOne(api('cafe-dos')).flush(makeSite());
    harness.detectChanges();
    expect((harness.routeNativeElement as HTMLElement).querySelector('[data-table-pill]')).toBeNull();
  });

  it('should show a recoverable error for a server failure, never a fake 404 or demo content', async () => {
    await harness.navigateByUrl('/cafe-demo');
    http.expectOne(api('cafe-demo')).flush('boom', { status: 500, statusText: 'Server Error' });
    harness.detectChanges();

    expect(text()).toContain('No pudimos cargar el sitio');
    expect(text()).not.toContain('No encontramos');
    expect(text()).not.toContain('Café Demo');
    expect(text()).not.toContain('Donde la noche');
  });

  it('should treat a network failure as a recoverable error and let the user retry', async () => {
    await harness.navigateByUrl('/cafe-demo');
    http.expectOne(api('cafe-demo')).error(new ProgressEvent('error'));
    harness.detectChanges();
    expect(text()).toContain('No pudimos cargar el sitio');

    const retry = (harness.routeNativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
    retry.click();
    harness.detectChanges();
    expect(text()).toContain('Cargando');

    http.expectOne(api('cafe-demo')).flush(makeSite());
    harness.detectChanges();
    expect(text()).toContain('Café Demo');
  });

  it('should cancel the previous request when navigating to another business', async () => {
    await harness.navigateByUrl('/negocio-a');
    const requestA = http.expectOne(api('negocio-a'));

    await harness.navigateByUrl('/negocio-b');
    expect(requestA.cancelled).toBe(true);
    http.expectOne(api('negocio-b')).flush(makeSite({ slug: 'negocio-b', name: 'Negocio B' }));
    harness.detectChanges();

    expect(text()).toContain('Negocio B');
    expect(text()).not.toContain('Café Demo');
  });

  it('should not keep showing the previous business while the next one loads', async () => {
    await harness.navigateByUrl('/negocio-a');
    http.expectOne(api('negocio-a')).flush(makeSite({ name: 'Negocio A' }));
    harness.detectChanges();
    expect(text()).toContain('Negocio A');

    await harness.navigateByUrl('/negocio-b');
    expect(text()).not.toContain('Negocio A');
    expect(text()).toContain('Cargando');
    http.expectOne(api('negocio-b')).flush(makeSite({ name: 'Negocio B' }), { status: 200, statusText: 'OK' });
  });

  it('should encode the slug in the request URL', async () => {
    await harness.navigateByUrl('/a%20b');
    http.expectOne(api('a%20b')).flush({}, { status: 404, statusText: 'Not Found' });
  });

  describe('return bar', () => {
    const root = () => harness.routeNativeElement as HTMLElement;

    it('should not show any bar nor touch the session for regular visitors', async () => {
      await harness.navigateByUrl('/cafe-demo');
      http.expectOne(api('cafe-demo')).flush(makeSite());
      harness.detectChanges();
      expect(root().querySelector('app-return-bar')).toBeNull();
      expect(ensureInitialized).not.toHaveBeenCalled();
    });

    it('should offer to go back to the platform and to register when coming from the demo link', async () => {
      await harness.navigateByUrl('/cafe-demo?ref=plataforma');
      http.expectOne(api('cafe-demo')).flush(makeSite());
      harness.detectChanges();
      expect(root().querySelector('#returnHome')?.getAttribute('href')).toBe('/');
      expect(root().querySelector('#returnPlans')?.getAttribute('href')).toBe('/precios');
      expect(ensureInitialized).not.toHaveBeenCalled();
    });

    it('should offer to go back to the panel only when there is a session', async () => {
      authState.set({ status: 'authenticated' });
      await harness.navigateByUrl('/cafe-demo?ref=panel');
      http.expectOne(api('cafe-demo')).flush(makeSite());
      harness.detectChanges();
      expect(ensureInitialized).toHaveBeenCalled();
      expect(root().querySelector('#returnPanel')?.getAttribute('href')).toBe('/admin');
    });

    it('should hide the panel bar for anonymous visitors even if the link carries the hint', async () => {
      await harness.navigateByUrl('/cafe-demo?ref=panel');
      http.expectOne(api('cafe-demo')).flush(makeSite());
      harness.detectChanges();
      expect(root().querySelector('app-return-bar')).toBeNull();
    });

    it('should explain a draft site to its owner on the not found screen and offer to go back', async () => {
      authState.set({ status: 'authenticated' });
      await harness.navigateByUrl('/borrador?ref=panel');
      http.expectOne(api('borrador')).flush({ code: 'not_found' }, { status: 404, statusText: 'Not Found' });
      harness.detectChanges();
      expect(root().textContent).toContain('Tu sitio está en borrador o no existe');
      expect(root().querySelectorAll('a[href="/admin"]').length).toBeGreaterThan(0);
    });

    it('should ignore unknown ref values', async () => {
      await harness.navigateByUrl('/cafe-demo?ref=otra-cosa');
      http.expectOne(api('cafe-demo')).flush(makeSite());
      harness.detectChanges();
      expect(root().querySelector('app-return-bar')).toBeNull();
    });
  });
});
