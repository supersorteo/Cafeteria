import { Component } from '@angular/core';
import { CountUpDirective } from '../../shared/count-up.directive';
import { BrandMark } from '../../shared/ui/brand-mark';
import { ReservationDialog } from '../shared/reservation-dialog';
import { SiteLightbox } from '../shared/site-lightbox';
import { SiteTemplateBase } from '../shared/site-template';
import { TemplateId } from '../shared/template-registry';

@Component({
  imports: [CountUpDirective, BrandMark, ReservationDialog, SiteLightbox],
  selector: 'app-public-site-nocturna',
  styleUrl: './public-site-nocturna.css',
  templateUrl: './public-site-nocturna.html',
})
export class PublicSiteNocturna extends SiteTemplateBase {
  protected readonly templateId: TemplateId = 'nocturna';
}
