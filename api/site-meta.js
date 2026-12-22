const BACKEND = process.env.BACKEND_ORIGIN || 'https://cafeteriaback-production-a155.up.railway.app';
const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
const PRIMARY = { nocturna: '#C79A5B', fresca: '#2340E0', editorial: '#34503A' };
const BACKGROUND = { nocturna: '#17101C', fresca: '#F6F9FF', editorial: '#ECEAE5' };
const LEGACY_PRIMARY = ['#e4572e', '#ff5c39'];
const HEX = /^#[0-9a-f]{6}$/i;
const PUBLIC_HOST = process.env.PUBLIC_HOST || process.env.VERCEL_PROJECT_PRODUCTION_URL;
const ALLOWED_HOSTS = new Set([PUBLIC_HOST, process.env.VERCEL_URL].filter(Boolean).map(host => host.toLowerCase()));

const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const first = value => (Array.isArray(value) ? value[0] : value);

async function loadSite(slug) {
  try {
    const response = await fetch(`${BACKEND}/api/v1/public/sites/${encodeURIComponent(slug)}`, { headers: { accept: 'application/json' } });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function primaryOf(site) {
  const custom = site.theme && site.theme.primaryColor;
  const template = site.template;
  if (template && PRIMARY[template] && (!custom || LEGACY_PRIMARY.includes(String(custom).toLowerCase()))) {
    return PRIMARY[template];
  }
  return HEX.test(custom || '') ? custom : '#FF5C39';
}

function backgroundOf(site) {
  const custom = site.theme && site.theme.backgroundColor;
  if (site.template && BACKGROUND[site.template] && (!custom || custom.toLowerCase() === '#fff6ec')) return BACKGROUND[site.template];
  return HEX.test(custom || '') ? custom : '#FFF6EC';
}

function absolute(origin, url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : origin + (url.startsWith('/') ? url : '/' + url);
}

function monogramSvg(name, color) {
  const letter = Array.from(name.trim()).find(char => /\p{L}|\p{N}/u.test(char)) || '?';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${color}"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="Georgia,serif" font-size="38" font-weight="700" fill="#fff">${esc(letter.toUpperCase())}</text></svg>`;
}

async function fallbackPage(res, origin) {
  const response = await fetch(`${origin}/index.html`, { redirect: 'manual' });
  if (!response.ok) {
    return res.status(502).send('');
  }
  res.status(200).setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, s-maxage=60');
  res.send(await response.text());
}

module.exports = async function handler(req, res) {
  const slug = String(first(req.query.slug) || '').toLowerCase();
  const kind = first(req.query.kind) || 'page';
  const requested = String(first(req.headers['x-forwarded-host']) || req.headers.host || '').toLowerCase();
  const host = ALLOWED_HOSTS.has(requested) ? requested : PUBLIC_HOST;
  if (!host) {
    return res.status(500).send('');
  }
  const origin = `https://${host}`;

  if (!SLUG.test(slug)) {
    if (kind === 'page') return fallbackPage(res, origin);
    return res.status(404).send('');
  }
  const site = await loadSite(slug);
  if (!site || !site.name) {
    if (kind === 'page') return fallbackPage(res, origin);
    res.status(404).setHeader('cache-control', 'public, s-maxage=60');
    return res.send('');
  }

  const color = primaryOf(site);

  if (kind === 'icon') {
    res.setHeader('content-type', 'image/svg+xml');
    res.setHeader('cache-control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).send(monogramSvg(site.name, color));
  }

  if (kind === 'manifest') {
    const logo = absolute(origin, site.logoUrl);
    const icons = logo
      ? [
          { src: logo, sizes: '192x192', purpose: 'any' },
          { src: logo, sizes: '512x512', purpose: 'any' },
        ]
      : [{ src: `/site-icon/${slug}`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }];
    res.setHeader('content-type', 'application/manifest+json; charset=utf-8');
    res.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(
      JSON.stringify({
        name: site.name,
        short_name: Array.from(site.name).slice(0, 12).join(''),
        description: site.hero && site.hero.description ? site.hero.description : site.name,
        start_url: `/${slug}`,
        scope: `/${slug}`,
        display: 'standalone',
        theme_color: color,
        background_color: backgroundOf(site),
        lang: 'es',
        icons,
      }),
    );
  }

  const description = (site.hero && site.hero.description) || site.tagline || site.descriptor || site.name;
  const image = absolute(origin, (site.hero && site.hero.imageUrl) || site.logoUrl);
  const url = `${origin}/${slug}`;
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<title>${esc(site.name)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(site.name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
${image ? `<meta property="og:image" content="${esc(image)}">\n<meta name="twitter:image" content="${esc(image)}">` : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(site.name)}">
<meta name="theme-color" content="${esc(color)}">
<link rel="canonical" href="${esc(url)}">
<link rel="icon" href="${esc(site.logoUrl ? absolute(origin, site.logoUrl) : `${origin}/site-icon/${slug}`)}">
</head><body><h1>${esc(site.name)}</h1><p>${esc(description)}</p></body></html>`;
  res.status(200).setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, s-maxage=300, stale-while-revalidate=600');
  return res.send(html);
};
