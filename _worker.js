/* DGTech OS en Pages (modo avanzado).
   - /api/*  se reenvia al backend real; el catalogo se ajusta aqui (altas y bajas).
   - /apps/* se reenvia al worker para servir las aplicaciones instalables.
   - todo lo demas se sirve desde los archivos estaticos del proyecto. */

const ORIGEN = 'https://tienda-v33.domingoguerra688.workers.dev';
const PAGES = 'https://os-dgtech.pages.dev';

/* Fuera del catalogo: la tienda y el panel ya no se reparten como apps sueltas
   y estas dos se retiraron por decision del dueno. */
const FUERA = ['planmariposa', 'claseinteractiva'];

/* Fichas propias de esta capa. */
const PROPIAS = [
  {
    slug: 'integraciones',
    name: 'Centro de integraciones',
    category: 'Sistema',
    developer: 'Domingo.tech',
    tagline: 'Las conexiones entre tus aplicaciones, bajo tu control.',
    description: 'Centro de integraciones de Domingo.tech OS: muestra las aplicaciones conectadas, las capacidades que ofrece cada una, los permisos que has autorizado, las automatizaciones de Flow y el historial de acciones entre aplicaciones.',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
    iconUrl: '/icons/integraciones.png',
    appUrl: '/integraciones/',
    installUrl: '/integraciones/',
    previewUrl: '/integraciones/',
    downloadUrl: '/integraciones/',
  },
  {
    slug: 'calendario',
    name: 'Calendario',
    category: 'Sistema',
    developer: 'Domingo.tech',
    tagline: 'El centro de organizacion temporal del sistema.',
    description: 'Servicio central de Calendario: reune los compromisos de todas las aplicaciones, la agenda del dia, los recordatorios y detecta choques de horario. Funciona como aplicacion independiente y comparte los eventos con el resto del sistema.',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
    iconUrl: '/icons/calendario.png',
    appUrl: 'https://dgtech-calendario.pages.dev/',
    installUrl: 'https://dgtech-calendario.pages.dev/?instalar=1',
    previewUrl: 'https://dgtech-calendario.pages.dev/',
    downloadUrl: 'https://dgtech-calendario.pages.dev/',
  },
  {
    slug: 'mapa',
    name: 'Mapa',
    category: 'Sistema',
    developer: 'Domingo.tech',
    tagline: 'Tu contexto geografico dentro del sistema.',
    description: 'Servicio central de Ubicacion: guarda tus lugares, calcula la distancia real a tus compromisos y te avisa cuando estas cerca de una reunion. Funciona como aplicacion independiente.',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
    iconUrl: '/icons/mapa.png',
    appUrl: 'https://dgtech-mapa.pages.dev/',
    installUrl: 'https://dgtech-mapa.pages.dev/?instalar=1',
    previewUrl: 'https://dgtech-mapa.pages.dev/',
    downloadUrl: 'https://dgtech-mapa.pages.dev/',
  },
  {
    slug: 'pedipos',
    iconUrl: '/icons/pedipos.png',
    appUrl: 'https://pedipos.pages.dev/',
    installUrl: 'https://pedipos.pages.dev/?instalar=1',
    previewUrl: 'https://pedipos.pages.dev/',
    downloadUrl: 'https://pedipos.pages.dev/',
  },
  {
    slug: 'planapp',
    name: 'PlanApp',
    category: 'Educación',
    developer: 'DGTech',
    tagline: 'Panel docente: planificación, asistencia y boletines.',
    description: 'PlanApp reune la planificacion mensual, la asistencia, las calificaciones y los boletines del docente en un solo panel, alineado al curriculo oficial del Ministerio de Educacion. Se instala y funciona como aplicacion independiente.',
    iconUrl: '/icons/planapp.png',
    iconEmoji: '🎓',
    emoji: '🎓',
    appUrl: 'https://mingo20.github.io/colegio-reformado-esperanza/plan-docente-inicial.html',
    installUrl: 'https://mingo20.github.io/colegio-reformado-esperanza/plan-docente-inicial.html',
    previewUrl: 'https://mingo20.github.io/colegio-reformado-esperanza/plan-docente-inicial.html',
    downloadUrl: 'https://mingo20.github.io/colegio-reformado-esperanza/plan-docente-inicial.html',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
  },
  {
    slug: 'firmabal',
    name: 'FirmAbal',
    category: 'Gestión',
    developer: 'DGTech',
    tagline: 'Captura territorial de afiliaciones con lectura de cédula.',
    description: 'FirmAbal digitaliza la captura de afiliaciones en campo: lee la cedula, valida los datos y guarda cada registro aunque no haya internet, para sincronizarlo despues. Funciona como aplicacion instalable en el telefono o la tableta.',
    iconUrl: '/icons/firmabal.png',
    iconEmoji: '✍️',
    emoji: '✍️',
    appUrl: 'https://mingo20.github.io/firmabal-pwa/',
    installUrl: 'https://mingo20.github.io/firmabal-pwa/',
    previewUrl: 'https://mingo20.github.io/firmabal-pwa/',
    downloadUrl: 'https://mingo20.github.io/firmabal-pwa/',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
  },
  {
    slug: 'archivos',
    name: 'Archivos',
    category: 'Sistema',
    developer: 'DGTech',
    tagline: 'Tus archivos de Puter, dentro del sistema.',
    description: 'Explorador de archivos de Domingo.tech OS conectado a tu cuenta de Puter: navega, sube, descarga, renombra, mueve y elimina archivos reales, y consulta lo que ocupa tu almacenamiento.',
    iconUrl: '/icons/archivos.png',
    iconEmoji: '🗂',
    emoji: '🗂',
    appUrl: 'https://dgtech-archivos.pages.dev/',
    installUrl: 'https://dgtech-archivos.pages.dev/?instalar=1',
    previewUrl: 'https://dgtech-archivos.pages.dev/',
    downloadUrl: PAGES + '/archivos/',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: true,
    status: 'approved',
    available: true,
  },
  {
    slug: 'tienda',
    name: 'DGTech Tienda',
    category: 'Comercio',
    developer: 'DGTech',
    tagline: 'Toda la tienda de aplicaciones DGTech en su propia app.',
    description: 'Catalogo completo de aplicaciones DGTech: descubre, instala y actualiza las apps del ecosistema desde un solo lugar. Se instala en Android, iPhone y PC y funciona sin conexion.',
    iconUrl: '/icons/tienda.png',
    iconEmoji: '🛍',
    emoji: '🛍',
    appUrl: 'https://dgtech-tienda.pages.dev/',
    installUrl: 'https://dgtech-tienda.pages.dev/?instalar=1',
    previewUrl: 'https://dgtech-tienda.pages.dev/',
    downloadUrl: 'https://dgtech-tienda.pages.dev/',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: false,
    status: 'approved',
    available: true,
  },
  {
    slug: 'panel',
    name: 'DGTech Panel',
    category: 'Gestión',
    developer: 'DGTech',
    tagline: 'Administra apps, clientes y licencias desde el telefono.',
    description: 'Panel administrativo de DGTech Store: revisa apps publicadas, clientes, licencias y resumen del negocio. Se instala como aplicacion independiente y funciona sin conexion.',
    iconUrl: '/icons/panel.png',
    iconEmoji: '🎛',
    emoji: '🎛',
    appUrl: 'https://dgtech-panel.pages.dev/',
    installUrl: 'https://dgtech-panel.pages.dev/?instalar=1',
    previewUrl: 'https://dgtech-panel.pages.dev/',
    downloadUrl: 'https://dgtech-panel.pages.dev/',
    platforms: ['Android', 'iOS', 'PC'],
    verified: true,
    installs: 0,
    rating: 0,
    ratingCount: 0,
    featured: false,
    status: 'approved',
    available: true,
  },
];

