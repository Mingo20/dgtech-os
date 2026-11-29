/* DGTech OS en Pages (modo avanzado).
   - /api/*  se reenvia al backend real y se le suman las apps nuevas al catalogo.
   - /apps/* se reenvia al worker para servir las aplicaciones instalables.
   - todo lo demas se sirve desde los archivos estaticos del proyecto. */

const ORIGEN = 'https://tienda-v33.domingoguerra688.workers.dev';
const PAGES = 'https://tienda-dgtech.pages.dev';

const APPS_NUEVAS = [
  {
    slug: 'tienda',
    name: 'DGTech Tienda',
    category: 'Comercio',
    developer: 'DGTech',
    tagline: 'Toda la tienda de aplicaciones DGTech en su propia app.',
    description: 'Catalogo completo de aplicaciones DGTech: descubre, instala y actualiza las apps del ecosistema desde un solo lugar. Se instala en Android, iPhone y PC y funciona sin conexion.',
    iconUrl: null,
    iconEmoji: '\u{1F6CD}',
    appUrl: '/tienda/',
    installUrl: '/tienda/?instalar=1',
    previewUrl: '/tienda/',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
    emoji: '\u{1F6CD}',
    downloadUrl: PAGES + '/tienda/',
  },
  {
    slug: 'panel',
    name: 'DGTech Panel',
    category: 'Negocios',
    developer: 'DGTech',
    tagline: 'Administra apps, clientes y licencias desde el telefono.',
    description: 'Panel administrativo de DGTech Store: revisa apps publicadas, clientes, licencias y resumen del negocio. Se instala como aplicacion independiente y funciona sin conexion.',
    iconUrl: null,
    iconEmoji: '\u{1F39B}',
    appUrl: '/panel/',
    installUrl: '/panel/?instalar=1',
    previewUrl: '/panel/',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
    emoji: '\u{1F39B}',
    downloadUrl: PAGES + '/panel/',
  },
];

function json(datos, status = 200) {
  return new Response(JSON.stringify(datos), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

async function pasar(request, ruta) {
  const url = new URL(request.url);
  const cabeceras = new Headers();
  const ct = request.headers.get('content-type');
  if (ct) cabeceras.set('content-type', ct);
  cabeceras.set('accept', request.headers.get('accept') || '*/*');
  const init = { method: request.method, headers: cabeceras, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;
  return fetch(ORIGEN + ruta + url.search, init);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname;

    if (ruta.startsWith('/api/')) {
      const res = await pasar(request, ruta);
      if (request.method !== 'GET') return res;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return res;
      let datos;
      try {
        datos = await res.clone().json();
      } catch (e) {
        return res;
      }

      if (ruta === '/api/apps') {
        const lista = Array.isArray(datos.apps) ? datos.apps : [];
        const hay = new Set(lista.map((a) => a && a.slug));
        for (const app of APPS_NUEVAS) if (!hay.has(app.slug)) lista.push(app);
        return json(Object.assign({}, datos, { apps: lista }));
      }

      if (ruta === '/api/caps') {
        const fila = (app) => ({
          slug: app.slug,
          capabilities: JSON.stringify({ ia: ['chat'], expone: [], requiere: ['offline'] }),
          download_url: app.downloadUrl,
        });
        const slug = url.searchParams.get('slug');
        if (slug) {
          const propia = APPS_NUEVAS.find((a) => a.slug === slug);
          return propia ? json({ data: fila(propia) }) : res;
        }
        const base = Array.isArray(datos.data) ? datos.data : (datos.data ? [datos.data] : []);
        const hay = new Set(base.map((x) => x && x.slug));
        for (const app of APPS_NUEVAS) if (!hay.has(app.slug)) base.push(fila(app));
        return json(Object.assign({}, datos, { data: base }));
      }

      return res;
    }

    if (ruta.startsWith('/apps/')) {
      const res = await pasar(request, ruta);
      const cabeceras = new Headers(res.headers);
      cabeceras.delete('content-security-policy');
      return new Response(res.body, { status: res.status, headers: cabeceras });
    }

    return env.ASSETS.fetch(request);
  },
};
