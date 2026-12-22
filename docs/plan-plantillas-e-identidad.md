# Plan: plantillas premium para la página pública + identidad del negocio

## Context
Hoy todos los negocios usan un único diseño (`public-site`, el de Bar La Terraza). Objetivo: 3 plantillas nuevas, de nivel premium (paleta, tipografía y composición propias), elegibles por el negocio, y que reflejen fielmente los datos del panel de administración igual que la demo actual. Después, que la identidad visible (pestaña, favicon, vista previa al compartir, pantalla de inicio) use el nombre/ícono del negocio y no el de Deliora.

Decisiones del usuario: las plantillas se crean primero y como código real (no prototipos desechables), con las skills de diseño (`frontend-design`, `ui-ux-pro-max`); enfoque B (un componente por plantilla, lógica compartida, carga diferida); identidad = todo.

Repos: frontend `D:\DANILO\Cafeterias\BAR-LA-TERRAZA` (Angular 22, Tailwind 3), backend `D:\DANILO\Cafeterias\cafeteria\cafeteria` (Spring Boot, Flyway V13). Hosting: Vercel (CSP estricta, `font-src 'self'`).

## Contrato de datos (lo que cada plantilla DEBE mostrar)
Todas consumen el mismo `SiteData` (`src/app/core/site.models.ts`), igual que `PublicSite`. Mapa campo → sección, para que lo que se carga en el panel aparezca siempre:
- `name`, `descriptor`, `logoUrl` → marca en nav, footer y copyright (`displayName`).
- `tagline`, `hero.title|description|caption|imageUrl` + fotos de ítems (`heroCards`) → portada. Título con `titleParts` (saltos de línea/énfasis).
- `marquee[]` → cinta/ticker (solo si hay).
- `about.title|text|imageUrls[]`, `stats[≤3]` → "Nosotros" (solo si `showAbout`).
- `categories[].items[]` (name, description, price, tag, imageUrl, ingredients) → carta con pestañas/categorías; solo categorías con ítems; `formatPrice` por `currency/locale`; estado vacío "carta en preparación".
- `coupons[]` → sección Cupones (solo si hay).
- `spaces[]` (con `bookable` → "Reservar aquí") y `gallery[]` (lightbox) → "Ambiente".
- `reservationsEnabled`, `reservation.areas|partySizes`, `table` (?mesa=) → reservas por WhatsApp (mismo modal compartido).
- `contact.*`, `footerText` → pie, WhatsApp flotante.
- `theme.*` (primary/accent + 7 colores + fuente): cada plantilla los consume como variables con **fallback a su propia paleta cuando son null**.
- Ids de sección obligatorios (`#inicio #nosotros #menu #cupones #galeria #reservas #contacto`): los usa `PREVIEW_SELECTORS` (`admin/setup/preview-site.ts`) y la vista previa en vivo.
- Todo campo opcional vacío debe degradar bien (sin huecos ni secciones rotas): se verifica con datos mínimos y con la demo (`seed/DemoSiteBuilder.java`).

## Dirección de diseño (revisada contra los clichés: crema+terracota, negro+acento ácido, tarjetas SaaS idénticas, eyebrows en mayúsculas)
**1. Nocturna** — coctelería / bar de autor.
- Paleta: berenjena tinta `#17101C`, bronce `#C79A5B`, hueso `#EFE6D8`, vino `#7B2142`, humo `#2A1E31`.
- Tipos: Bodoni Moda (display, itálica de alto contraste) + Jost (texto). Títulos grandes que se solapan con la foto.
- Composición: portada a pantalla completa con foto oscurecida y título anclado abajo-izquierda; carta tipo "carta de barra": riel de categorías pegajoso a la izquierda, líneas con puntos guía y precio a la derecha, foto solo al pasar el cursor/tocar. Un solo gesto memorable: el título gigante que cruza la foto.
- Movimiento: una sola secuencia de entrada en portada; luz tenue que sigue al cursor en escritorio (respeta `prefers-reduced-motion`).

**2. Fresca** — café / brunch / jugos.
- Paleta: lima `#D5F25B`, cobalto `#2340E0`, cielo `#E7EFFF`, tinta azul `#0F1633`, rosa sandía `#FF7C93`.
- Tipos: Bricolage Grotesque (display con carácter, ancho variable) + DM Sans.
- Composición: "bento" asimétrico en la portada con recortes de foto en formas distintas (arco, píldora, círculo); carta en mosaico donde el tamaño de cada tarjeta varía según tenga foto o destacado; chips de categoría; etiquetas tipo sello. Radios distintos según jerarquía, no uno solo.
- Memorable: el nombre del negocio enorme con una ventana de foto dentro de las letras.

