import { AfterViewInit, Directive, HostListener, computed, input, signal } from '@angular/core';
import { DEFAULT_BRAND_STYLE, brandFontFamily } from '../../core/site-branding';
import { SiteData } from '../../core/site.models';
import { bestOn, readableOn, rgbTriplet, tagColor, titleParts } from '../../shared/site-format';
import { TemplateId, resolvePalette } from './template-registry';
import { whatsappLink } from './site-view';

const HERO_CARD_CLASSES = ['hero-photo-card-one', 'hero-photo-card-two', 'hero-photo-card-three'];

@Directive({
  host: {
    '[class.is-preview]': 'preview()',
    '[style.--coral]': 'palette().primaryColor',
    '[style.--teal]': 'palette().accentColor',
    '[style.--primary]': 'primaryRgb()',
    '[style.--primary-fg]': 'primaryContrast()',
    '[style.--brand-teal]': 'accentRgb()',
    '[style.--site-business-title]': 'palette().businessTitleColor',
    '[style.--site-bg]': 'palette().backgroundColor',
    '[style.--site-footer]': 'palette().footerColor',
    '[style.--site-heading]': 'palette().headingColor',
    '[style.--site-paragraph]': 'palette().paragraphColor',
    '[style.--site-whatsapp]': 'palette().whatsappColor',
    '[style.--site-marquee]': 'palette().marqueeColor',
    '[style.--site-font]': 'fontOverride()',
    '[style.--site-footer-fg]': 'footerFg()',
    '[style.--site-marquee-fg]': 'marqueeFg()',
    '[style.--site-bg-fg]': 'backgroundFg()',
    '[style.--on-primary]': 'onPrimary()',
    '[style.--on-accent]': 'onAccent()',
  },
})
export abstract class SiteTemplateBase implements AfterViewInit {
  protected abstract readonly templateId: TemplateId;

  readonly site = input.required<SiteData>();
  readonly preview = input(false);
  readonly table = input<number | null>(null);

  protected readonly selectedCategoryId = signal<string | null>(null);
  protected readonly reservationOpen = signal(false);
  protected readonly reserveArea = signal<string | null>(null);
  protected readonly lightbox = signal<number | null>(null);
  protected readonly scrolled = signal(false);
  protected readonly year = new Date().getFullYear();
  protected readonly accentColors = ['var(--coral)', 'var(--teal)', 'var(--mango)'];
  protected readonly heroCardClasses = HERO_CARD_CLASSES;

  protected readonly palette = computed(() => resolvePalette(this.templateId, this.site().theme));
  protected readonly primaryRgb = computed(() => rgbTriplet(this.palette().primaryColor, '214 66 38'));
  protected readonly primaryContrast = computed(() => readableOn(this.palette().primaryColor));
  protected readonly accentRgb = computed(() => rgbTriplet(this.palette().accentColor, '14 131 136'));
  protected readonly footerFg = computed(() => readableOn(this.palette().footerColor));
  protected readonly marqueeFg = computed(() => readableOn(this.palette().marqueeColor));
  protected readonly backgroundFg = computed(() => readableOn(this.palette().backgroundColor));
  protected readonly onPrimary = computed(() => bestOn(this.palette().primaryColor, '#16121A'));
  protected readonly onAccent = computed(() => bestOn(this.palette().accentColor, '#16121A'));
  protected readonly fontOverride = computed(() => {
    const code = this.site().theme.fontFamily;
    if (this.templateId === 'terraza') {
      return brandFontFamily(code);
    }
    return code && code !== DEFAULT_BRAND_STYLE.fontFamily ? brandFontFamily(code) : null;
  });
  protected readonly activeCoupons = computed(() => this.site().coupons ?? []);
  protected readonly displayName = computed(() => {
    const { name, descriptor } = this.site();
    return descriptor ? `${name} ${descriptor}` : name;
  });
  protected readonly visibleCategories = computed(() => this.site().categories.filter(category => category.items.length > 0));
  protected readonly activeCategory = computed(() => {
    const categories = this.visibleCategories();
    return categories.find(category => category.id === this.selectedCategoryId()) ?? categories[0] ?? null;
  });
  protected readonly heroTitleParts = computed(() => titleParts(this.site().hero.title ?? this.site().name));
  protected readonly aboutTitleParts = computed(() => titleParts(this.site().about.title ?? ''));
  protected readonly heroCards = computed(() => {
    const photos = this.visibleCategories()
      .map(category => category.items.find(item => item.imageUrl)?.imageUrl)
      .filter((url): url is string => !!url);
    if (photos.length <= 3) {
      return photos;
    }
    const last = photos.length - 1;
    return [...new Set([0, Math.floor(last / 2), last])].map(index => photos[index]);
  });
  protected readonly showAbout = computed(() => {
    const { about, stats } = this.site();
    return !!about.text || !!about.title || about.imageUrls.length > 0 || stats.length > 0;
  });
  protected readonly showAmbience = computed(() => this.site().gallery.length > 0 || this.site().spaces.length > 0);
  protected readonly marqueeLoop = computed(() => {
    const items = this.site().marquee;
    return items.length === 0 ? '' : `${items.join(' · ')} · `.repeat(items.length >= 4 ? 3 : 6);
  });
  protected readonly priceFormatter = computed(() => {
    const { locale, currency } = this.site();
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2 });
  });
  protected readonly mailLink = computed(() => {
    const email = this.site().contact.email;
    return email ? `mailto:${email}` : null;
  });

  ngAfterViewInit(): void {
    if (location.hash && !this.preview()) {
      requestAnimationFrame(() => this.scrollToSection(location.hash));
    }
  }

  @HostListener('window:scroll')
  protected onScroll(): void {
    if (this.preview()) {
      return;
    }
    this.scrolled.set(window.scrollY > 24);
  }

  protected openReservation(event?: Event): void {
    event?.preventDefault();
    if (!this.site().reservationsEnabled) {
      return;
    }
    this.reserveArea.set(null);
    this.reservationOpen.set(true);
  }

  protected reserveSpace(name: string): void {
    if (!this.site().reservationsEnabled) {
      return;
    }
    this.reserveArea.set(name);
    this.reservationOpen.set(true);
  }

  protected closeReservation(): void {
    this.reservationOpen.set(false);
  }

  protected tagColor(tag: string): string {
    return tagColor(tag);
  }

  protected formatPrice(value: number): string {
    return this.priceFormatter().format(value);
  }

  protected whatsappUrl(message: string): string {
    return whatsappLink(this.site().contact.whatsappNumber, message);
  }

  protected scrollTo(event: Event): void {
    event.preventDefault();
    const link = event.currentTarget as HTMLAnchorElement;
    const hash = link.getAttribute('href') ?? '';
    if (this.scrollToSection(hash, true)) {
      history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
    }
  }

  protected scrollToSection(hash: string, smooth = false): boolean {
    const target = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (!target) {
      return false;
    }
    const top = target.getBoundingClientRect().top + window.scrollY - 64;
    window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
    return true;
  }
}