function ficha(app) {
  return Object.assign({
    slug: app.slug,
    name: app.name,
    category: app.category || 'Aplicaciones',
    developer: 'DGTech',
    tagline: app.tagline || '',
    description: app.description || '',
    iconUrl: app.iconUrl || null,
    iconEmoji: app.iconEmoji || '📦',
    emoji: app.emoji || '📦',
    appUrl: app.appUrl,
    installUrl: app.installUrl || app.appUrl,
    previewUrl: app.previewUrl || app.appUrl,
    downloadUrl: app.downloadUrl || app.appUrl,
    platforms: app.platforms || ['Android', 'iOS', 'PC'],
    verified: app.verified !== false,
    installs: app.installs || 0,
    rating: app.rating || 0,
    ratingCount: app.ratingCount || 0,
    featured: !!app.featured,
    status: app.status || 'approved',
    available: true,
  }, {});
}

/* Mezcla el catalogo del backend con las fichas propias. */
function catalogo(base) {
  const lista = (Array.isArray(base) ? base : [])
    .filter((a) => a && a.slug && FUERA.indexOf(a.slug) === -1)
    .map((a) => {
      const p = PROPIAS.find((x) => x.slug === a.slug);
      return p ? Object.assign({}, a, p) : a;
    });
  const hay = new Set(lista.map((a) => a.slug));
  for (const app of PROPIAS) if (!hay.has(app.slug)) lista.push(ficha(app));
  return lista;
}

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


    /* Tienda y Panel viven en su propio dominio: aqui solo se redirige. */
    if (ruta === '/tienda' || ruta === '/tienda/' || ruta.startsWith('/tienda/#')) {
      return Response.redirect('https://dgtech-tienda.pages.dev/' + (url.hash || ''), 302);
    }
    if (ruta === '/panel' || ruta === '/panel/' || ruta.startsWith('/panel/#')) {
      return Response.redirect('https://dgtech-panel.pages.dev/#/admin', 302);
    }
    if (ruta === '/archivos' || ruta === '/archivos/') {
      return Response.redirect('https://dgtech-archivos.pages.dev/', 302);
    }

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
        return json(Object.assign({}, datos, { apps: catalogo(datos.apps) }));
      }

      if (ruta === '/api/caps') {
        const fila = (app) => ({
          slug: app.slug,
          capabilities: JSON.stringify({ ia: ['chat'], expone: [], requiere: ['offline'] }),
          download_url: app.downloadUrl || app.appUrl,
        });
        const slug = url.searchParams.get('slug');
        if (slug) {
          const propia = PROPIAS.find((a) => a.slug === slug);
          return propia ? json({ data: fila(propia) }) : res;
        }
        const base = Array.isArray(datos.data) ? datos.data : (datos.data ? [datos.data] : []);
        const hay = new Set(base.map((x) => x && x.slug));
        for (const app of PROPIAS) if (!hay.has(app.slug)) base.push(fila(app));
        return json(Object.assign({}, datos, { data: base.filter((x) => x && FUERA.indexOf(x.slug) === -1) }));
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

