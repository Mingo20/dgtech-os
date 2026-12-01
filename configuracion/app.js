/* Configuración · Domingo OS
   Centro de control del sistema. Todo lo que se cambia aquí se guarda en el
   navegador con las mismas claves que usa el Escritorio, así que el cambio se
   ve al volver. Lo que la plataforma no ofrece se dice, no se simula. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

  var KPREFS = 'dg.prefs';
  var KDEST = 'dg.desk.v2';
  var KINST = 'dgtech.installed';
  var defPrefs = { tema: 'auto', iconos: 'md', etiquetas: 'si', hora12: 'si', segundos: 'no', mov: 'si' };
  var prefs = Object.assign({}, defPrefs);

  var CATS = [
    { id: 'personalizacion', n: 'Personalización', i: '🎨', sub: 'Fondo, tema y apariencia del escritorio.' },
    { id: 'sistema', n: 'Sistema', i: '⚙️', sub: 'Información, idioma, fecha y hora.' },
    { id: 'aplicaciones', n: 'Aplicaciones', i: '🧩', sub: 'Apps instaladas, permisos y escritorio.' },
    { id: 'cuenta', n: 'Cuentas e identidad', i: '👤', sub: 'Sesión, servicios vinculados y Puter.' },
    { id: 'almacenamiento', n: 'Almacenamiento', i: '💾', sub: 'Espacio usado y Archivos.' },
    { id: 'privacidad', n: 'Privacidad y seguridad', i: '🔒', sub: 'Datos locales y permisos del navegador.' },
    { id: 'ia', n: 'Inteligencia artificial', i: '✨', sub: 'Servicios de IA y consumo.' },
    { id: 'servicios', n: 'Servicios del sistema', i: '🔗', sub: 'Calendario, Mapa, Archivos, Notificaciones e Integraciones.' }
  ];
  var actual = 'personalizacion';
  var catalogo = null;

  function aviso(t) {
    var a = $('#aviso'); a.textContent = t; a.classList.add('on');
    clearTimeout(a._t); a._t = setTimeout(function () { a.classList.remove('on'); }, 2400);
  }
  function leerPrefs() {
    try { prefs = Object.assign({}, defPrefs, JSON.parse(localStorage.getItem(KPREFS) || '{}')); } catch (e) { prefs = Object.assign({}, defPrefs); }
  }
  function guardarPrefs() { try { localStorage.setItem(KPREFS, JSON.stringify(prefs)); } catch (e) {} }
  function temaEfectivo() {
    if (prefs.tema === 'claro' || prefs.tema === 'oscuro') return prefs.tema;
    try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'; } catch (e) { return 'claro'; }
  }
  function aplicar() {
    var r = document.documentElement;
    r.setAttribute('data-tema', temaEfectivo());
    r.setAttribute('data-iconos', prefs.iconos);
    r.setAttribute('data-etiquetas', prefs.etiquetas);
    r.setAttribute('data-mov', prefs.mov);
  }

  function escritorio() {
    try { var v = JSON.parse(localStorage.getItem(KDEST) || 'null'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function guardarEscritorio(lista) {
    try { localStorage.setItem(KDEST, JSON.stringify(lista)); } catch (e) {}
    try { localStorage.setItem(KINST, JSON.stringify(lista.filter(function (x) { return x.t === 'app'; }).map(function (x) { return x.s; }))); } catch (e) {}
  }
  function enEscritorio(slug) { return escritorio().some(function (x) { return x.t === 'app' && x.s === slug; }); }

  function peso(n) {
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1).replace('.', ',') + ' KB';
    return n + ' B';
  }
  function usoLocal() {
    var total = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); total += (k.length + String(localStorage.getItem(k) || '').length) * 2; } } catch (e) {}
    return total;
  }

  /* ---------------- pintar ---------------- */
  function nav() {
    $('#nav').innerHTML = '<div class="marca"><img src="/icons/configuracion.png" alt=""><div><b>Configuración</b><span>Domingo OS</span></div></div>'
      + CATS.map(function (c) {
        return '<button class="cat' + (c.id === actual ? ' on' : '') + '" data-cat="' + c.id + '"><i>' + c.i + '</i>' + c.n + '</button>';
      }).join('')
      + '<div class="volver"><a href="/escritorio/">← Volver al escritorio</a></div>';
    $$('.cat').forEach(function (b) { b.onclick = function () { actual = b.getAttribute('data-cat'); nav(); pintar(); }; });
  }

  function pintar() {
    var c = CATS.filter(function (x) { return x.id === actual; })[0] || CATS[0];
    $('#titulo').textContent = c.n; $('#sub').textContent = c.sub;
    var h = '';
    if (actual === 'personalizacion') h = vistaPersonalizacion();
    else if (actual === 'sistema') h = vistaSistema();
    else if (actual === 'aplicaciones') h = vistaAplicaciones();
    else if (actual === 'cuenta') h = vistaCuenta();
    else if (actual === 'almacenamiento') h = vistaAlmacenamiento();
    else if (actual === 'privacidad') h = vistaPrivacidad();
    else if (actual === 'ia') h = vistaIA();
    else h = vistaServicios();
    $('#cuerpo').innerHTML = h;
    cablear();
  }

  function vistaPersonalizacion() {
    var bg = '';
    try { bg = localStorage.getItem('dg.desk.bg') || ''; } catch (e) {}
    return '<div class="panel"><h2>Fondo del escritorio</h2>'
      + '<div class="fila"><div class="fondo-prev"><img id="bgPrev" src="' + (bg ? esc(bg) : '/fondos/fondo-1.jpg') + '" alt=""><div><b>Imagen actual</b><small>Se aplica al escritorio al instante.</small></div></div>'
      + '<div style="display:flex;gap:8px"><button class="btn" id="bgSubir">Cambiar</button><button class="btn ghost" id="bgQuitar">Restablecer</button></div></div>'
      + '<input type="file" id="bgFile" accept="image/*" hidden></div>'
      + '<div class="panel"><h2>Tema visual</h2><div class="fila"><div><b>Apariencia</b><small>Claro, oscuro o el que use el equipo.</small></div>'
      + seg('tema', [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', 'Automático']], prefs.tema) + '</div></div>'
      + '<div class="panel"><h2>Iconos y elementos</h2>'
      + '<div class="fila"><div><b>Tamaño de los iconos</b><small>Se aplica a los accesos del escritorio.</small></div>'
      + seg('iconos', [['sm', 'Pequeño'], ['md', 'Mediano'], ['lg', 'Grande']], prefs.iconos) + '</div>'
      + '<div class="fila"><div><b>Nombres bajo los iconos</b><small>Muéstralos o deja solo el icono.</small></div>'
      + seg('etiquetas', [['si', 'Sí'], ['no', 'No']], prefs.etiquetas) + '</div>'
      + '<div class="fila"><div><b>Animaciones</b><small>Desactívalas para un sistema más ligero.</small></div>'
      + seg('mov', [['si', 'Sí'], ['no', 'No']], prefs.mov) + '</div></div>';
  }
  function vistaSistema() {
    var ua = navigator.userAgent, nav2 = navigator.platform || '—';
    var idioma = navigator.language || '—';
    var zona = '—'; try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    var ahora = new Date().toLocaleString('es-DO');
    return '<div class="panel"><h2>Información del sistema</h2>'
      + dato('Sistema operativo', 'Domingo OS 4.0')
      + dato('Escritorio', location.origin + '/escritorio')
      + dato('Navegador', ua.replace(/^Mozilla\/5\.0 /, '').slice(0, 90))
      + dato('Plataforma', nav2)
      + dato('Idioma del navegador', idioma)
      + dato('Zona horaria', zona)
      + dato('Hora del equipo', ahora) + '</div>'
      + '<div class="panel"><h2>Fecha y hora</h2>'
      + '<div class="fila"><div><b>Formato de hora</b><small>Afecta al reloj del escritorio.</small></div>'
      + seg('hora12', [['si', '12 h'], ['no', '24 h']], prefs.hora12) + '</div>'
      + '<div class="fila"><div><b>Mostrar segundos</b><small>En el reloj del escritorio.</small></div>'
      + seg('segundos', [['si', 'Sí'], ['no', 'No']], prefs.segundos) + '</div>'
      + '<p class="nota">El idioma y la zona horaria los fija el sistema; aquí solo se informan para que sepas con qué datos trabaja el OS.</p></div>';
  }
  function vistaAplicaciones() {
    if (!catalogo) return '<div class="panel"><p class="nota">Cargando aplicaciones…</p></div>';
    var filas = catalogo.map(function (a) {
      var dentro = enEscritorio(a.slug);
      return '<div class="app-item"><img src="' + esc(a.iconUrl || ('/icons/' + a.slug + '.png')) + '" alt="" onerror="this.style.visibility=\'hidden\'">'
        + '<div><b>' + esc(a.name) + '</b><small>' + esc(a.category || 'Aplicaciones') + '</small></div>'
        + '<div class="acc"><span class="chip' + (dentro ? '' : ' off') + '">' + (dentro ? 'En el escritorio' : 'No instalada') + '</span>'
        + (dentro ? '<button class="btn ghost" data-quitar="' + esc(a.slug) + '">Quitar</button>' : '<button class="btn" data-poner="' + esc(a.slug) + '">Instalar</button>')
        + '</div></div>';
    }).join('');
    return '<div class="panel"><h2>Aplicaciones del sistema</h2><div class="lista">' + filas + '</div>'
      + '<p class="nota">Quitar una app del escritorio no la desinstala del sistema: puedes volver a ponerla aquí o desde la Tienda.</p></div>'
      + '<div class="panel"><h2>Permisos del navegador</h2><div id="permisos"><p class="nota">Consultando…</p></div></div>';
  }
  function vistaCuenta() {
    return '<div class="panel"><h2>Cuenta</h2>'
      + '<div class="dato"><span>Sesión</span><b>Local de este equipo</b></div>'
      + '<div class="dato"><span>Puter</span><b id="puterEstado">Sin conectar</b></div>'
      + '<div class="fila"><div><b>Conectar con Puter</b><small>Da acceso a Archivos, almacenamiento y modelos de IA.</small></div>'
      + '<div style="display:flex;gap:8px"><button class="btn" id="puterEntrar">Conectar</button><button class="btn ghost" id="puterSalir">Cerrar sesión</button></div></div>'
      + '<p class="nota">La sesión de Puter la gestiona Puter; Domingo OS no guarda tus credenciales.</p></div>';
  }
  function vistaAlmacenamiento() {
    var usado = usoLocal();
    return '<div class="panel"><h2>Datos del sistema</h2>'
      + '<div class="dato"><span>Preferencias y datos locales</span><b>' + peso(usado) + '</b></div>'
      + '<div class="barra"><i style="width:' + Math.min(100, Math.round(usado / 5242880 * 100)) + '%"></i></div>'
      + '<p class="nota">Este es el espacio real que ocupa Domingo OS en este equipo. Los archivos viven en Archivos.</p></div>'
      + '<div class="panel"><h2>Archivos</h2><div class="fila"><div><b>Abrir Archivos</b><small>Documentos y carpetas de tu unidad.</small></div>'
      + '<a class="btn" href="/archivos/">Abrir Archivos</a></div></div>';
  }
  function vistaPrivacidad() {
    var claves = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); claves.push([k, (k.length + String(localStorage.getItem(k) || '').length) * 2]); } } catch (e) {}
    claves.sort(function (a, b) { return b[1] - a[1]; });
    return '<div class="panel"><h2>Datos guardados en este equipo</h2>'
      + (claves.length ? claves.slice(0, 12).map(function (c) { return dato(c[0], peso(c[1])); }).join('') : '<p class="nota">Todavía no hay datos guardados.</p>')
      + '<div class="fila" style="border-top:1px solid var(--linea);margin-top:10px"><div><b>Borrar datos locales</b><small>Restablece preferencias y apps del escritorio.</small></div>'
      + '<button class="btn danger" id="borrarTodo">Borrar</button></div></div>'
      + '<div class="panel"><h2>Permisos del navegador</h2><div id="permisos2"><p class="nota">Consultando…</p></div></div>';
  }
  function vistaIA() {
    return '<div class="panel"><h2>Servicios de IA</h2>'
      + '<div class="dato"><span>Proveedor</span><b>Puter</b></div>'
      + '<div class="dato"><span>Estado</span><b id="iaEstado">Comprobando…</b></div>'
      + '<div class="fila"><div><b>Probar la conexión</b><small>Hace una llamada mínima al modelo.</small></div><button class="btn" id="iaProbar">Probar</button></div>'
      + '<p class="nota">El consumo de IA de Puter se consulta desde Archivos, que sí lee las cifras reales de la cuenta.</p></div>';
  }
  function vistaServicios() {
    var items = [
      ['Calendario', 'Agenda y compromisos de todas las apps.', '/calendario/'],
      ['Mapa', 'Lugares y cercanía a tus compromisos.', '/mapa/'],
      ['Archivos', 'Almacenamiento real en tu cuenta de Puter.', '/archivos/'],
      ['Notificaciones', 'Avisos de todas las aplicaciones.', '/escritorio/#notificaciones'],
      ['Centro de integraciones', 'Permisos y automatizaciones entre apps.', '/integraciones/']
    ];
    return '<div class="panel"><h2>Servicios del sistema</h2><div class="lista">'
      + items.map(function (i) {
        return '<div class="app-item"><div><b>' + i[0] + '</b><small>' + i[1] + '</small></div><div class="acc"><a class="btn ghost" href="' + i[2] + '">Abrir</a></div></div>';
      }).join('') + '</div></div>';
  }

  function dato(k, v) { return '<div class="dato"><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>'; }
  function seg(campo, opciones, valor) {
    return '<div class="seg" data-campo="' + campo + '">' + opciones.map(function (o) {
      return '<button data-v="' + o[0] + '"' + (o[0] === valor ? ' class="on"' : '') + '>' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  /* ---------------- acciones ---------------- */
  function cablear() {
    $$('.seg').forEach(function (s) {
      var campo = s.getAttribute('data-campo');
      $$('button', s).forEach(function (b) {
        b.onclick = function () {
          prefs[campo] = b.getAttribute('data-v');
          guardarPrefs(); aplicar();
          $$('button', s).forEach(function (x) { x.classList.toggle('on', x === b); });
          aviso('Guardado');
        };
      });
    });
    var bs = $('#bgSubir'), bf = $('#bgFile'), bq = $('#bgQuitar');
    if (bs) bs.onclick = function () { bf.click(); };
    if (bf) bf.onchange = function () {
      var f = bf.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try { localStorage.setItem('dg.desk.bg', r.result); } catch (e) { aviso('La imagen es demasiado grande'); return; }
        var p = $('#bgPrev'); if (p) p.src = r.result;
        aviso('Fondo actualizado');
      };
      r.readAsDataURL(f);
    };
    if (bq) bq.onclick = function () {
      try { localStorage.removeItem('dg.desk.bg'); } catch (e) {}
      var p = $('#bgPrev'); if (p) p.src = '/fondos/fondo-1.jpg';
      aviso('Fondo restablecido');
    };
    $$('[data-quitar]').forEach(function (b) {
      b.onclick = function () {
        var slug = b.getAttribute('data-quitar');
        if (slug === 'tienda') { aviso('La Tienda es obligatoria'); return; }
        guardarEscritorio(escritorio().filter(function (x) { return !(x.t === 'app' && x.s === slug); }));
        pintar(); aviso('Quitada del escritorio');
      };
    });
    $$('[data-poner]').forEach(function (b) {
      b.onclick = function () {
        var slug = b.getAttribute('data-poner');
        var l = escritorio();
        if (!l.some(function (x) { return x.t === 'app' && x.s === slug; })) l.push({ t: 'app', s: slug });
        guardarEscritorio(l); pintar(); aviso('Añadida al escritorio');
      };
    });
    var pe = $('#puterEntrar'); if (pe) pe.onclick = conectarPuter;
    var ps = $('#puterSalir'); if (ps) ps.onclick = salirPuter;
    var bt = $('#borrarTodo'); if (bt) bt.onclick = function () {
      if (!confirm('¿Borrar preferencias y apps del escritorio de este equipo?')) return;
      try { ['dg.prefs', 'dg.desk.bg'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
      aviso('Datos borrados'); leerPrefs(); aplicar(); pintar();
    };
    var ip = $('#iaProbar'); if (ip) ip.onclick = probarIA;
    if (actual === 'aplicaciones' || actual === 'privacidad') permisos();
    if (actual === 'cuenta' || actual === 'ia') estadoPuter();
  }

  function permisos() {
    var cont = $('#permisos') || $('#permisos2');
    if (!cont) return;
    if (!navigator.permissions || !navigator.permissions.query) { cont.innerHTML = '<p class="nota">Este navegador no permite consultar permisos.</p>'; return; }
    var nombres = [['geolocation', 'Ubicación'], ['notifications', 'Notificaciones'], ['camera', 'Cámara'], ['microphone', 'Micrófono']];
    var salida = [];
    Promise.all(nombres.map(function (n) {
      return navigator.permissions.query({ name: n[0] }).then(function (r) { return [n[1], r.state]; }).catch(function () { return [n[1], 'no disponible']; });
    })).then(function (res) {
      cont.innerHTML = res.map(function (r) {
        var txt = r[1] === 'granted' ? 'Concedido' : r[1] === 'denied' ? 'Bloqueado' : r[1] === 'prompt' ? 'Preguntar' : 'No disponible';
        return dato(r[0], txt);
      }).join('');
    });
  }

  function cargarPuter() {
    return new Promise(function (ok) {
      if (window.puter) return ok(true);
      var s = document.createElement('script');
      s.src = 'https://js.puter.com/v2/';
      s.onload = function () { ok(!!window.puter); };
      s.onerror = function () { ok(false); };
      document.head.appendChild(s);
      setTimeout(function () { ok(!!window.puter); }, 8000);
    });
  }
  function estadoPuter() {
    cargarPuter().then(function (hay) {
      if (!hay) {
        ['puterEstado', 'iaEstado'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = 'Puter no cargó'; });
        return;
      }
      Promise.resolve().then(function () { return puter.auth.isSignedIn(); }).then(function (dentro) {
        var e = document.getElementById('puterEstado'); if (e) e.textContent = dentro ? 'Conectado' : 'Sin conectar';
        var i = document.getElementById('iaEstado'); if (i) i.textContent = dentro ? 'Disponible' : 'Requiere sesión de Puter';
      }).catch(function () {
        var e = document.getElementById('puterEstado'); if (e) e.textContent = 'Sin conectar';
      });
    });
  }
  function conectarPuter() {
    cargarPuter().then(function (hay) {
      if (!hay) return aviso('Puter no está disponible ahora mismo');
      puter.auth.signIn().then(function () { aviso('Sesión de Puter conectada'); estadoPuter(); })
        .catch(function () { aviso('No se pudo iniciar sesión'); });
    });
  }
  function salirPuter() {
    if (!window.puter) return aviso('Puter no está cargado');
    Promise.resolve().then(function () { return puter.auth.signOut(); })
      .then(function () { aviso('Sesión cerrada'); estadoPuter(); })
      .catch(function () { aviso('No se pudo cerrar la sesión'); });
  }
  function probarIA() {
    var b = $('#iaProbar'); b.disabled = true; b.textContent = 'Probando…';
    cargarPuter().then(function (hay) {
      if (!hay || !puter.ai) { b.disabled = false; b.textContent = 'Probar'; return aviso('Puter no está disponible'); }
      puter.ai.chat('Responde solo: ok', { model: 'gpt-4o-mini' })
        .then(function () { aviso('La IA respondió correctamente'); b.disabled = false; b.textContent = 'Probar'; })
        .catch(function () { aviso('La IA no respondió: revisa tu sesión'); b.disabled = false; b.textContent = 'Probar'; });
    });
  }

  /* ---------------- arranque ---------------- */
  leerPrefs(); aplicar(); nav(); pintar();
  fetch('/api/apps').then(function (r) { return r.json(); }).then(function (d) {
    catalogo = (d && d.apps) || [];
    if (actual === 'aplicaciones') pintar();
  }).catch(function () { catalogo = []; });
})();