**3. Editorial** — bistró / cocina de autor.
- Paleta: hueso gris `#ECEAE5`, carbón `#1C1C1A`, verde olivo `#34503A`, albaricoque `#F0B27A` (solo resaltados), blanco puro.
- Tipos: Instrument Serif (display) + Instrument Sans.
- Composición: grilla asimétrica de 12 columnas, fotos a sangre alternadas con texto grande; carta en dos columnas tipográficas con alineación de precios y ingredientes en cursiva; nada de tarjetas. Contenido alineado a la izquierda, sin numeración falsa.
- Memorable: una cifra/frase de "Nosotros" a escala enorme usando `stats`.

Piso de calidad en las 3: móvil primero, foco visible, `prefers-reduced-motion`, contraste con `readableOn()` (`shared/site-format.ts`), `loading="lazy"` en imágenes, fuentes autoalojadas.

## Orden de trabajo (cambiado: plantillas primero)
### Fase 1 — Base compartida (frontend, specs actuales en verde)
- Extraer de `public-site/public-site.ts` a piezas reutilizables: modal de reserva, lightbox, `whatsappUrl`, `priceFormatter`, `computed` de categorías/hero/marquee/about/ambiente. Reusar `shared/site-format.ts`, `core/site-branding.ts`, `shared/ui/brand-mark.ts`.
- `PublicSite` actual queda como plantilla `terraza` (sin cambios visuales).
- `SiteData.template` (`'terraza'|'nocturna'|'fresca'|'editorial'`, opcional → `terraza`) en `site.models.ts`. `PublicSitePage` y `PreviewFramePage` eligen componente con `@switch` + `@defer` (solo se descarga la plantilla usada).
- Fuentes: instalar `@fontsource-variable/*` (bodoni-moda, jost, bricolage-grotesque, dm-sans, instrument-sans) y `@fontsource/instrument-serif`; `@font-face` por plantilla cargado en su CSS (CSP `font-src 'self'`). Añadir opción "Fuente de la plantilla" en `BRAND_FONT_OPTIONS`.
- Paletas por plantilla (`TEMPLATE_DEFAULTS`) y cambio en `site-form.ts`/`toPayload`: enviar `null` en colores no personalizados.

### Fase 2 — Las 3 plantillas (real, no prototipo)
- Componentes standalone `public-site-nocturna|fresca|editorial` (signals, `@if/@for/@switch`), cada uno con su CSS.
- Verificación visual con la demo y con datos mínimos en `/admin/preview` y `/:slug`; capturas de pantalla en móvil y escritorio para autocrítica antes de dar por buena cada una.
- Specs por plantilla: renderiza todos los campos del contrato, oculta secciones vacías, ids de sección presentes, reserva abre WhatsApp con el mensaje correcto, lightbox, cupones.

### Fase 3 — Backend + selector
- Migración `V14__site_template.sql`: `tenants.template VARCHAR(20) NOT NULL DEFAULT 'terraza'` + CHECK.
- `Tenant.java`, `SiteDtos.java` (Request/Response), `SiteService.java` (`update`, `respond`, `differs()` ~línea 320), `PublicSiteDtos.java` + `PublicSiteService.java`.
- Selector con miniaturas en el paso "Tu marca" (`admin/setup/step-forms.ts` `StepBrandForm`), `buildPreviewSite` incluye `template`; vista previa en vivo ya funciona por `SiteData`. Opción "usar paleta de la plantilla" al cambiar.
- Seeder demo: una demo por plantilla. Gate por plan (`plan/Entitlements.java`): por defecto todas libres.
- Tests backend: ida y vuelta, valor inválido → 400, JSON viejo válido, migración con default `terraza`.

### Fase 4 — Identidad del negocio
1. Pestaña: quitar el título fijo de Deliora para rutas de negocio; título `"{nombre}"`.
2. Favicon: monograma SVG (inicial + `primaryColor`) como `data:` URI si no hay logo; ajustar `applyIcon` y `DEFAULT_LOGO` en `brand-mark.ts`.
3. Vista previa al compartir: función de borde en Vercel para `/:slug` que, ante rastreadores, devuelve el HTML con `og:title|description|image` y `<title>` del negocio; manejar 404/410 sin filtrar datos; ajustar `vercel.json` y caché.
4. Pantalla de inicio: `manifest.webmanifest` dinámico por negocio (nombre, `start_url`, `theme_color`, íconos de logo o monograma) + `<link rel="manifest">` y `apple-touch-icon`.

## Casos límite
Negocios existentes (default `terraza`), sin logo / fotos / categorías / cupones, nombres largos o con emojis, textos muy largos en carta, precios con decimales, sitio no publicado o pausado (404/410), cambio de plantilla con cambios sin guardar, plan vencido, iframe de vista previa, `?mesa=N`, accesibilidad y rendimiento de imágenes.

## Verificación
- Frontend: `npm test`, `npm run build` (tamaño de chunks por plantilla), `npm start` y revisión visual en móvil/escritorio con demo y datos mínimos, alternando plantillas en `/admin/setup`.
- Backend: `./mvnw test`.
- Identidad: pestaña/favicon con y sin logo; `curl -A "facebookexternalhit/1.1"` y depurador de Facebook/WhatsApp contra la preview de Vercel; instalar en pantalla de inicio (Android/iOS).
