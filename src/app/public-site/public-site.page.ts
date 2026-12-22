import { HttpErrorResponse } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { SiteApi } from '../core/site.api';
import { ThemeService } from '../core/theme.service';
import { SiteData } from '../core/site.models';
import { NotFound } from '../not-found/not-found';
import { ReturnBar, ReturnMode } from '../shared/ui/return-bar';
import { StatusScreen } from '../shared/ui/status-screen';
import { SiteRenderer } from './site-renderer';
import { resolvePalette, resolveTemplate } from './shared/template-registry';
import { monogramIcon, monogramPng } from '../shared/ui/monogram';

type State =
  | { kind: 'loading' }
  | { kind: 'not-found' }
  | { kind: 'paused' }
  | { kind: 'error' }
  | { kind: 'ready'; site: SiteData };

@Component({
  imports: [SiteRenderer, NotFound, StatusScreen, ReturnBar, RouterLink],
  selector: 'app-public-site-page',
  template: `
    @switch (status()) {
      @case ('ready') {
        <app-site-renderer [site]="site()!" [table]="table()" />
      }
      @case ('not-found') {
        @if (barMode() === 'panel') {
          <app-status-screen kind="notfound" eyebrow="Error 404" title="No encontramos " accent="este sitio"
                             message="Tu sitio está en borrador o no existe. Publícalo desde Configuración para verlo.">
            <a routerLink="/admin" class="btn btn-primary btn-lg">Volver al panel</a>
          </app-status-screen>
        } @else {
          <app-not-found />
        }
      }
      @case ('paused') {
        @if (barMode() === 'panel') {
          <app-status-screen kind="paused" eyebrow="Sitio en pausa" title="Tu sitio está " accent="en pausa"
                             message="Tu plan venció y tus clientes ven este aviso en lugar de tu carta. Tus datos están guardados: renueva y todo vuelve al instante.">
            <a routerLink="/admin/plan" class="btn btn-primary btn-lg" data-paused-renew>Renovar ahora</a>
          </app-status-screen>
        } @else {
          <app-status-screen kind="paused" title="Volvemos " accent="pronto"
                             message="Este local está actualizando su carta digital. Mientras tanto, consulta el menú directamente en el lugar." />
        }
      }
      @case ('error') {
        <app-status-screen kind="error" title="No pudimos cargar el sitio" message="Hubo un problema de conexión. Revisa tu internet e inténtalo de nuevo.">
          <button type="button" (click)="reload()" class="btn btn-primary btn-lg">Reintentar</button>
        </app-status-screen>
      }
      @default {
        <app-status-screen kind="loading" title="Cargando…" />
      }
    }
    @if (barMode(); as mode) {
      @if (status() === 'ready') {
        <div class="h-20" style="background:var(--plum)" aria-hidden="true"></div>
      }
      <app-return-bar [mode]="mode" />
    }
  `,
})
export class PublicSitePage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(SiteApi);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly auth = inject(AuthService);
  private readonly doc = inject(DOCUMENT);
  private readonly attempt = signal(0);
  private tenantIcon: HTMLLinkElement | null = null;
  private replacedIcons: Element[] = [];
  private identityNodes: Element[] = [];
  private identityRemoved: Element[] = [];

  private readonly state = toSignal(
    combineLatest([
      this.route.paramMap.pipe(map(params => params.get('slug') ?? '')),
      toObservable(this.attempt),
    ]).pipe(
      switchMap(([slug]) =>
        this.api.get(slug).pipe(
          map((site): State => ({ kind: 'ready', site })),
          catchError((error: HttpErrorResponse) =>
            of<State>(error.status === 404 ? { kind: 'not-found' } : error.status === 410 ? { kind: 'paused' } : { kind: 'error' })),
          startWith<State>({ kind: 'loading' }),
        ),
      ),
    ),
    { initialValue: { kind: 'loading' } as State },
  );

  protected readonly table = toSignal(
    this.route.queryParamMap.pipe(
      map(params => {
        const value = Number(params.get('mesa'));
        return Number.isInteger(value) && value >= 1 && value <= 500 ? value : null;
      }),
    ),
    { initialValue: null },
  );

  protected readonly ref = toSignal(
    this.route.queryParamMap.pipe(
      map((params): ReturnMode | null => {
        const value = params.get('ref');
        return value === 'plataforma' || value === 'panel' ? value : null;
      }),
    ),
    { initialValue: null },
  );
  protected readonly barMode = computed<ReturnMode | null>(() => {
    const ref = this.ref();
    if (ref === 'panel') {
      return this.auth.state().status === 'authenticated' ? 'panel' : null;
    }
    return ref;
  });
  protected readonly status = computed(() => this.state().kind);
  protected readonly site = computed(() => {
    const state = this.state();
    return state.kind === 'ready' ? state.site : null;
  });

  constructor() {
    const theme = inject(ThemeService);
    theme.setSurface('public');
    inject(DestroyRef).onDestroy(() => theme.setSurface('platform'));
    inject(DestroyRef).onDestroy(() => {
      this.applyIcon(null);
      this.applyIdentity(null, '', '');
    });
    effect(() => {
      if (this.ref() === 'panel') {
        void this.auth.ensureInitialized();
      }
    });
    effect(() => {
      const state = this.state();
      if (state.kind === 'ready') {
        const { site } = state;
        const color = resolvePalette(resolveTemplate(site.template), site.theme).primaryColor;
        this.applyIcon(site.logoUrl ?? monogramIcon(site.name, color));
        this.applyIdentity(site.slug, site.name, color, site.logoUrl);
      } else {
        this.applyIcon(null);
        this.applyIdentity(null, '', '');
      }
      if (state.kind === 'ready') {
        this.title.setTitle(state.site.name);
        this.meta.updateTag({ name: 'description', content: state.site.hero.description ?? state.site.name });
      } else if (state.kind === 'not-found') {
        this.title.setTitle('Sitio no encontrado');
      }
    });
  }

  private applyIcon(url: string | null): void {
    const head = this.doc.head;
    if (this.tenantIcon) {
      this.tenantIcon.remove();
      this.tenantIcon = null;
      this.replacedIcons.forEach(node => head.appendChild(node));
      this.replacedIcons = [];
    }
    if (!url) {
      return;
    }
    this.replacedIcons = Array.from(head.querySelectorAll('link[rel~="icon"]'));
    this.replacedIcons.forEach(node => node.remove());
    const link = this.doc.createElement('link');
    link.rel = 'icon';
    link.href = url;
    head.appendChild(link);
    this.tenantIcon = link;
  }

  private applyIdentity(slug: string | null, name: string, color: string, logoUrl: string | null = null): void {
    const head = this.doc.head;
    this.identityNodes.forEach(node => node.remove());
    this.identityNodes = [];
    this.identityRemoved.forEach(node => head.appendChild(node));
    this.identityRemoved = [];
    if (!slug) {
      return;
    }
    this.identityRemoved = Array.from(head.querySelectorAll('link[rel="apple-touch-icon"], link[rel="manifest"], meta[name="theme-color"]'));
    this.identityRemoved.forEach(node => node.remove());
    const add = (tag: 'link' | 'meta', attrs: Record<string, string>): void => {
      const node = this.doc.createElement(tag);
      Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
      head.appendChild(node);
      this.identityNodes.push(node);
    };
    add('link', { rel: 'manifest', href: `/site-manifest/${encodeURIComponent(slug)}` });
    add('meta', { name: 'theme-color', content: color });
    add('meta', { name: 'apple-mobile-web-app-title', content: name });
    add('meta', { name: 'application-name', content: name });
    add('link', { rel: 'apple-touch-icon', href: logoUrl ?? monogramPng(name, color) });
  }

  protected reload(): void {
    this.attempt.update(value => value + 1);
  }
}
