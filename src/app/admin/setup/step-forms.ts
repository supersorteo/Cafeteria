import { Component, Directive, computed, inject } from '@angular/core';
import { AutosizeDirective } from '../../shared/ui/autosize.directive';
import { HighlightTitle } from '../../shared/ui/highlight-title';
import { FormArray, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Field } from '../../shared/field';
import { supportedTimezones } from '../../shared/forms';
import { StringListEditor } from '../../shared/string-list-editor';
import { CURRENCIES, LOCALES, SiteForm, StatGroup, fieldError, newStat } from '../site/site-form';
import { SiteImagesEditor } from '../site/site-images-editor';
import { SiteSettingsStore } from './site-settings.store';
import { SpacesEditor } from './spaces-editor';
import { BRAND_FONT_OPTIONS } from '../../core/site-branding';
import { AuthService } from '../../core/auth.service';
import { TEMPLATES, TEMPLATE_IDS, TemplateId } from '../../public-site/shared/template-registry';

@Directive()
abstract class StepForm {
  protected readonly store = inject(SiteSettingsStore);
  protected readonly fb = inject(NonNullableFormBuilder);

  protected get form(): SiteForm {
    return this.store.form;
  }

  protected err(name: keyof SiteForm['controls'], patternMessage?: string): string | null {
    return fieldError(this.form, name, patternMessage);
  }
}

@Component({
  imports: [ReactiveFormsModule, Field],
  selector: 'app-step-basics',
  host: { class: 'block' },
  template: `
    <div class="space-y-5">
      <div class="grid sm:grid-cols-2 gap-5">
        <app-field label="Nombre del negocio" forId="s-name" [error]="err('name')" hint="Tal como quieres que lo vean tus clientes.">
          <input id="s-name" [formControl]="form.controls.name" maxlength="120" class="input">
        </app-field>
        <app-field label="¿Qué tipo de negocio es? (opcional)" forId="s-descriptor" [error]="err('descriptor')" hint="Ej. Bar y cocina, Cafetería, Pizzería">
          <input id="s-descriptor" [formControl]="form.controls.descriptor" maxlength="60" class="input">
        </app-field>
      </div>
      <app-field label="WhatsApp para reservas" forId="s-whatsapp" [error]="err('whatsappNumber', 'Entre 8 y 15 dígitos, sin + ni espacios.')"
                 hint="Con código de país, sin + ni espacios. Ej. 59899123456. Aquí te llegan las reservas y es necesario para publicar.">
        <input id="s-whatsapp" [formControl]="form.controls.whatsappNumber" inputmode="numeric" class="input">
      </app-field>
      <div class="grid sm:grid-cols-2 gap-5">
        <app-field label="Moneda" forId="s-currency" [error]="err('currency')" hint="La moneda de los precios de tu carta.">
          <select id="s-currency" [formControl]="form.controls.currency" class="input">
            @for (currency of currencies; track currency.code) { <option [value]="currency.code">{{ currency.label }}</option> }
          </select>
        </app-field>
        <app-field label="Idioma y formato de precios" forId="s-locale" [error]="err('locale')">
          <select id="s-locale" [formControl]="form.controls.locale" class="input">
            @for (locale of locales; track locale.code) { <option [value]="locale.code">{{ locale.label }}</option> }
          </select>
        </app-field>
      </div>
      <app-field label="Zona horaria (para las fechas de reserva)" forId="s-timezone" [error]="err('timezone')" hint="Si no estás seguro, deja la que aparece.">
        <input id="s-timezone" [formControl]="form.controls.timezone" list="timezones" maxlength="64" class="input">
        <datalist id="timezones">
          @for (zone of timezones; track zone) { <option [value]="zone"></option> }
        </datalist>
      </app-field>
      <p class="text-xs font-medium text-muted">
        Dirección de tu sitio: <strong class="text-ink">{{ origin }}/{{ store.settings()?.slug }}</strong> (no se puede cambiar).
        Cambiar la moneda no convierte los precios de tu carta: habría que actualizarlos a mano.
      </p>
    </div>
  `,
})
export class StepBasicsForm extends StepForm {
  protected readonly origin = typeof location === 'undefined' ? '' : location.origin;
  protected readonly currencies = CURRENCIES;
  protected readonly locales = LOCALES;
  protected readonly timezones = supportedTimezones();
}

