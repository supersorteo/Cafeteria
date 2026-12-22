export interface SiteContact {
  whatsappNumber: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  schedule: string | null;
}

export interface SiteItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  tag: string | null;
  imageUrl: string | null;
  ingredients?: string[];
}

export interface SiteCategory {
  id: string;
  name: string;
  items: SiteItem[];
}

export interface SiteSpace {
  name: string;
  description: string | null;
  imageUrl: string | null;
  bookable: boolean;
}

export interface SiteCoupon {
  id: string;
  code: string;
  type: 'DESCUENTO' | 'VIGENCIA' | 'CAMBIO' | 'REGALO' | 'OTRO';
  title: string;
  benefit: string;
  validity: string | null;
  endsOn: string | null;
  schedule: string | null;
  featured: boolean;
  remaining: number | null;
}

export interface SiteData {
  slug: string;
  name: string;
  descriptor: string | null;
  tagline: string | null;
  footerText: string | null;
  currency: string;
  locale: string;
  timezone: string;
  theme: {
    primaryColor: string;
    accentColor: string;
    businessTitleColor?: string;
    backgroundColor?: string;
    footerColor?: string;
    headingColor?: string;
    paragraphColor?: string;
    whatsappColor?: string;
    marqueeColor?: string;
    fontFamily?: string;
  };
  contact: SiteContact;
  hero: { title: string | null; description: string | null; caption: string | null; imageUrl: string | null };
  about: { title: string | null; text: string | null; imageUrls: string[] };
  gallery: { url: string; alt: string | null }[];
  logoUrl: string | null;
  marquee: string[];
  stats: { label: string; value: number }[];
  spaces: SiteSpace[];
  reservation: { areas: string[]; partySizes: string[] };
  categories: SiteCategory[];
  reservationsEnabled: boolean;
  coupons?: SiteCoupon[];
  template?: string | null;
}
