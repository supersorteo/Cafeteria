import { Component, HostListener, computed, input, linkedSignal, output } from '@angular/core';
import { Modal } from '../../shared/ui/modal';

export interface LightboxImage {
  url: string;
  alt: string | null;
}

@Component({
  imports: [Modal],
  selector: 'app-site-lightbox',
  templateUrl: './site-lightbox.html',
})
export class SiteLightbox {
  readonly images = input.required<LightboxImage[]>();
  readonly start = input.required<number>();
  readonly name = input('');
  readonly closed = output<void>();

  protected readonly index = linkedSignal(() => this.start());
  protected readonly current = computed(() => this.images()[this.index()] ?? { url: '', alt: null });

  @HostListener('document:keydown', ['$event'])
  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      this.step(1);
    } else if (event.key === 'ArrowLeft') {
      this.step(-1);
    }
  }

  protected step(delta: number): void {
    const total = this.images().length;
    if (total > 0) {
      this.index.set((this.index() + delta + total) % total);
    }
  }
}
