import { Component, computed } from '@angular/core';
import { CountUpDirective } from '../../shared/count-up.directive';
import { BrandMark } from '../../shared/ui/brand-mark';
import { ReservationDialog } from '../shared/reservation-dialog';
import { SiteLightbox } from '../shared/site-lightbox';
import { SiteTemplateBase } from '../shared/site-template';
import { TemplateId } from '../shared/template-registry';

@Component({
  imports: [CountUpDirective, BrandMark, ReservationDialog, SiteLightbox],
  selector: 'app-public-site-fresca',
  styleUrl: './public-site-fresca.css',
  templateUrl: './public-site-fresca.html',
})
export class PublicSiteFresca extends SiteTemplateBase {
  protected readonly templateId: TemplateId = 'fresca';
  protected readonly heroPhoto = computed(() => {
    const url = this.site().hero.imageUrl;
    return url ? `url("${url.replace(/"/g, '%22')}")` : null;
  });
}