@Component({
  imports: [ReactiveFormsModule, Field, SiteImagesEditor],
  selector: 'app-step-brand',
  host: { class: 'block' },
  template: `
    @if (store.imagesState(); as images) {
      <app-site-images-editor [images]="images" [blocks]="['logo']" [embedded]="true" [readonly]="!store.isOwner()" (saved)="store.onImagesSaved($event)" />
    }
    <fieldset class="m-0 mt-6 min-w-0 border-0 p-0" [disabled]="form.disabled" data-template-picker>
      <legend class="text-xs font-bold uppercase tracking-wider text-muted">Diseño de tu página</legend>
      <div class="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
        @for (option of templates; track option.id) {
          <label class="template-option" [class.is-selected]="form.controls.template.value === option.id">
            <input type="radio" class="sr-only" name="site-template" [value]="option.id" [checked]="form.controls.template.value === option.id"
                   [attr.data-template]="option.id" (change)="selectTemplate(option.id)">
            <span class="template-swatch" aria-hidden="true" [style.background]="option.palette.backgroundColor">
              <span class="template-swatch-bar" [style.background]="option.palette.primaryColor"></span>
              <span class="template-swatch-dot" [style.background]="option.palette.accentColor"></span>
              <span class="template-swatch-line" [style.background]="option.palette.headingColor"></span>
            </span>
            <span class="block text-sm font-black">{{ option.label }}</span>
            <span class="block text-xs font-medium text-muted">{{ option.tagline }}</span>
          </label>
        }
      </div>
      <p class="mt-2 text-xs font-medium text-muted">Cambia el estilo, los colores y las fuentes de tu página. Tu información se mantiene. Lo ves al instante en la vista previa.</p>
    </fieldset>
    <div class="brand-preview rounded-ui-lg p-5 mt-6" [style.background]="form.controls.backgroundColor.value" [style.color]="form.controls.paragraphColor.value" [style.fontFamily]="fontFamily()" aria-hidden="true">
      <p class="text-xs font-bold uppercase tracking-widest opacity-90">Vista previa de colores</p>
      <p class="text-2xl font-black leading-tight mt-1" [style.color]="form.controls.businessTitleColor.value">{{ form.controls.name.value || 'Tu negocio' }}</p>
      <h3 class="mt-3 text-xl font-black" [style.color]="form.controls.headingColor.value">Una experiencia con tu estilo</h3>
      <p class="mt-1 text-sm font-medium" [style.color]="form.controls.paragraphColor.value">Así se verán los textos generales de tu página pública.</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <span class="inline-block rounded-full px-4 py-1.5 text-xs font-bold text-white" [style.background]="form.controls.whatsappColor.value">WhatsApp</span>
        <span class="inline-block rounded-full px-4 py-1.5 text-xs font-bold text-white" [style.background]="form.controls.marqueeColor.value">Cinta de frases</span>
      </div>
    </div>
    <div class="mt-5 grid sm:grid-cols-2 gap-5">
      <app-field label="Color principal" forId="s-primary" [error]="err('primaryColor', 'Usa un color con el formato #FF5C39.')" hint="El color de tus botones y detalles.">
        <div class="flex gap-3 items-center">
          <input type="color" [value]="form.controls.primaryColor.value" [disabled]="form.disabled" aria-label="Elegir color principal"
                 (input)="setColor('primaryColor', $event)" class="color-swatch">
          <input id="s-primary" [formControl]="form.controls.primaryColor" maxlength="7" class="input flex-1">
        </div>
      </app-field>
      <app-field label="Color secundario" forId="s-accent" [error]="err('accentColor', 'Usa un color con el formato #0E8388.')" hint="Para resaltados y detalles.">
        <div class="flex gap-3 items-center">
          <input type="color" [value]="form.controls.accentColor.value" [disabled]="form.disabled" aria-label="Elegir color de acento"
                 (input)="setColor('accentColor', $event)" class="color-swatch">
          <input id="s-accent" [formControl]="form.controls.accentColor" maxlength="7" class="input flex-1">
        </div>
      </app-field>
    </div>
    @if (brandLocked()) {
      <p class="mt-6 rounded-ui-md bg-surface-2 p-3 text-sm font-bold" data-brand-locked>
        Las fuentes y los colores avanzados son del plan Profesional. Con tu plan puedes elegir el logo y los dos colores principales.
      </p>
    }
    <fieldset class="m-0 min-w-0 border-0 p-0" [disabled]="brandLocked()" data-brand-advanced>
    <div class="mt-6 grid sm:grid-cols-2 gap-5">
      <app-field label="Fuente de tu página" forId="s-font-family" hint="Elige una de las 8 combinaciones disponibles.">
        <select id="s-font-family" [formControl]="form.controls.fontFamily" class="input">
          @for (font of fontOptions; track font.code) { <option [value]="font.code">{{ font.label }}</option> }
        </select>
      </app-field>
      <div class="brand-font-sample rounded-ui-md border border-line bg-surface-2 p-3" [style.fontFamily]="fontFamily()">
        <p class="text-xs font-bold uppercase tracking-wider text-muted">Muestra de fuente</p>
        <p class="mt-2 text-xl font-black">{{ form.controls.name.value || 'Tu negocio' }}</p>
      </div>
    </div>
    <div class="mt-6">
      <h3 class="text-xs font-bold uppercase tracking-wider text-muted">Colores avanzados</h3>
      <p class="mt-1 text-xs font-medium text-muted">Personaliza cada zona de tu página. Estos valores se aplican a la vista previa frontend.</p>
      <div class="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (color of advancedColors; track color.control) {
          <label class="brand-color-field">
            <span>{{ color.label }}</span>
            <div class="flex gap-2 items-center">
              <input type="color" [value]="form.controls[color.control].value" [disabled]="form.disabled" [attr.aria-label]="'Elegir ' + color.label"
                     (input)="setColor(color.control, $event)" class="color-swatch">
              <input [id]="'s-' + color.control" [formControl]="form.controls[color.control]" maxlength="7" class="input flex-1">
            </div>
          </label>
        }
      </div>
    </div>
    </fieldset>
  `,
})
export class StepBrandForm extends StepForm {
  private readonly auth = inject(AuthService);
  protected readonly templates = TEMPLATE_IDS.map(id => TEMPLATES[id]);
  protected readonly brandLocked = computed(() => !this.auth.fullBranding());
  protected readonly fontOptions = BRAND_FONT_OPTIONS;
  protected readonly advancedColors = [
    { control: 'businessTitleColor', label: 'Título del negocio' },
    { control: 'backgroundColor', label: 'Fondo general' },
    { control: 'footerColor', label: 'Fondo del footer' },
    { control: 'headingColor', label: 'Texto H2' },
    { control: 'paragraphColor', label: 'Texto general' },
    { control: 'whatsappColor', label: 'Botón de WhatsApp' },
    { control: 'marqueeColor', label: 'Cinta de frases' },
  ] as const;

