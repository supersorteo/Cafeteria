import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TEMPLATES, TEMPLATE_IDS, TemplateId } from './shared/template-registry';

const DEMO_SLUGS: Record<TemplateId, string> = {
  terraza: 'la-terraza',
  nocturna: 'demo-nocturna',
  fresca: 'demo-fresca',
  editorial: 'demo-editorial',
};

const SAMPLES: Record<TemplateId, { business: string; headline: string; font: string }> = {
  terraza: { business: 'La Terraza', headline: 'Donde la noche sabe mejor', font: "'Fraunces Variable', Georgia, serif" },
  nocturna: { business: 'Salón Nocturno', headline: 'Cocteles que se beben despacio', font: "'Bodoni Moda Variable', Georgia, serif" },
  fresca: { business: 'Café Brisa', headline: 'Mañanas que saben a brunch', font: "'Bricolage Grotesque Variable', system-ui, sans-serif" },
  editorial: { business: 'Bistró Ámbar', headline: 'Cocina de mercado, servida con calma', font: "'Instrument Serif', Georgia, serif" },
};

@Component({
  imports: [RouterLink],
  selector: 'app-demos-page',
  host: { class: 'block min-h-screen' },
  template: `
    <main class="demos">
      <header class="demos-head">
        <a routerLink="/" class="demos-back">← Volver a Deliora</a>
        <h1>Elige cómo se verá tu negocio</h1>
        <p>Cada diseño es una página completa y real. Ábrela, recórrela desde el celular y quédate con el que mejor cuente tu historia. Podrás cambiarlo cuando quieras.</p>
      </header>
      <ul class="demos-grid">
        @for (demo of demos; track demo.id) {
          <li class="demo-card" [attr.data-demo]="demo.id">
            <a [routerLink]="demo.path" [queryParams]="{ ref: 'plataforma' }" class="demo-preview" [attr.aria-label]="'Ver la demo ' + demo.label"
               [style.background]="demo.palette.backgroundColor" [style.color]="demo.palette.headingColor" [style.fontFamily]="demo.font">
              <span class="demo-bar" [style.background]="demo.palette.footerColor"></span>
              <span class="demo-name">{{ demo.business }}</span>
              <span class="demo-headline">{{ demo.headline }}</span>
              <span class="demo-chip" [style.background]="demo.palette.primaryColor" [style.color]="demo.chipText">Reservar mesa</span>
              <span class="demo-dot" [style.background]="demo.palette.accentColor"></span>
            </a>
            <div class="demo-body">
              <h2>{{ demo.label }}</h2>
              <p>{{ demo.tagline }}</p>
              <a [routerLink]="demo.path" [queryParams]="{ ref: 'plataforma' }" class="btn btn-primary" [id]="'demo-' + demo.id">Ver demo {{ demo.label }}</a>
            </div>
          </li>
        }
      </ul>
      <p class="demos-foot"><a routerLink="/precios" class="btn btn-secondary btn-lg">Ver planes y precios</a></p>
    </main>
  `,
  styles: `
    .demos { width: min(100% - 2rem, 72rem); margin: 0 auto; padding: 2.5rem 0 5rem; }
    .demos-back { font-weight: 700; font-size: .9rem; text-decoration: none; }
    .demos-head h1 { margin-top: 1.5rem; font-family: var(--font-display, inherit); font-weight: 900; font-size: clamp(2rem, 5vw, 3.4rem); line-height: 1.05; letter-spacing: -.02em; }
    .demos-head p { margin-top: 1rem; max-width: 40rem; font-size: 1.1rem; opacity: .8; }
    .demos-grid { list-style: none; margin: 2.5rem 0 0; padding: 0; display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); }
    .demo-card { display: flex; flex-direction: column; border-radius: 1.5rem; overflow: hidden; border: 1px solid rgb(0 0 0 / .1); background: rgb(var(--surface, 255 255 255)); transition: transform .25s, box-shadow .25s; }
    .demo-card:hover { transform: translateY(-4px); box-shadow: 0 24px 40px -24px rgb(0 0 0 / .45); }
    .demo-preview { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: .75rem; min-height: 16rem; padding: 1.5rem; text-decoration: none; overflow: hidden; }
    .demo-bar { position: absolute; inset: 0 0 auto; height: 2.1rem; opacity: .9; }
    .demo-name { position: absolute; top: .55rem; left: 1.5rem; font-size: .8rem; font-weight: 700; color: #fff; z-index: 1; }
    .demo-headline { font-size: clamp(1.6rem, 3vw, 2.1rem); line-height: 1.02; letter-spacing: -.02em; font-weight: 600; max-width: 13ch; text-wrap: balance; }
    .demo-chip { align-self: flex-start; padding: .5rem 1rem; border-radius: 999px; font: 700 .8rem system-ui, sans-serif; }
    .demo-dot { position: absolute; right: -1.75rem; bottom: -1.75rem; width: 6.5rem; height: 6.5rem; border-radius: 50%; opacity: .9; }
    .demo-body { display: grid; gap: .5rem; padding: 1.25rem 1.5rem 1.5rem; align-content: start; flex: 1; }
    .demo-body h2 { font-size: 1.3rem; font-weight: 900; }
    .demo-body p { opacity: .75; margin-bottom: .75rem; }
    .demos-foot { margin-top: 3rem; text-align: center; }
    @media (prefers-reduced-motion: reduce) { .demo-card { transition: none; } .demo-card:hover { transform: none; } }
  `,
})
export class DemosPage {
  constructor() {
    inject(Title).setTitle('Diseños de ejemplo — Deliora');
  }

  protected readonly demos = TEMPLATE_IDS.map(id => ({
    id,
    label: TEMPLATES[id].label,
    tagline: TEMPLATES[id].tagline,
    palette: TEMPLATES[id].palette,
    path: `/${DEMO_SLUGS[id]}`,
    chipText: id === 'fresca' ? '#fff' : id === 'nocturna' ? '#17101C' : id === 'editorial' ? '#fff' : '#fff',
    ...SAMPLES[id],
  }));
}
