import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { SiteData } from '../../core/site.models';
import { formatReservationDate, todayInZone } from '../../shared/site-format';
import { AutosizeDirective } from '../../shared/ui/autosize.directive';
import { Modal } from '../../shared/ui/modal';
import { whatsappLink } from './site-view';

interface Reservation {
  name: string;
  phone: string;
  date: string;
  time: string;
  people: string;
  area: string;
  occasion: string;
  note: string;
}

export const DEFAULT_PARTY_SIZES = ['2', '3', '4', '5', '6', '8', '10', '+10 (evento)'];
export const NO_PREFERENCE = 'Sin preferencia';

@Component({
  imports: [AutosizeDirective, FormsModule, Modal],
  selector: 'app-reservation-dialog',
  templateUrl: './reservation-dialog.html',
})
export class ReservationDialog {
  readonly site = input.required<SiteData>();
  readonly table = input<number | null>(null);
  readonly area = input<string | null>(null);
  readonly closed = output<void>();

  protected readonly formError = signal<string | null>(null);
  protected readonly reservationSent = signal(false);
  protected readonly noPreference = NO_PREFERENCE;
  protected readonly reservation: Reservation = {
    name: '',
    phone: '',
    date: '',
    time: '20:00',
    people: '',
    area: NO_PREFERENCE,
    occasion: '',
    note: '',
  };
  protected readonly partySizes = computed(() => {
    const sizes = this.site().reservation.partySizes;
    return sizes.length > 0 ? sizes : DEFAULT_PARTY_SIZES;
  });
  protected readonly minDate = computed(() => todayInZone(this.site().timezone));
  private readonly displayName = computed(() => {
    const { name, descriptor } = this.site();
    return descriptor ? `${name} ${descriptor}` : name;
  });

  constructor() {
    effect(() => {
      const sizes = this.partySizes();
      if (!sizes.includes(this.reservation.people)) {
        this.reservation.people = sizes[0];
      }
    });
    effect(() => {
      const area = this.area();
      if (area) {
        this.reservation.area = area;
      }
    });
  }

  protected submitReservation(form: NgForm): void {
    this.formError.set(null);
    if (form.invalid) {
      this.formError.set('Completa tu nombre, la fecha y la hora para enviar la reserva.');
      return;
    }
    const name = this.reservation.name.trim();
    if (!name) {
      this.formError.set('Escribe tu nombre para enviar la reserva.');
      return;
    }
    if (this.reservation.date < this.minDate()) {
      this.formError.set('Elige una fecha de hoy en adelante.');
      return;
    }

    const optionalDetails = [
      this.reservation.occasion.trim() && `Ocasión: ${this.reservation.occasion.trim()}`,
      this.reservation.note.trim() && `Nota: ${this.reservation.note.trim()}`,
      this.reservation.phone.trim() && `Mi teléfono: ${this.reservation.phone.trim()}`,
    ].filter(Boolean);
    const showArea = this.site().reservation.areas.length > 0;
    const message = [
      `Hola, quisiera hacer una reserva en ${this.displayName()}.`,
      '',
      `Nombre: ${name}`,
      `Fecha: ${formatReservationDate(this.reservation.date, this.site().locale)}`,
      `Hora: ${this.reservation.time}`,
      `Personas: ${this.reservation.people}`,
      ...(showArea ? [`Zona: ${this.reservation.area}`] : []),
      ...(this.table() ? [`Mesa: ${this.table()}`] : []),
      ...optionalDetails,
      '',
      'Quedo pendiente de su confirmación. ¡Gracias!',
    ].join('\n');

    window.open(whatsappLink(this.site().contact.whatsappNumber, message), '_blank', 'noopener,noreferrer');
    this.reservationSent.set(true);
  }
}
