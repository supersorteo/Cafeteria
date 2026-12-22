import { NonNullableFormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { makeSettings } from '../../testing/site-admin.fixture';
import { applySettings, createSiteForm, newSpace, toPayload } from '../site/site-form';
import { DEFAULT_BRAND_STYLE } from '../../core/site-branding';
import { buildPreviewSite } from './preview-site';

function draftOf(overrides: Partial<ReturnType<ReturnType<typeof createSiteForm>['getRawValue']>> = {}) {
  const fb = TestBed.inject(NonNullableFormBuilder);
  const form = createSiteForm(fb);
  applySettings(form, fb, makeSettings(), true);
  return { ...form.getRawValue(), ...overrides };
}

function spaceOf(overrides: { name?: string; description?: string; bookable?: boolean; image?: { id: string; url: string } | null } = {}) {
  const fb = TestBed.inject(NonNullableFormBuilder);
  const space = newSpace(fb, overrides.name ?? 'Espacio', overrides.description ?? '', overrides.image ?? null, overrides.bookable ?? true);
  return space.getRawValue();
}

describe('buildPreviewSite', () => {
  const saved = makeSettings();
  const images = saved.images;

  it('should map the saved settings and images into the public site shape', () => {
    const site = buildPreviewSite(saved, draftOf(), { ...images, logo: { id: 'l1', url: '/media/l1' } }, []);
    expect(site.name).toBe('Negocio A');
    expect(site.slug).toBe('negocio-a');
    expect(site.theme).toMatchObject({ primaryColor: '#FF5C39', accentColor: '#0E8388' });
    expect(site.hero).toEqual({ title: 'Donde la noche\n*sabe mejor*', description: 'Descripción', caption: 'Una noche', imageUrl: '/media/h1' });
    expect(site.about).toEqual({ title: 'Tradición', text: 'Texto de nosotros', imageUrls: ['/media/a1'] });
    expect(site.gallery).toEqual([{ url: '/media/g1', alt: 'Terraza' }]);
    expect(site.logoUrl).toBe('/media/l1');
    expect(site.marquee).toEqual(['Uno', 'Dos']);
    expect(site.stats).toEqual([{ label: 'Años', value: 14 }]);
    expect(site.spaces).toEqual([{ name: 'Terraza', description: 'Aire libre', imageUrl: null, bookable: true }]);
    expect(site.reservation).toEqual({ areas: ['Terraza'], partySizes: ['2', '4'] });
    expect(site.contact.whatsappNumber).toBe('59899111222');
  });

  it('should carry the chosen template into the preview and default to terraza', () => {
    expect(buildPreviewSite(saved, draftOf(), images, []).template).toBe('terraza');
    expect(buildPreviewSite(saved, draftOf({ template: 'fresca' }), images, []).template).toBe('fresca');
  });

  it('should round-trip the template through the form payload', () => {
    const fb = TestBed.inject(NonNullableFormBuilder);
    const form = createSiteForm(fb);
    applySettings(form, fb, makeSettings({ template: 'nocturna' }), true);
    expect(form.controls.template.value).toBe('nocturna');
    expect(toPayload(form, 3).template).toBe('nocturna');
    applySettings(form, fb, makeSettings({ template: 'inexistente' }), true);
    expect(form.controls.template.value).toBe('terraza');
  });

  it('should reflect unsaved edits of the draft as the user types', () => {
    const site = buildPreviewSite(saved, draftOf({ name: '  Café Nuevo ', tagline: 'Otra frase', primaryColor: '#112233' }), images, []);
    expect(site.name).toBe('Café Nuevo');
    expect(site.tagline).toBe('Otra frase');
    expect(site.theme.primaryColor).toBe('#112233');
  });

  it('should turn blank fields into null and drop empty list entries', () => {
    const site = buildPreviewSite(
      saved,
      draftOf({ tagline: '   ', phone: '', marqueeItems: ['  ', 'Música'], stats: [{ label: ' ', value: 1 }], spaces: [spaceOf({ name: ' ' })] }),
      images,
      [],
    );
    expect(site.tagline).toBeNull();
    expect(site.contact.phone).toBeNull();
    expect(site.marquee).toEqual(['Música']);
    expect(site.reservation.areas).toEqual([]);
    expect(site.stats).toEqual([]);
    expect(site.spaces).toEqual([]);
  });

  it('should show the space photo and list only the bookable spaces as reservation areas', () => {
    const site = buildPreviewSite(
      saved,
      draftOf({
        spaces: [
          spaceOf({ name: ' Terraza ', image: { id: 's1', url: '/media/s1' } }),
          spaceOf({ name: 'Happy hour', description: 'Martes', bookable: false }),
          spaceOf({ name: 'Barra' }),
        ],
      }),
      images,
      [],
    );
    expect(site.spaces).toEqual([
      { name: 'Terraza', description: null, imageUrl: '/media/s1', bookable: true },
      { name: 'Happy hour', description: 'Martes', imageUrl: null, bookable: false },
      { name: 'Barra', description: null, imageUrl: null, bookable: true },
    ]);
    expect(site.reservation.areas).toEqual(['Terraza', 'Barra']);
  });

  it('should keep the saved color while the typed one is not a valid hex and never invent a name', () => {
    const site = buildPreviewSite(saved, draftOf({ primaryColor: 'rojo', accentColor: '#12', name: '   ' }), images, []);
    expect(site.theme).toMatchObject({ primaryColor: saved.primaryColor, accentColor: saved.accentColor });
    expect(site.name).toBe(saved.name);
  });

  it('should use the brand values typed in the draft and fall back to the saved ones and then to the defaults', () => {
    const typed = buildPreviewSite(saved, draftOf({ footerColor: '#FFFFFF', fontFamily: 'inter' }), images, []);
    expect(typed.theme).toMatchObject({ footerColor: '#FFFFFF', fontFamily: 'inter' });

    const invalid = buildPreviewSite({ ...saved, headingColor: '#123456' }, draftOf({ headingColor: 'rojo', marqueeColor: '' }), images, []);
    expect(invalid.theme.headingColor).toBe('#123456');
    expect(invalid.theme.marqueeColor).toBe(DEFAULT_BRAND_STYLE.marqueeColor);
    expect(invalid.theme.fontFamily).toBe(DEFAULT_BRAND_STYLE.fontFamily);
  });

  it('should show no logo and no hero photo when the business has none', () => {
    const site = buildPreviewSite(saved, draftOf(), { hero: null, logo: null, about: [], gallery: [] }, []);
    expect(site.logoUrl).toBeNull();
    expect(site.hero.imageUrl).toBeNull();
    expect(site.gallery).toEqual([]);
  });

  it('should pass the menu categories through', () => {
    const categories = [{ id: 'c1', name: 'Cocteles', items: [] }];
    expect(buildPreviewSite(saved, draftOf(), images, categories).categories).toBe(categories);
  });
});
