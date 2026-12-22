import { DEFAULT_BRAND_STYLE } from '../../core/site-branding';

export const TEMPLATE_IDS = ['terraza', 'nocturna', 'fresca', 'editorial'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export interface TemplatePalette {
  primaryColor: string;
  accentColor: string;
  businessTitleColor: string;
  backgroundColor: string;
  footerColor: string;
  headingColor: string;
  paragraphColor: string;
  whatsappColor: string;
  marqueeColor: string;
}

export interface TemplateMeta {
  id: TemplateId;
  label: string;
  tagline: string;
  palette: TemplatePalette;
}

export const TERRAZA_PALETTE: TemplatePalette = {
  primaryColor: '#FF5C39',
  accentColor: '#0E8388',
  businessTitleColor: DEFAULT_BRAND_STYLE.businessTitleColor,
  backgroundColor: DEFAULT_BRAND_STYLE.backgroundColor,
  footerColor: DEFAULT_BRAND_STYLE.footerColor,
  headingColor: DEFAULT_BRAND_STYLE.headingColor,
  paragraphColor: DEFAULT_BRAND_STYLE.paragraphColor,
  whatsappColor: DEFAULT_BRAND_STYLE.whatsappColor,
  marqueeColor: DEFAULT_BRAND_STYLE.marqueeColor,
};

export const TEMPLATES: Record<TemplateId, TemplateMeta> = {
  terraza: { id: 'terraza', label: 'Terraza', tagline: 'Cálida y alegre. Bares, terrazas y cocina de barrio.', palette: TERRAZA_PALETTE },
  nocturna: {
    id: 'nocturna',
    label: 'Nocturna',
    tagline: 'Oscura y elegante. Coctelería y bares de autor.',
    palette: {
      primaryColor: '#C79A5B',
      accentColor: '#7B2142',
      businessTitleColor: '#EFE6D8',
      backgroundColor: '#17101C',
      footerColor: '#0E0912',
      headingColor: '#EFE6D8',
      paragraphColor: '#CDBFB0',
      whatsappColor: '#25D366',
      marqueeColor: '#7B2142',
    },
  },
  fresca: {
    id: 'fresca',
    label: 'Fresca',
    tagline: 'Luminosa y juguetona. Cafés, brunch y jugos.',
    palette: {
      primaryColor: '#3652B8',
      accentColor: '#B8CE69',
      businessTitleColor: '#0F1633',
      backgroundColor: '#F5F7F3',
      footerColor: '#0F1633',
      headingColor: '#0F1633',
      paragraphColor: '#46516B',
      whatsappColor: '#1FA855',
      marqueeColor: '#2340E0',
    },
  },
  editorial: {
    id: 'editorial',
    label: 'Editorial',
    tagline: 'Sobria y de autor. Bistró y cocina de producto.',
    palette: {
      primaryColor: '#465545',
      accentColor: '#D2A77F',
      businessTitleColor: '#292720',
      backgroundColor: '#E9E5DC',
      footerColor: '#292720',
      headingColor: '#292720',
      paragraphColor: '#514F47',
      whatsappColor: '#25D366',
      marqueeColor: '#465545',
    },
  },
};

export function resolveTemplate(id: string | null | undefined): TemplateId {
  return (TEMPLATE_IDS as readonly string[]).includes(id ?? '') ? (id as TemplateId) : 'terraza';
}

// Backend stores primary/accent as NOT NULL with its own defaults, so a business that never
// touched them still carries these values; they must not override another template's palette.
const LEGACY_PRIMARY = ['#e4572e', '#ff5c39'];
const LEGACY_ACCENT = ['#17bebb', '#0e8388'];

function pick(user: string | null | undefined, terrazaDefault: string, templateDefault: string, legacy: string[] = [terrazaDefault.toLowerCase()]): string {
  const value = user?.trim();
  return value && !legacy.includes(value.toLowerCase()) ? value : templateDefault;
}

export interface ThemeInput {
  primaryColor: string;
  accentColor: string;
  businessTitleColor?: string;
  backgroundColor?: string;
  footerColor?: string;
  headingColor?: string;
  paragraphColor?: string;
  whatsappColor?: string;
  marqueeColor?: string;
}

export function resolvePalette(template: TemplateId, theme: ThemeInput): TemplatePalette {
  if (template === 'terraza') {
    return {
      primaryColor: theme.primaryColor,
      accentColor: theme.accentColor,
      businessTitleColor: theme.businessTitleColor ?? TERRAZA_PALETTE.businessTitleColor,
      backgroundColor: theme.backgroundColor ?? TERRAZA_PALETTE.backgroundColor,
      footerColor: theme.footerColor ?? TERRAZA_PALETTE.footerColor,
      headingColor: theme.headingColor ?? TERRAZA_PALETTE.headingColor,
      paragraphColor: theme.paragraphColor ?? TERRAZA_PALETTE.paragraphColor,
      whatsappColor: theme.whatsappColor ?? TERRAZA_PALETTE.whatsappColor,
      marqueeColor: theme.marqueeColor ?? TERRAZA_PALETTE.marqueeColor,
    };
  }
  const base = TEMPLATES[template].palette;
  return {
    primaryColor: pick(theme.primaryColor, TERRAZA_PALETTE.primaryColor, base.primaryColor, LEGACY_PRIMARY),
    accentColor: pick(theme.accentColor, TERRAZA_PALETTE.accentColor, base.accentColor, LEGACY_ACCENT),
    businessTitleColor: pick(theme.businessTitleColor, TERRAZA_PALETTE.businessTitleColor, base.businessTitleColor),
    backgroundColor: pick(theme.backgroundColor, TERRAZA_PALETTE.backgroundColor, base.backgroundColor),
    footerColor: pick(theme.footerColor, TERRAZA_PALETTE.footerColor, base.footerColor),
    headingColor: pick(theme.headingColor, TERRAZA_PALETTE.headingColor, base.headingColor),
    paragraphColor: pick(theme.paragraphColor, TERRAZA_PALETTE.paragraphColor, base.paragraphColor),
    whatsappColor: pick(theme.whatsappColor, TERRAZA_PALETTE.whatsappColor, base.whatsappColor),
    marqueeColor: pick(theme.marqueeColor, TERRAZA_PALETTE.marqueeColor, base.marqueeColor),
  };
}
