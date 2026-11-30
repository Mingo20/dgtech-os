/* Archivos · Domingo.tech OS
   Explorador real sobre el almacenamiento de Puter. Nada se simula: cada acción
   llama a la API de Puter y se refleja al volver a leer. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  var RAIZ = '~';
  var PAPELERA = '~/Papelera';

  var S = {
    ruta: RAIZ,
    vista: localStorage.getItem('dg.archivos.vista') || 'grid',
    orden: 'nombre',
    dir: 1,
    q: '',
    seccion: 'unidad',
    items: [],
    favoritos: JSON.parse(localStorage.getItem('dg.archivos.fav') || '[]'),
    corte: null,
    copia: null,
    cargando: false,
    uso: null
  };

  function toast(t) {
    var x = $('#toast'); x.textContent = t; x.classList.add('on');
    clearTimeout(x._t); x._t = setTimeout(function () { x.classList.remove('on'); }, 2400);
  }

  /* ---------------- Puter ---------------- */
  function puterListo() { return !!(window.puter && window.puter.fs); }
  function firmado() { try { return !!(window.puter && puter.auth.isSignedIn()); } catch (e) { return false; } }

  function iniciarSesion() {
    if (!puterListo()) { toast('Puter no cargó. Revisa tu conexión.'); return; }
    $('#btnLogin').disabled = true;
    $('#btnLogin').textContent = 'Abriendo Puter…';
    puter.auth.signIn().then(function () { arrancar(); }).catch(function () {
      $('#btnLogin').disabled = false;
      $('#btnLogin').textContent = 'Iniciar sesión con Puter';
      toast('No se completó la conexión');
    });
  }

  function leerCarpeta(ruta) {
    return puter.fs.readdir(ruta).then(function (lista) {
      return (lista || []).map(function (f) {
        var nombre = f.name || (f.path || '').split('/').pop();
        return {
          nombre: nombre,
          ruta: f.path || (ruta === '~' ? '~/' + nombre : ruta + '/' + nombre),
          dir: !!f.is_dir,
          tam: f.size || 0,
          mod: f.modified || f.updated || null,
          tipo: f.is_dir ? 'Carpeta' : tipoDe(nombre)
        };
      });
    });
  }

  var EXT = {
    img: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'heic', 'avif'],
    doc: ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'md', 'csv', 'xls', 'xlsx', 'ppt', 'pptx', 'json'],
    vid: ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v'],
    aud: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac']
  };
  function ext(n) { var p = String(n).split('.'); return p.length > 1 ? p.pop().toLowerCase() : ''; }
  function grupo(n) {
    var e = ext(n);
    for (var k in EXT) if (EXT[k].indexOf(e) > -1) return k;
    return 'otro';
  }
  function tipoDe(n) {
    var g = grupo(n), e = ext(n).toUpperCase();
    return ({ img: 'Imagen', doc: 'Documento', vid: 'Vídeo', aud: 'Audio', otro: 'Archivo' })[g] + (e ? ' · ' + e : '');
  }
  function peso(n) {
    if (!n) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  function fecha(d) {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' }); } catch (e) { return '—'; }
  }

  /* ---------------- navegación ---------------- */
  var SECCIONES = [
    { id: 'unidad', n: 'Mi unidad', ruta: RAIZ, ico: 'M3 7.5A2.5 2.5 0 015.5 5h4l2 2h7A2.5 2.5 0 0121 9.5v7A2.5 2.5 0 0118.5 19h-13A2.5 2.5 0 013 16.5z' },
    { id: 'recientes', n: 'Recientes', ico: 'M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'favoritos', n: 'Favoritos', ico: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z' },
    { id: 'imagenes', n: 'Imágenes', ico: 'M4 5h16v14H4zM8.5 11a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2zM4 16l5-4 4 3 3-2 4 3' },
    { id: 'documentos', n: 'Documentos', ico: 'M7 3h7l4 4v14H7zM14 3v4h4' },
    { id: 'videos', n: 'Vídeos', ico: 'M3 6h13v12H3zM16 10l5-3v10l-5-3z' },
    { id: 'audio', n: 'Audio', ico: 'M9 18V6l10-2v12M9 18a3 3 0 11-3-3 3 3 0 013 3zm10-2a3 3 0 11-3-3 3 3 0 013 3z' },
    { id: 'descargas', n: 'Descargas', ruta: '~/Downloads', ico: 'M12 4v10m0 0l4-4m-4 4l-4-4M4 19h16' },
    { id: 'papelera', n: 'Papelera', ruta: PAPELERA, ico: 'M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13' }
  ];

  function pintarNav() {
    var n = $('#nav'); n.innerHTML = '';
    SECCIONES.forEach(function (s, i) {
      var b = el('button', S.seccion === s.id ? 'on' : '');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + s.ico + '"/></svg><span>' + s.n + '</span>';
      b.onclick = function () { ir(s.id); };
      n.appendChild(b);
      if (s.id === 'favoritos') n.appendChild(el('div', 'sep'));
    });
  }

  function ir(id) {
    S.seccion = id;
    S.q = ''; $('#q').value = '';
    var s = SECCIONES.filter(function (x) { return x.id === id; })[0];
    if (s && s.ruta) S.ruta = s.ruta;
    pintarNav();
    cargar();
  }

  function abrir(ruta) {
    S.ruta = ruta; S.seccion = 'unidad'; S.q = ''; $('#q').value = '';
    pintarNav(); cargar();
  }

  /* ---------------- carga ---------------- */
  function cargar() {
    if (!firmado()) { $('#login').hidden = false; $('#app').hidden = true; return; }
    $('#login').hidden = true; $('#app').hidden = false;
    S.cargando = true; pintar();

    var sec = S.seccion;
    if (sec === 'recientes' || sec === 'favoritos' || sec === 'imagenes' || sec === 'documentos' || sec === 'videos' || sec === 'audio') {
      escanear().then(function (todos) {
        S.items = filtrar(todos, sec);
        S.cargando = false; pintar();
      }).catch(function (e) { S.cargando = false; error(e); });
      return;
    }

    leerCarpeta(S.ruta).then(function (items) {
      S.items = items;
      S.cargando = false;
      pintar();
      if (sec === 'unidad') calcularUso();
    }).catch(function (e) {
      S.cargando = false;
      if (String(e && e.message || e).indexOf('404') > -1) {
        S.items = [];
        pintar();
        return;
      }
      error(e);
    });
  }

  function error(e) {
    $('#body').innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg><b>No se pudo leer la carpeta</b><span>' + String(e && e.message || e) + '</span></div>';
  }

  /* Escaneo acotado: la raíz y un nivel de carpetas, para las vistas por tipo. */
  function escanear() {
    var cache = window.__dgArchivosCache;
    if (cache && Date.now() - cache.t < 20000) return Promise.resolve(cache.v);
    return leerCarpeta(RAIZ).then(function (raiz) {
      var carpetas = raiz.filter(function (f) { return f.dir && f.nombre !== 'Papelera'; }).slice(0, 24);
      return Promise.all(carpetas.map(function (c) {
        return leerCarpeta(c.ruta).catch(function () { return []; });
      })).then(function (sub) {
        var todos = raiz.slice();
        sub.forEach(function (l) { l.forEach(function (f) { if (!f.dir) todos.push(f); }); });
        window.__dgArchivosCache = { t: Date.now(), v: todos };
        return todos;
      });
    });
  }

  function filtrar(todos, sec) {
    if (sec === 'recientes') return todos.filter(function (f) { return !f.dir; }).sort(function (a, b) { return new Date(b.mod || 0) - new Date(a.mod || 0); }).slice(0, 60);
    if (sec === 'favoritos') return todos.filter(function (f) { return S.favoritos.indexOf(f.ruta) > -1; });
    var g = { imagenes: 'img', documentos: 'doc', videos: 'vid', audio: 'aud' }[sec];
    return todos.filter(function (f) { return !f.dir && grupo(f.nombre) === g; });
  }

  /* ---------------- pintado ---------------- */
  function pintar() {
    var b = $('#body');
    b.innerHTML = '';
    var lista = aplicarOrden(S.items.filter(function (f) {
      return !S.q || f.nombre.toLowerCase().indexOf(S.q.toLowerCase()) > -1;
    }));

    pintarMigas();

    if (S.cargando) {
      b.innerHTML = '<div class="empty">Cargando…</div>';
      return;
    }
    if (!lista.length) {
      b.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7.5A2.5 2.5 0 015.5 5h4l2 2h7A2.5 2.5 0 0121 9.5v7A2.5 2.5 0 0118.5 19h-13A2.5 2.5 0 013 16.5z"/></svg><b>Nada por aquí</b><span>' +
        (S.seccion === 'papelera' ? 'La papelera está vacía.' : 'Esta carpeta no tiene archivos todavía.') + '</span></div>';
      return;
    }

    if (S.vista === 'grid') {
      var g = el('div', 'grid');
      lista.forEach(function (f) { g.appendChild(tarjeta(f)); });
      b.appendChild(g);
    } else {
      b.appendChild(tabla(lista));
    }
  }

  function pintarMigas() {
    var c = $('#crumbs'); c.innerHTML = '';
    if (S.seccion !== 'unidad') {
      var s = SECCIONES.filter(function (x) { return x.id === S.seccion; })[0];
      c.innerHTML = '<b>' + (s ? s.n : '') + '</b>';
      return;
    }
    var partes = S.ruta.replace(/^~\/*/, '').split('/').filter(Boolean);
    var b1 = el('button', '', 'Mi unidad'); b1.onclick = function () { abrir(RAIZ); }; c.appendChild(b1);
    var acum = '~';
    partes.forEach(function (p) {
      acum += '/' + p;
      c.appendChild(el('span', '', '›'));
      var actual = acum === S.ruta;
      var bt = el(actual ? 'b' : 'button', '', p);
      if (!actual) { var r = acum; bt.onclick = function () { abrir(r); }; }
      c.appendChild(bt);
    });
  }

  function aplicarOrden(l) {
    var k = S.orden;
    return l.slice().sort(function (a, b) {
      if (a.dir !== b.dir) return a.dir ? -1 : 1;
      var r = 0;
      if (k === 'nombre') r = a.nombre.localeCompare(b.nombre, 'es');
      else if (k === 'tam') r = (a.tam || 0) - (b.tam || 0);
      else if (k === 'fecha') r = new Date(a.mod || 0) - new Date(b.mod || 0);
      return r * S.dir;
    });
  }

  function icono(f) {
    if (f.dir) return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7.5A2.5 2.5 0 015.5 5h4l2 2h7A2.5 2.5 0 0121 9.5v7A2.5 2.5 0 0118.5 19h-13A2.5 2.5 0 013 16.5z"/></svg>';
    var g = grupo(f.nombre);
    var d = {
      img: 'M4 5h16v14H4zM8.5 11a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2zM4 16l5-4 4 3 3-2 4 3',
      doc: 'M7 3h7l4 4v14H7zM14 3v4h4',
      vid: 'M3 6h13v12H3zM16 10l5-3v10l-5-3z',
      aud: 'M9 18V6l10-2v12M9 18a3 3 0 11-3-3 3 3 0 013 3z',
      otro: 'M7 3h7l4 4v14H7zM14 3v4h4'
    }[g];
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }

  function tarjeta(f) {
    var c = el('div', 'card');
    var th = el('div', 'thumb');
    if (grupo(f.nombre) === 'img' && !f.dir) {
      var im = el('img'); im.loading = 'lazy'; im.alt = '';
      leerURL(f.ruta).then(function (u) { if (u) im.src = u; else th.innerHTML = icono(f); }).catch(function () { th.innerHTML = icono(f); });
      th.appendChild(im);
    } else th.innerHTML = icono(f);
    c.appendChild(th);
    c.appendChild(el('div', 'nm', f.nombre));
    c.appendChild(el('div', 'meta', f.dir ? 'Carpeta' : peso(f.tam)));

    var st = el('button', 'star' + (S.favoritos.indexOf(f.ruta) > -1 ? ' on' : ''), '★');
    st.onclick = function (e) { e.stopPropagation(); alternarFavorito(f.ruta); };
    c.appendChild(st);

    c.onclick = function () { abrirItem(f); };
    c.oncontextmenu = function (e) { e.preventDefault(); menu(e, f); };
    return c;
  }

  function tabla(lista) {
    var t = el('table');
    var cab = el('tr');
    [['nombre', 'Nombre', ''], ['tipo', 'Tipo', ''], ['tam', 'Tamaño', ''], ['fecha', 'Modificado', ''], ['loc', 'Ubicación', 'loc']].forEach(function (c) {
      var th = el('th', c[2], c[1]);
      th.onclick = function () {
        if (S.orden === c[0]) S.dir = -S.dir; else { S.orden = c[0]; S.dir = 1; }
        pintar();
      };
      cab.appendChild(th);
    });
    t.appendChild(cab);
    lista.forEach(function (f) {
      var tr = el('tr');
      var td1 = el('td', 'name');
      td1.innerHTML = icono(f) + '<span>' + f.nombre + '</span>';
      var td2 = el('td', '', f.dir ? 'Carpeta' : tipoDe(f.nombre));
      var td3 = el('td', '', f.dir ? '—' : peso(f.tam));
      var td4 = el('td', '', fecha(f.mod));
      var td5 = el('td', 'loc', f.ruta.replace(/^~\/*/, 'Mi unidad / '));
      [td1, td2, td3, td4, td5].forEach(function (x) { tr.appendChild(x); });
      tr.onclick = function () { abrirItem(f); };
      tr.oncontextmenu = function (e) { e.preventDefault(); menu(e, f); };
      t.appendChild(tr);
    });
    return t;
  }

  function leerURL(ruta) {
    if (!window.puter || !puter.fs.getReadURL) return Promise.resolve(null);
    try {
      var r = puter.fs.getReadURL(ruta);
      return Promise.resolve(typeof r === 'string' ? r : (r && r.then ? r : null)).then(function (v) { return v || null; });
    } catch (e) { return Promise.resolve(null); }
  }

  function alternarFavorito(ruta) {
    var i = S.favoritos.indexOf(ruta);
    if (i > -1) S.favoritos.splice(i, 1); else S.favoritos.push(ruta);
    localStorage.setItem('dg.archivos.fav', JSON.stringify(S.favoritos));
    pintar();
  }

  function abrirItem(f) {
    if (f.dir) { abrir(f.ruta); return; }
    var g = grupo(f.nombre);
    if (g === 'img' || g === 'vid' || g === 'aud' || g === 'doc') {
      leerURL(f.ruta).then(function (u) {
        if (u) window.open(u, '_blank', 'noopener');
        else toast('Vista previa no disponible para este archivo');
      });
    } else {
      toast('Este tipo de archivo no se puede abrir aquí');
    }
  }

  /* ---------------- menú contextual ---------------- */
  function menu(ev, f) {
    var m = $('#menu');
    m.innerHTML = '';
    var opciones = [];
    if (f.dir) opciones.push(['Abrir', function () { abrir(f.ruta); }]);
    else opciones.push(['Abrir', function () { abrirItem(f); }]);
    opciones.push(['Renombrar', function () { renombrar(f); }]);
    opciones.push(['Copiar', function () { S.copia = f; toast('Copiado: ' + f.nombre); }]);
    opciones.push(['Mover a…', function () { mover(f); }]);
    if (S.copia) opciones.push(['Pegar aquí', function () { pegar(); }]);
    opciones.push(['Descargar', function () { descargar(f); }]);
    opciones.push([S.favoritos.indexOf(f.ruta) > -1 ? 'Quitar de favoritos' : 'Añadir a favoritos', function () { alternarFavorito(f.ruta); }]);
    if (S.seccion === 'papelera') opciones.push(['Restaurar', function () { restaurar(f); }]);
    opciones.push(['Eliminar', function () { eliminar(f); }, true]);

    opciones.forEach(function (o) {
      var b = el('button', o[2] ? 'danger' : '', o[0]);
      b.onclick = function () { m.classList.remove('on'); o[1](); };
      m.appendChild(b);
    });
    m.classList.add('on');
    m.style.left = Math.min(ev.clientX, innerWidth - 210) + 'px';
    m.style.top = Math.min(ev.clientY, innerHeight - 250) + 'px';
  }
  document.addEventListener('click', function (e) { if (!e.target.closest('#menu')) $('#menu').classList.remove('on'); });

  /* ---------------- operaciones ---------------- */
  function renombrar(f) {
    var n = prompt('Nuevo nombre', f.nombre);
    if (!n || n === f.nombre) return;
    var destino = f.ruta.replace(/[^/]+$/, n);
    puter.fs.rename(f.ruta, destino).then(function () { toast('Renombrado'); recargar(); })
      .catch(function (e) { toast('No se pudo renombrar: ' + (e.message || e)); });
  }

  function mover(f) {
    var d = prompt('Mover a la carpeta (ruta en tu unidad)', S.ruta);
    if (!d) return;
    puter.fs.move(f.ruta, d.replace(/\/$/, '') + '/' + f.nombre).then(function () { toast('Movido'); recargar(); })
      .catch(function (e) { toast('No se pudo mover: ' + (e.message || e)); });
  }

  function pegar() {
    if (!S.copia) return;
    var destino = S.ruta.replace(/\/$/, '') + '/' + S.copia.nombre;
    puter.fs.copy(S.copia.ruta, destino).then(function () { toast('Pegado'); recargar(); })
      .catch(function (e) { toast('No se pudo pegar: ' + (e.message || e)); });
  }

  function descargar(f) {
    leerURL(f.ruta).then(function (u) {
      if (!u) { toast('No se pudo generar el enlace'); return; }
      var a = document.createElement('a'); a.href = u; a.download = f.nombre; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
    });
  }

  function eliminar(f) {
    if (!confirm('¿Mover «' + f.nombre + '» a la papelera?')) return;
    var destino = PAPELERA + '/' + f.nombre;
    puter.fs.mkdir(PAPELERA, { createMissingParents: true }).catch(function () { return null; }).then(function () {
      return puter.fs.move(f.ruta, destino);
    }).then(function () { toast('Movido a la papelera'); recargar(); })
      .catch(function (e) { toast('No se pudo eliminar: ' + (e.message || e)); });
  }

  function restaurar(f) {
    var destino = RAIZ + '/' + f.nombre;
    puter.fs.move(f.ruta, destino).then(function () { toast('Restaurado'); recargar(); })
      .catch(function (e) { toast('No se pudo restaurar: ' + (e.message || e)); });
  }

  function nuevaCarpeta() {
    var n = prompt('Nombre de la carpeta');
    if (!n) return;
    puter.fs.mkdir(S.ruta.replace(/\/$/, '') + '/' + n).then(function () { toast('Carpeta creada'); recargar(); })
      .catch(function (e) { toast('No se pudo crear: ' + (e.message || e)); });
  }

  function subir(archivos) {
    if (!archivos || !archivos.length) return;
    var lista = Array.prototype.slice.call(archivos);
    toast('Subiendo ' + lista.length + ' archivo(s)…');
    Promise.all(lista.map(function (a) {
      return puter.fs.write(S.ruta.replace(/\/$/, '') + '/' + a.name, a);
    })).then(function () { toast('Subida completada'); recargar(); })
      .catch(function (e) { toast('Error al subir: ' + (e.message || e)); });
  }

  function recargar() {
    window.__dgArchivosCache = null;
    cargar();
  }

  /* ---------------- consumo ---------------- */
  function calcularUso() {
    escanear().then(function (todos) {
      var total = 0;
      todos.forEach(function (f) { if (!f.dir) total += (f.tam || 0); });
      S.uso = total;
      $('#stUsado').textContent = peso(total);
      $('#miniUso').textContent = peso(total) + ' en uso';
      $('#stNota').textContent = 'Suma real de los archivos leídos en tu unidad (raíz y primer nivel de carpetas).';
      $('#stLibre').textContent = 'Sin dato de capacidad total';
      $('#stPct').textContent = '';
      $('#stTag').textContent = '';
      $('#miniBar').style.width = '100%';
      $('#stBar').style.width = '0%';
    }).catch(function () {});
  }

  function pintarIA() {
    $('#iaUso').textContent = 'No disponible';
    $('#iaNota').textContent = 'Puter no publica por su API el consumo de IA de la cuenta. Para no inventar cifras, aquí no se muestra un porcentaje.';
    $('#iaDisp').textContent = '';
    $('#iaPct').textContent = '';
    $('#iaBar').style.width = '0%';
  }

  /* ---------------- arranque ---------------- */
  function arrancar() {
    if (!firmado()) { $('#login').hidden = false; $('#app').hidden = true; return; }
    $('#login').hidden = true; $('#app').hidden = false;
    pintarNav();
    pintarIA();
    cargar();
  }

  function cablear() {
    $('#btnLogin').onclick = iniciarSesion;
    $('#btnView').onclick = function () {
      S.vista = S.vista === 'grid' ? 'list' : 'grid';
      localStorage.setItem('dg.archivos.vista', S.vista);
      $('#btnView').classList.toggle('on', S.vista === 'list');
      pintar();
    };
    $('#btnSort').onclick = function () {
      var ordenes = ['nombre', 'tam', 'fecha'];
      S.orden = ordenes[(ordenes.indexOf(S.orden) + 1) % ordenes.length];
      S.dir = 1;
      toast('Orden: ' + ({ nombre: 'nombre', tam: 'tamaño', fecha: 'fecha' })[S.orden]);
      pintar();
    };
    $('#q').oninput = function (e) { S.q = e.target.value; pintar(); };
    $('#btnNew').onclick = nuevaCarpeta;
    $('#btnUp').onclick = function () { $('#fileUp').click(); };
    $('#fileUp').onchange = function (e) { subir(e.target.files); e.target.value = ''; };
    $('#btnUsage').onclick = function () { $('#drawer').classList.add('on'); calcularUso(); };
    $('#drawerX').onclick = function () { $('#drawer').classList.remove('on'); };
    $('#btnSide').onclick = function () { $('#side').classList.toggle('on'); };
    if (innerWidth <= 760) $('#btnSide').style.display = 'grid';
    addEventListener('resize', function () { $('#btnSide').style.display = innerWidth <= 760 ? 'grid' : 'none'; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { $('#drawer').classList.remove('on'); $('#menu').classList.remove('on'); }
    });
  }

  cablear();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { cablear(); arrancar(); });
  else arrancar();
  /* puter.js puede tardar: si aún no hay SDK, se reintenta una vez cargado. */
  var espera = setInterval(function () {
    if (puterListo()) { clearInterval(espera); arrancar(); }
  }, 600);
  setTimeout(function () { clearInterval(espera); if (!puterListo()) { $('#login').hidden = false; $('#loginNote').textContent = 'No se pudo cargar Puter. Revisa la conexión y recarga.'; } }, 12000);
})();
