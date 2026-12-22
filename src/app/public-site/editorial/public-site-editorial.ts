import { Component } from '@angular/core';
import { CountUpDirective } from '../../shared/count-up.directive';
import { BrandMark } from '../../shared/ui/brand-mark';
import { ReservationDialog } from '../shared/reservation-dialog';
import { SiteLightbox } from '../shared/site-lightbox';
import { SiteTemplateBase } from '../shared/site-template';
import { TemplateId } from '../shared/template-registry';

@Component({
  imports: [CountUpDirective, BrandMark, ReservationDialog, SiteLightbox],
  selector: 'app-public-site-editorial',
  styleUrl: './public-site-editorial.css',
  templateUrl: './public-site-editorial.html',
})
export class PublicSiteEditorial extends SiteTemplateBase {
  protected readonly templateId: TemplateId = 'editorial';
}