  protected readonly fontFamily = () => this.fontOptions.find(font => font.code === this.form.controls.fontFamily.value)?.family ?? this.fontOptions[0].family;

  protected selectTemplate(id: TemplateId): void {
    const palette = TEMPLATES[id].palette;
    this.form.controls.template.setValue(id);
    this.form.controls.template.markAsDirty();
    if (!this.store.isOwner()) return;
    const { primaryColor, accentColor } = palette;
    this.form.patchValue(this.brandLocked() ? { primaryColor, accentColor } : palette);
    this.form.markAsDirty();
  }

  protected setColor(name: 'primaryColor' | 'accentColor' | 'businessTitleColor' | 'backgroundColor' | 'footerColor' | 'headingColor' | 'paragraphColor' | 'whatsappColor' | 'marqueeColor', event: Event): void {
    const control = this.form.controls[name];
    control.setValue((event.target as HTMLInputElement).value.toUpperCase());
    control.markAsDirty();
  }
}

@Component({
  imports: [AutosizeDirective, ReactiveFormsModule, Field, HighlightTitle, StringListEditor, SiteImagesEditor],
  selector: 'app-step-hero',
  host: { class: 'block' },
  template: `
    <div class="space-y-5">
      <p class="text-sm font-medium text-muted">
        Consejo: en el título, selecciona una palabra y pulsa «Resaltar con color». Usa Enter para pasar a otra línea.
      </p>
      <app-field label="Frase de bienvenida (opcional)" forId="s-tagline" [error]="err('tagline')" hint="Una frase corta sobre el título. Ej. Desde 2012">
        <input id="s-tagline" [formControl]="form.controls.tagline" maxlength="160" class="input">
      </app-field>
      <app-field label="Título grande de la portada (opcional)" forId="s-hero-title" [error]="err('heroTitle')">
        <app-highlight-title [control]="form.controls.heroTitle" inputId="s-hero-title" [maxLength]="160" />
      </app-field>
      <app-field label="Descripción breve (opcional)" forId="s-hero-description" [error]="err('heroDescription')" hint="Una o dos frases sobre tu negocio.">
        <textarea appAutosize id="s-hero-description" [formControl]="form.controls.heroDescription" rows="3" maxlength="600" class="input resize-none"></textarea>
      </app-field>
      <app-field label="Texto pequeño sobre la foto (opcional)" forId="s-hero-caption" [error]="err('heroCaption')" hint="Ej. Una noche para disfrutar">
        <input id="s-hero-caption" [formControl]="form.controls.heroCaption" maxlength="80" class="input">
      </app-field>
      @if (store.imagesState(); as images) {
        <app-site-images-editor [images]="images" [blocks]="['hero']" [embedded]="true" [readonly]="!store.isOwner()" (saved)="store.onImagesSaved($event)" />
      }
      <app-string-list-editor [array]="form.controls.marqueeItems" [max]="8" legend="Cinta de frases (texto que se mueve bajo la portada)" itemLabel="Frase"
                              addLabel="Añadir frase" [itemMaxLength]="80" [readonly]="form.disabled" />
    </div>
  `,
})
export class StepHeroForm extends StepForm {}

