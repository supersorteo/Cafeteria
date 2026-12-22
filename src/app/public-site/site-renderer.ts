import { Component, computed, input } from '@angular/core';
import { SiteData } from '../core/site.models';
import { PublicSite } from './public-site';
import { PublicSiteEditorial } from './editorial/public-site-editorial';
import { PublicSiteFresca } from './fresca/public-site-fresca';
import { PublicSiteNocturna } from './nocturna/public-site-nocturna';
import { resolveTemplate } from './shared/template-registry';

@Component({
  imports: [PublicSite, PublicSiteNocturna, PublicSiteFresca, PublicSiteEditorial],
  selector: 'app-site-renderer',
  template: `
    @switch (template()) {
      @case ('nocturna') {
        @defer (on immediate) {
          <app-public-site-nocturna [site]="site()" [preview]="preview()" [table]="table()" />
        }
      }
      @case ('fresca') {
        @defer (on immediate) {
          <app-public-site-fresca [site]="site()" [preview]="preview()" [table]="table()" />
        }
      }
      @case ('editorial') {
        @defer (on immediate) {
          <app-public-site-editorial [site]="site()" [preview]="preview()" [table]="table()" />
        }
      }
      @default {
        <app-public-site [site]="site()" [preview]="preview()" [table]="table()" />
      }
    }
  `,
})
export class SiteRenderer {
  readonly site = input.required<SiteData>();
  readonly preview = input(false);
  readonly table = input<number | null>(null);

  protected readonly template = computed(() => resolveTemplate(this.site().template));
}
