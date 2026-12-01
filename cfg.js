/* Centro de configuración de Domingo.tech OS.
   Todo lo que se puede cambiar aquí cambia de verdad: se guarda en el navegador
   y se aplica al instante. Lo que la plataforma no ofrece se muestra como no
   disponible, sin interruptores decorativos. */
(function () {
  if (window.__dgCfg) return;
  window.__dgCfg = 1;

  var K = 'dg.prefs';
  var def = { tema: 'auto', iconos: 'md', etiquetas: 'si', hora12: 'si', segundos: 'no', mov: 'si' };
  var prefs = Object.assign({}, def);

  function leer() {
    try { prefs = Object.assign({}, def, JSON.parse(localStorage.getItem(K) || '{}')); } catch (e) { prefs = Object.assign({}, def); }
  }
  function guardar() { try { localStorage.setItem(K, JSON.stringify(prefs)); } catch (e) {} }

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
    pintarReloj();
  }

  /* El reloj del escritorio respeta el formato elegido. */
  function pintarReloj() {
    var d = new Date();
    var c = document.getElementById('pcClock'), dt = document.getElementById('pcDate');
    if (c) {
      var op = { hour: '2-digit', minute: '2-digit', hour12: prefs.hora12 === 'si' };
      if (prefs.segundos === 'si') op.second = '2-digit';
      var t = d.toLocaleTimeString('es-DO', op);
      if (prefs.hora12 === 'si') t = t.replace(/\s?a\.?\s?m\.?/i, ' a. m.').replace(/\s?p\.?\s?m\.?/i, ' p. m.');
      c.textContent = t;
    }
    if (dt) {
      var dia = d.toLocaleDateString('es-DO', { weekday: 'long' });
      var mes = d.toLocaleDateString('es-DO', { month: 'long' });
      dt.textContent = dia.charAt(0).toUpperCase() + dia.slice(1) + ', ' + d.getDate() + ' de ' + mes.charAt(0).toUpperCase() + mes.slice(1);
    }
  }

  function bytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }

  function usoLocal() {
    var total = 0, detalle = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), v = localStorage.getItem(k) || '';
        total += (k.length + v.length) * 2;
        detalle.push([k, (k.length + v.length) * 2]);
      }
    } catch (e) {}
    detalle.sort(function (a, b) { return b[1] - a[1]; });
    return { total: total, detalle: detalle };
  }

  function appsCatalogo() {
    return fetch('/api/apps').then(function (r) { return r.json(); }).then(function (d) { return d.apps || []; }).catch(function () { return []; });
  }

  function appsEscritorio() {
    try { var d = JSON.parse(localStorage.getItem('dg.desk.v2') || 'null'); return d && d.items ? d.items : []; } catch (e) { return []; }
  }

  /* ---------- interfaz ---------- */
  var SEC = [
    { id: 'personalizacion', n: 'Personalización', i: '🎨' },
    { id: 'sistema', n: 'Sistema', i: '⚙️' },
    { id: 'aplicaciones', n: 'Aplicaciones', i: '🧩' },
    { id: 'cuentas', n: 'Cuentas e identidad', i: '👤' },
    { id: 'almacenamiento', n: 'Almacenamiento', i: '💾' },
    { id: 'privacidad', n: 'Privacidad y seguridad', i: '🔒' },
    { id: 'ia', n: 'Inteligencia artificial', i: '✨' }
  ];
  var actual = 'personalizacion';

  function html() {
    var nav = SEC.map(function (s) {
      return '<button type="button" class="cfg-tab' + (s.id === actual ? ' on' : '') + '" data-sec="' + s.id + '"><span>' + s.i + '</span>' + s.n + '</button>';
    }).join('');
    return '<div class="cfg-card" role="dialog" aria-modal="true" aria-label="Centro de configuración">' +
      '<header class="cfg-head"><div><h2>Centro de configuración</h2><p>Domingo.tech OS</p></div>' +
      '<button type="button" class="cfg-x" id="cfgX" aria-label="Cerrar">✕</button></header>' +
      '<div class="cfg-main"><nav class="cfg-nav">' + nav + '</nav><div class="cfg-body" id="cfgBody"></div></div></div>';
  }

  function fila(titulo, desc, control) {
    return '<div class="cfg-row"><div><b>' + titulo + '</b>' + (desc ? '<i>' + desc + '</i>' : '') + '</div><div class="cfg-ctl">' + control + '</div></div>';
  }
  function seg(clave, opciones) {
    return '<div class="cfg-seg">' + opciones.map(function (o) {
      return '<button type="button" data-pref="' + clave + '" data-val="' + o[0] + '" class="' + (String(prefs[clave]) === o[0] ? 'on' : '') + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function nota(t) { return '<p class="cfg-nota">' + t + '</p>'; }

  function pintar() {
    var b = document.getElementById('cfgBody'); if (!b) return;
    var h = '';

    if (actual === 'personalizacion') {
      h += '<h3>Personalización</h3>';
      h += fila('Fondo del escritorio', 'Imagen propia o el fondo original del sistema.',
        '<button type="button" class="cfg-btn" id="cfgBg">Elegir imagen</button> <button type="button" class="cfg-btn ghost" id="cfgBgReset">Restablecer</button>');
      h += fila('Tema visual', 'Claro, oscuro o el que use tu equipo.', seg('tema', [['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', 'Automático']]));
      h += fila('Tamaño de los iconos', 'Afecta a la columna de accesos del escritorio.', seg('iconos', [['sm', 'Pequeño'], ['md', 'Mediano'], ['lg', 'Grande']]));
      h += fila('Nombres bajo los iconos', 'Muestra u oculta las etiquetas.', seg('etiquetas', [['si', 'Sí'], ['no', 'No']]));
      h += fila('Animaciones', 'Desactívalas si prefieres una interfaz más sobria.', seg('mov', [['si', 'Completas'], ['no', 'Reducidas']]));
    }

    if (actual === 'sistema') {
      var ua = navigator.userAgent;
      var nav2 = /Edg/.test(ua) ? 'Microsoft Edge' : /Chrome/.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Navegador';
      var tz = '—'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
      var loc = navigator.language || '—';
      h += '<h3>Sistema</h3>';
      h += '<div class="cfg-info">' +
        '<div><span>Sistema</span><b>Domingo.tech OS</b></div>' +
        '<div><span>Navegador</span><b>' + nav2 + '</b></div>' +
        '<div><span>Plataforma</span><b>' + (navigator.platform || '—') + '</b></div>' +
        '<div><span>Idioma</span><b>' + loc + '</b></div>' +
        '<div><span>Zona horaria</span><b>' + tz + '</b></div>' +
        '<div><span>Modo de pantalla</span><b>' + (matchMedia('(display-mode: standalone)').matches ? 'Aplicación instalada' : 'Navegador') + '</b></div>' +
        '</div>';
      h += fila('Formato de hora', 'Se aplica al reloj del escritorio.', seg('hora12', [['si', '12 h'], ['no', '24 h']]));
      h += fila('Mostrar segundos', 'El reloj se actualiza cada segundo.', seg('segundos', [['si', 'Sí'], ['no', 'No']]));
      h += nota('El idioma y la zona horaria los define el sistema del equipo; aquí solo se muestran.');
    }

    if (actual === 'aplicaciones') {
      h += '<h3>Aplicaciones instaladas</h3><div id="cfgApps" class="cfg-apps">Cargando…</div>';
      h += '<h3 class="cfg-sub">Permisos del navegador</h3><div id="cfgPerms" class="cfg-info">Consultando…</div>';
      h += nota('Las aplicaciones se instalan desde la Tienda. Quitar una aquí la saca del escritorio y vuelve a quedar disponible para instalar.');
    }

    if (actual === 'cuentas') {
      h += '<h3>Cuenta</h3><div id="cfgCuenta" class="cfg-info">Consultando…</div>';
      h += '<h3 class="cfg-sub">Servicios vinculados</h3><div class="cfg-info">' +
        '<div><span>Puter</span><b id="cfgPuterEstado">Sin conectar</b></div>' +
        '<div><span>Tienda Domingo</span><b>Conectada</b></div>' +
        '<div><span>Panel Domingo</span><b>Conectado</b></div>' +
        '</div>';
      h += fila('Cuenta de Puter', 'Con ella funcionan Archivos y los servicios de IA.', '<button type="button" class="cfg-btn" id="cfgPuter">Conectar con Puter</button>');
      h += nota('La sesión de Puter se guarda en el propio proveedor, no en este equipo.');
    }

    if (actual === 'almacenamiento') {
      var u = usoLocal();
      h += '<h3>Almacenamiento</h3>';
      h += fila('Archivos', 'Explora y gestiona tus archivos en la nube.', '<button type="button" class="cfg-btn" id="cfgArchivos">Abrir Archivos</button>');
      h += '<div class="cfg-info"><div><span>Datos del sistema en este equipo</span><b>' + bytes(u.total) + '</b></div>' +
        '<div><span>Claves guardadas</span><b>' + u.detalle.length + '</b></div></div>';
      h += '<div id="cfgPuterUso" class="cfg-info">Consultando Puter…</div>';
      h += nota('Los archivos viven en tu cuenta de Puter. Este equipo solo guarda preferencias y la lista de apps del escritorio.');
    }

    if (actual === 'privacidad') {
      var u2 = usoLocal();
      h += '<h3>Privacidad y seguridad</h3>';
      h += '<div class="cfg-info">' +
        '<div><span>Conexión</span><b>' + (location.protocol === 'https:' ? 'Cifrada (HTTPS)' : 'Sin cifrar') + '</b></div>' +
        '<div><span>Datos guardados aquí</span><b>' + bytes(u2.total) + '</b></div>' +
        '<div><span>Cookies de terceros</span><b>' + (navigator.cookieEnabled ? 'Permitidas por el navegador' : 'Bloqueadas') + '</b></div>' +
        '</div>';
      h += fila('Borrar datos de este equipo', 'Preferencias y lista de apps del escritorio. No toca tus archivos.', '<button type="button" class="cfg-btn danger" id="cfgBorrar">Borrar</button>');
      h += '<h3 class="cfg-sub">Permisos del navegador</h3><div id="cfgPerms2" class="cfg-info">Consultando…</div>';
      h += nota('El acceso a cámara, micrófono o ubicación lo controla el navegador y el sistema del equipo; Domingo.tech OS no puede cambiarlo desde aquí.');
    }

    if (actual === 'ia') {
      h += '<h3>Inteligencia artificial</h3>';
      h += '<div id="cfgIA" class="cfg-info">Consultando…</div>';
      h += fila('Proveedor', 'Los modelos disponibles llegan a través de Puter.', '<button type="button" class="cfg-btn" id="cfgIAProbar">Probar conexión</button>');
      h += nota('El consumo de IA depende de tu cuenta de Puter. Si Puter no expone la cuota por la API, aquí no se inventa una cifra.');
    }

    b.innerHTML = h;
    cablear();
  }

  function cablear() {
    var b = document.getElementById('cfgBody');

    b.querySelectorAll('[data-pref]').forEach(function (el) {
      el.onclick = function () {
        prefs[el.getAttribute('data-pref')] = el.getAttribute('data-val');
        guardar(); aplicar(); pintar();
      };
    });

    var bg = document.getElementById('cfgBg');
    if (bg) bg.onclick = function () { var f = document.getElementById('bgFile'); if (f) f.click(); else if (window.DESK && window.DESK.openBg) window.DESK.openBg(); };
    var bgr = document.getElementById('cfgBgReset');
    if (bgr) bgr.onclick = function () {
      try { localStorage.removeItem('dg.desk.bg'); } catch (e) {}
      document.documentElement.style.removeProperty('--bg-img');
      document.body.classList.remove('has-bg');
      aviso('Fondo original restaurado');
    };

    if (actual === 'aplicaciones') cargarApps();
    if (actual === 'privacidad') cargarPermisos('cfgPerms2');
    if (actual === 'cuentas') cargarCuenta();
    if (actual === 'almacenamiento') cargarPuterUso();
    if (actual === 'ia') cargarIA();

    var abrir = document.getElementById('cfgArchivos');
    if (abrir) abrir.onclick = function () { location.href = 'https://dgtech-archivos.pages.dev/'; };
    var integ = document.getElementById('cfgInteg');
    if (integ) integ.onclick = function () { location.href = '/integraciones/'; };

    var borrar = document.getElementById('cfgBorrar');
    if (borrar) borrar.onclick = function () {
      if (!confirm('¿Borrar las preferencias y la lista de apps del escritorio de este equipo?')) return;
      try {
        ['dg.prefs', 'dg.desk.v2', 'dg.desk.bg', 'dg.instaladas', 'dgtech.installed', 'dgtech.library', 'dg.panel.default'].forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) {}
      location.reload();
    };

    var puter = document.getElementById('cfgPuter');
    if (puter) puter.onclick = function () { conectarPuter(); };
    var probar = document.getElementById('cfgIAProbar');
    if (probar) probar.onclick = function () { probarIA(probar); };
  }

  function aviso(t) { if (window.DESK && window.DESK.toast) window.DESK.toast(t); }

  function cargarApps() {
    var c = document.getElementById('cfgApps'); if (!c) return;
    Promise.all([appsCatalogo(), Promise.resolve(appsEscritorio())]).then(function (r) {
      var apps = r[0], items = r[1];
      var enEscritorio = {};
      items.forEach(function (it) {
        if (it.t === 'app') enEscritorio[it.s] = true;
        if (it.t === 'folder') (it.apps || []).forEach(function (s) { enEscritorio[s] = true; });
      });
      c.innerHTML = apps.map(function (a) {
        var dentro = !!enEscritorio[a.slug];
        var fijo = a.slug === 'tienda';
        return '<div class="cfg-app"><img src="' + (a.iconUrl || '/icons/' + a.slug + '.png') + '" alt="">' +
          '<div><b>' + a.name + '</b><i>' + (dentro ? (fijo ? 'En el escritorio · obligatoria' : 'En el escritorio') : 'Disponible en la Tienda') + '</i></div>' +
          (dentro ? (fijo ? '<span class="cfg-tag">Fija</span>' : '<button type="button" class="cfg-btn ghost" data-quitar="' + a.slug + '">Quitar</button>')
                  : '<button type="button" class="cfg-btn" data-instalar="' + a.slug + '">Instalar</button>') + '</div>';
      }).join('');
      c.querySelectorAll('[data-quitar]').forEach(function (el) {
        el.onclick = function () { quitarApp(el.getAttribute('data-quitar')); };
      });
      c.querySelectorAll('[data-instalar]').forEach(function (el) {
        el.onclick = function () { instalarApp(el.getAttribute('data-instalar')); };
      });
      cargarPermisos('cfgPerms');
    });
  }

  function quitarApp(slug) {
    try {
      var d = JSON.parse(localStorage.getItem('dg.desk.v2') || 'null') || { items: [] };
      d.items = (d.items || []).filter(function (it) { return !(it.t === 'app' && it.s === slug); });
      localStorage.setItem('dg.desk.v2', JSON.stringify(d));
      ['dgtech.installed', 'dgtech.library'].forEach(function (k) {
        var raw = localStorage.getItem(k);
        if (raw === null) return;
        try {
          var v = JSON.parse(raw);
          if (Array.isArray(v) && typeof v[0] === 'string') v = v.filter(function (x) { return x !== slug; });
          else if (Array.isArray(v)) v = v.filter(function (x) { return x && x.slug !== slug; });
          localStorage.setItem(k, JSON.stringify(v));
        } catch (e) {}
      });
      if (window.DESK) { window.DESK.setItems(d.items); window.DESK.save(); window.DESK.render(); }
      aviso('Aplicación quitada del escritorio');
      pintar();
    } catch (e) {}
  }

  function instalarApp(slug) {
    try {
      var d = JSON.parse(localStorage.getItem('dg.desk.v2') || 'null') || { items: [] };
      d.items = d.items || [];
      if (!d.items.some(function (it) { return it.t === 'app' && it.s === slug; })) d.items.push({ t: 'app', s: slug });
      localStorage.setItem('dg.desk.v2', JSON.stringify(d));
      var ins = []; try { ins = JSON.parse(localStorage.getItem('dgtech.installed') || '[]'); } catch (e) {}
      if (ins.indexOf(slug) < 0) ins.push(slug);
      localStorage.setItem('dgtech.installed', JSON.stringify(ins));
      if (window.DESK) { window.DESK.setItems(d.items); window.DESK.save(); window.DESK.render(); }
      aviso('Aplicación añadida al escritorio');
      pintar();
    } catch (e) {}
  }

  function cargarPermisos(id) {
    var c = document.getElementById(id); if (!c) return;
    var nombres = [['notifications', 'Notificaciones'], ['geolocation', 'Ubicación'], ['camera', 'Cámara'], ['microphone', 'Micrófono']];
    if (!navigator.permissions || !navigator.permissions.query) {
      c.innerHTML = '<div><span>Permisos</span><b>El navegador no expone su estado</b></div>';
      return;
    }
    var filas = [];
    Promise.all(nombres.map(function (n) {
      return navigator.permissions.query({ name: n[0] }).then(function (p) {
        return { n: n[1], s: p.state };
      }).catch(function () { return null; });
    })).then(function (res) {
      res.forEach(function (r) {
        if (!r) return;
        var txt = r.s === 'granted' ? 'Concedido' : r.s === 'denied' ? 'Bloqueado' : 'Preguntar';
        filas.push('<div><span>' + r.n + '</span><b>' + txt + '</b></div>');
      });
      c.innerHTML = filas.join('') || '<div><span>Permisos</span><b>No disponible</b></div>';
    });
  }

  /* ---------- Puter ---------- */
  function cargarPuter() {
    return new Promise(function (res) {
      if (window.puter) return res(true);
      var s = document.createElement('script');
      s.src = 'https://js.puter.com/v2/';
      s.onload = function () { res(!!window.puter); };
      s.onerror = function () { res(false); };
      document.head.appendChild(s);
    });
  }

  function cargarCuenta() {
    var c = document.getElementById('cfgCuenta'); if (!c) return;
    cargarPuter().then(function (ok) {
      if (!ok || !window.puter) {
        c.innerHTML = '<div><span>Sesión</span><b>Local, sin cuenta vinculada</b></div>';
        return;
      }
      var firmado = false;
      try { firmado = puter.auth.isSignedIn(); } catch (e) {}
      var est = document.getElementById('cfgPuterEstado');
      if (!firmado) {
        c.innerHTML = '<div><span>Sesión</span><b>Local, sin cuenta de Puter</b></div>';
        if (est) est.textContent = 'Sin conectar';
        return;
      }
      if (est) est.textContent = 'Conectado';
      puter.auth.getUser().then(function (u) {
        c.innerHTML = '<div><span>Nombre</span><b>' + (u.username || '—') + '</b></div>' +
          '<div><span>Correo</span><b>' + (u.email || '—') + '</b></div>' +
          '<div><span>Estado</span><b>Sesión de Puter activa</b></div>';
        var btn = document.getElementById('cfgPuter');
        if (btn) { btn.textContent = 'Cerrar sesión de Puter'; btn.onclick = function () { puter.auth.signOut().then(function () { location.reload(); }); }; }
      }).catch(function () {});
    });
  }

  function conectarPuter() {
    cargarPuter().then(function (ok) {
      if (!ok || !window.puter) { aviso('No se pudo cargar Puter'); return; }
      var firmado = false;
      try { firmado = puter.auth.isSignedIn(); } catch (e) {}
      if (firmado) { puter.auth.signOut().then(function () { location.reload(); }); return; }
      puter.auth.signIn().then(function () { location.reload(); }).catch(function () { aviso('No se completó la conexión con Puter'); });
    });
  }

  function cargarPuterUso() {
    var c = document.getElementById('cfgPuterUso'); if (!c) return;
    c.innerHTML = '<div><span>Puter</span><b>Conecta tu cuenta en Cuentas e identidad</b></div>';
  }

  function cargarIA() {
    var c = document.getElementById('cfgIA'); if (!c) return;
    cargarPuter().then(function (ok) {
      if (!ok || !window.puter) {
        c.innerHTML = '<div><span>Servicio</span><b>No disponible: Puter no cargó</b></div>';
        return;
      }
      var firmado = false;
      try { firmado = puter.auth.isSignedIn(); } catch (e) {}
      c.innerHTML = '<div><span>Proveedor</span><b>Puter AI</b></div>' +
        '<div><span>Sesión</span><b>' + (firmado ? 'Conectada' : 'Sin conectar') + '</b></div>' +
        '<div><span>Consumo</span><b>Puter no publica la cuota por la API</b></div>';
    });
  }

  function probarIA(btn) {
    btn.disabled = true; btn.textContent = 'Probando…';
    cargarPuter().then(function (ok) {
      if (!ok || !window.puter) { btn.disabled = false; btn.textContent = 'Probar conexión'; aviso('Puter no está disponible'); return; }
      puter.ai.chat('Responde solo: ok', { model: 'gpt-4o-mini' }).then(function (r) {
        var t = r && (r.message ? r.message.content : r);
        aviso('Conexión de IA correcta');
        var c = document.getElementById('cfgIA');
        if (c) c.insertAdjacentHTML('afterbegin', '<div><span>Última prueba</span><b>' + String(t).slice(0, 40) + '</b></div>');
        btn.disabled = false; btn.textContent = 'Probar conexión';
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Probar conexión';
        aviso('La prueba de IA falló: revisa tu sesión de Puter');
      });
    });
  }

  /* ---------- abrir / cerrar ---------- */
  function abrir(sec) {
    actual = sec || 'personalizacion';
    var m = document.getElementById('cfg');
    if (!m) {
      m = document.createElement('div');
      m.id = 'cfg'; m.className = 'cfg';
      document.body.appendChild(m);
    }
    m.innerHTML = html();
    m.classList.add('on');
    document.getElementById('cfgX').onclick = cerrar;
    m.onclick = function (e) { if (e.target === m) cerrar(); };
    m.querySelectorAll('[data-sec]').forEach(function (b) {
      b.onclick = function () {
        actual = b.getAttribute('data-sec');
        m.querySelectorAll('[data-sec]').forEach(function (x) { x.classList.toggle('on', x === b); });
        pintar();
      };
    });
    pintar();
  }
  function cerrar() {
    var m = document.getElementById('cfg');
    if (!m) return;
    m.classList.remove('on');
    /* deja que la animacion de salida termine antes de vaciar */
    setTimeout(function () { if (!m.classList.contains('on')) m.innerHTML = ''; }, 340);
  }

  window.DGCONFIG = { abrir: abrir, cerrar: cerrar, prefs: function () { return prefs; } };

  /* arranque */
  leer(); aplicar();
  setInterval(function () { if (document.getElementById('pcClock')) pintarReloj(); }, 1000);
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (prefs.tema === 'auto') aplicar(); }); } catch (e) {}
})();