@Component({
  imports: [AutosizeDirective, ReactiveFormsModule, Field, HighlightTitle, SiteImagesEditor],
  selector: 'app-step-about',
  host: { class: 'block' },
  template: `
    <div class="space-y-5">
      <app-field label="Título de tu historia (opcional)" forId="s-about-title" [error]="err('aboutTitle')" hint="Ej. Tradición, fuego y buena compañía">
        <app-highlight-title [control]="form.controls.aboutTitle" inputId="s-about-title" [maxLength]="120" />
      </app-field>
      <app-field label="Cuenta tu historia (opcional)" forId="s-about-text" [error]="err('aboutText')" hint="Cómo empezaste, qué te hace especial.">
        <textarea appAutosize id="s-about-text" [formControl]="form.controls.aboutText" rows="5" maxlength="2000" class="input resize-none"></textarea>
      </app-field>
      @if (store.imagesState(); as images) {
        <app-site-images-editor [images]="images" [blocks]="['about']" [embedded]="true" [readonly]="!store.isOwner()" (saved)="store.onImagesSaved($event)" />
      }
      <fieldset>
        <legend class="text-xs font-bold uppercase tracking-wider text-muted">Números destacados ({{ form.controls.stats.length }}/3)</legend>
        <p class="mt-1 text-xs font-medium text-muted">Datos que impresionan. Ej.: 12 · años de historia</p>
        <ul class="mt-3 space-y-3">
          @for (group of form.controls.stats.controls; track group; let index = $index) {
            <li class="flex flex-wrap gap-2 items-start anim-fade-in">
              <input [formControl]="group.controls.label" maxlength="40" [attr.aria-label]="'Texto de la cifra ' + (index + 1)" placeholder="Años de historia"
                     class="input flex-1 min-w-[10rem]">
              <input type="number" [formControl]="group.controls.value" min="0" max="999999" [attr.aria-label]="'Valor de la cifra ' + (index + 1)"
                     class="input !w-28">
              @if (form.enabled) {
                <button type="button" (click)="removeFrom(form.controls.stats, index)" [attr.aria-label]="'Quitar cifra ' + (index + 1)" class="btn btn-ghost btn-sm text-danger !px-3">✕</button>
              }
              @if ((group.controls.label.touched || group.controls.value.touched) && group.invalid) {
                <p role="alert" class="w-full text-xs font-bold text-danger">Escribe un texto (máx. 40) y un valor entero entre 0 y 999999.</p>
              }
            </li>
          }
        </ul>
        @if (form.enabled) {
          <button type="button" data-add-stat (click)="addStat()" [disabled]="form.controls.stats.length >= 3" class="btn btn-secondary btn-sm mt-3">+ Añadir cifra</button>
        }
      </fieldset>
    </div>
  `,
})
export class StepAboutForm extends StepForm {
  protected addStat(): void {
    const array = this.form.controls.stats;
    if (array.length < 3) {
      array.push(newStat(this.fb, '', 0));
      array.markAsDirty();
    }
  }

