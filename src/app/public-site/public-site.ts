import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { CountUpDirective } from '../shared/count-up.directive';
import { RevealDirective } from '../shared/reveal.directive';
import { BrandMark } from '../shared/ui/brand-mark';
import { ReservationDialog } from './shared/reservation-dialog';
import { SiteLightbox } from './shared/site-lightbox';
import { SiteTemplateBase } from './shared/site-template';
import { TemplateId } from './shared/template-registry';

@Component({
  imports: [NgClass, RevealDirective, CountUpDirective, BrandMark, ReservationDialog, SiteLightbox],
  selector: 'app-public-site',
  styleUrl: './public-site.css',
  templateUrl: './public-site.html',
})
export class PublicSite extends SiteTemplateBase {
  protected readonly templateId: TemplateId = 'terraza';
}
