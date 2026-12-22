# Plan: rediseño premium de las 3 plantillas + página /demos con una demo por diseño

## Context
Las 3 plantillas nuevas (Nocturna, Fresca, Editorial) ya funcionan y están conectadas al panel, pero el usuario las ve "muy básicas y feas". Quiere: (1) elevarlas a nivel premium, responsivas y con estilos profesionales, y (2) poder usarlas como demo: al pulsar "Ver un ejemplo" en la home, elegir qué diseño ver (página `/demos` con 4 tarjetas). Se trabaja sin commitear hasta que el usuario lo pida (memoria `no-commit-sin-pedido`).

Estado actual: plantillas en `BAR-LA-TERRAZA/src/app/public-site/{nocturna,fresca,editorial}/` (cada una .ts/.html/.css) sobre `shared/site-template.ts`; registro en `shared/template-registry.ts`; fuentes autoalojadas en `src/styles/template-fonts.css`. Demo única: `DemoSiteSeeder` (slug `la-terraza`) + `DemoSiteBuilder` en el backend (`cafeteria/cafeteria/.../seed/`), home enlaza a `/la-terraza?ref=plataforma` (`home/home.page.ts:46`). Ruta `:slug` es la última en `app.routes.ts`.

## Parte A — Rediseño de las 3 plantillas (el grueso)
Método (el fallo anterior fue dar por buenas las plantillas tras pocas capturas): ciclo diseño → captura → crítica → ajuste, hasta superar una lista de calidad.
1. **Preparar banco de pruebas** (fuera del proyecto, en scratchpad): recrear mock API + script puppeteer-core; datos: demo completa, datos mínimos (sin fotos, sin cupones, carta corta) y datos extremos (nombres/textos largos). Capturas a 360, 390, 768, 1024 y 1440 px.
2. **Invocar las skills** `frontend-design` y `ui-ux-pro-max` al inicio y escribir por plantilla un mini plan de tokens (color, tipografía, layout, "un gesto memorable"), revisado contra clichés antes de codificar.
3. **Rediseño por plantilla** (mismos ids/hooks/contrato de datos; solo cambia presentación):
   - Jerarquía y escala tipográfica más audaces (títulos fluidos con `clamp`, pesos/espaciado intencionales, medidas de línea < 70 caracteres).
   - Tratamiento de imágenes premium: relaciones de aspecto fijas, `object-fit`, máscaras/recortes propios, superposiciones y grano sutil; marcos y sombras con criterio, no uniformes.
   - Ritmo vertical y espaciado consistentes (escala de 8px), secciones con fondos/transiciones distintas, divisores con intención.
   - Una sola secuencia de entrada en la portada + microinteracciones en hover/focus (respetando `prefers-reduced-motion`); eliminar animaciones genéricas por sección.
   - Carta como pieza central: variantes de tarjeta/lista con foto y sin foto, etiquetas, precios alineados, ingredientes.
   - **Degradación sin fotos**: portada tipográfica con formas/color de la plantilla, carta sin imágenes bien compuesta, galería/espacios que se ocultan limpiamente. (Cubre el caso de negocios reales con pocos datos.)
   - Navegación móvil cuidada (menú, CTA de reservar visible), áreas táctiles ≥ 44px, foco visible, contraste AA con `bestOn()`.
4. **Lista de calidad por plantilla** antes de darla por terminada: portada impactante en móvil y escritorio, sin desbordes horizontales en 360px, sin huecos con datos mínimos, texto legible sobre foto, jerarquía clara en cada sección, footer completo.
5. Presupuesto de CSS (`angular.json` anyComponentStyle ya 18/20 kB): si el rediseño lo supera, extraer partes comunes a `src/styles/` o subir el límite justificado.

Archivos principales: `public-site/nocturna|fresca|editorial/*.{html,css,ts}`; `shared/template-registry.ts` (paletas) si cambian colores; `src/styles/template-fonts.css` si cambian fuentes (instalar con `@fontsource*`, `font-src 'self'`). Reusar `SiteTemplateBase`, `ReservationDialog`, `SiteLightbox`, `bestOn`, `RevealDirective`, `CountUpDirective`.

## Parte B — Demos por diseño
- **Backend**: sembrar 3 demos adicionales reutilizando `DemoSiteBuilder` (parametrizar nombre, descriptor, textos y carta según el estilo: coctelería para Nocturna, café/brunch para Fresca, bistró para Editorial) con `tenant.setTemplate(...)`; slugs `demo-nocturna`, `demo-fresca`, `demo-editorial`; `la-terraza` queda como demo Terraza. Ampliar `DemoSiteSeeder` (idempotente, respeta si ya hay dueño) y su test. Verificar lista de slugs reservados para que `demos` no sea un slug de negocio.
- **Frontend**: nueva ruta `demos` (antes de `:slug`) → `public-site/demos.page.ts` (standalone, signals, `@for`): 4 tarjetas con nombre, descripción (`TEMPLATES[id].tagline`), miniatura de paleta/mini-maqueta y botón "Ver demo" → `/<slug-demo>?ref=plataforma`. `home/home.page.ts:46` pasa a `routerLink="/demos"`. En la demo, la `ReturnBar` ofrece volver y "Ver otros diseños" (`shared/ui/return-bar`, modo `plataforma`).
- Specs: DemosPage (4 tarjetas, enlaces), home (CTA a /demos), seeder backend (4 demos con su plantilla).

## Verificación
- Capturas antes/después en las 5 anchuras por plantilla, con demo completa y con datos mínimos; revisarlas yo mismo y mostrarlas al usuario para validar el estilo antes de pasar a la siguiente plantilla.
- `npx ng test --watch=false`, `npx ng build` (tamaños de chunks), `./mvnw test` (al menos seeder y site tests).
- Recorrido manual: Home → "Ver un ejemplo" → /demos → cada demo → volver; panel → cambiar plantilla → vista previa.
- Procesos de prueba que lance (mock, ng serve) se detienen al terminar. Sin commit/push hasta que el usuario lo pida.