  protected removeFrom(array: FormArray<StatGroup>, index: number): void {
    array.removeAt(index);
    array.markAsDirty();
  }
}

@Component({
  imports: [SiteImagesEditor, SpacesEditor],
  selector: 'app-step-ambience',
  host: { class: 'block' },
  template: `
    <div class="space-y-8">
      <app-spaces-editor />
      @if (store.imagesState(); as images) {
        <app-site-images-editor [images]="images" [blocks]="['gallery']" [embedded]="true" [readonly]="!store.isOwner()" (saved)="store.onImagesSaved($event)" />
      }
    </div>
  `,
})
export class StepAmbienceForm extends StepForm {}

@Component({
  imports: [ReactiveFormsModule, StringListEditor],
  selector: 'app-step-booking',
  host: { class: 'block' },
  template: `
    <div class="space-y-8">
      <p class="text-sm font-medium text-muted">Si no añades nada, la página ofrece grupos de 2 a más de 10 personas. Grupos, por ejemplo: 2, 4, 6.</p>
      <app-string-list-editor [array]="form.controls.partySizes" [max]="10" legend="¿Para cuántas personas?" itemLabel="Opción"
                              addLabel="Añadir opción" [itemMaxLength]="20" [readonly]="form.disabled" />
      <section aria-label="Zonas para reservar" data-booking-areas>
        <h3 class="text-xs font-bold uppercase tracking-wider text-muted">¿Dónde pueden sentarse?</h3>
        @if (bookableSpaces().length > 0) {
          <ul class="mt-2 flex flex-wrap gap-2">
            @for (name of bookableSpaces(); track name) {
              <li class="badge badge-success">{{ name }}</li>
            }
          </ul>
        } @else {
          <p class="mt-1 text-sm font-medium text-muted">Todavía no tienes espacios que acepten reservas: el cliente no elegirá zona.</p>
        }
        <p class="mt-2 text-xs font-medium text-muted">Estas zonas salen de tus espacios. Para cambiarlas, ve al paso 6 «Tus espacios y fotos» y marca «Acepta reservas».</p>
      </section>
    </div>
  `,
})
export class StepBookingForm extends StepForm {
  protected bookableSpaces(): string[] {
    return this.form.controls.spaces.controls
      .filter(space => space.controls.bookable.value && space.controls.name.value.trim())
      .map(space => space.controls.name.value.trim());
  }
}

@Component({
  imports: [AutosizeDirective, ReactiveFormsModule, Field],
  selector: 'app-step-contact',
  host: { class: 'block' },
  template: `
    <div class="space-y-5">
      <div class="grid sm:grid-cols-2 gap-5">
        <app-field label="Teléfono (opcional)" forId="s-phone" [error]="err('phone')">
          <input id="s-phone" [formControl]="form.controls.phone" maxlength="30" class="input">
        </app-field>
        <app-field label="Correo de contacto (opcional)" forId="s-email" [error]="err('email')">
          <input id="s-email" type="email" [formControl]="form.controls.email" maxlength="254" class="input">
        </app-field>
      </div>
      <app-field label="Dirección (opcional)" forId="s-address" [error]="err('address')">
        <input id="s-address" [formControl]="form.controls.address" maxlength="255" class="input">
      </app-field>
      <app-field label="Horarios (opcional)" forId="s-schedule" [error]="err('schedule')" hint="Una línea por día o franja. Ej. Lun a Vie 18:00 a 02:00">
        <textarea appAutosize id="s-schedule" [formControl]="form.controls.schedule" rows="3" maxlength="500" class="input resize-none"></textarea>
      </app-field>
      <app-field label="Mensaje final de tu página (opcional)" forId="s-footer" [error]="err('footerText')" hint="Ej. Gracias por visitarnos">
        <input id="s-footer" [formControl]="form.controls.footerText" maxlength="200" class="input">
      </app-field>
    </div>
  `,
})
export class StepContactForm extends StepForm {}
