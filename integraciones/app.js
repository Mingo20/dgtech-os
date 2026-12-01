/* Centro de integraciones · Domingo.tech OS
   Interfaz del Bridge: registro, capacidades, permisos, automatizaciones,
   propuestas de IA e historial. Todo lo que se ve sale del servicio real. */
(function () {
  'use strict';

  var B = window.DTBRIDGE;
  var $ = function (s) { return document.querySelector(s); };
  var S = { apps: [], grants: [], flujos: [], resumen: {} };

  function aviso(t) {
    var a = $('#aviso'); a.textContent = t; a.classList.add('on');
    clearTimeout(a._t); a._t = setTimeout(function () { a.classList.remove('on'); }, 2600);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fecha(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      return d.toLocaleString('es-DO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return iso; }
  }
  function permisoDe(app, cap) {
    var g = S.grants.filter(function (x) { return x.app_slug === app && x.capability === cap; })[0];
    return !!(g && g.granted);
  }

  /* ---------------- carga ---------------- */
  function cargar() {
    return B.catalogo().then(function (r) {
      if (!r.ok) throw new Error(r.error || 'El Bridge no respondio');
      S.apps = r.apps || [];
      S.grants = r.grants || [];
      S.flujos = r.flujos || [];
      S.resumen = r.resumen || {};
      $('#punto').classList.add('on');
      $('#estadoTxt').textContent = 'Conectado';
      pintarResumen(); pintarApps(); pintarFlujos(); rellenarSelects();
    }).catch(function (e) {
      $('#punto').classList.remove('on');
      $('#estadoTxt').textContent = 'Sin conexion';
      $('#listaApps').innerHTML = '<div class="vacio">No se pudo conectar con el Bridge: ' + esc(e.message) + '</div>';
    });
  }

  function pintarResumen() {
    $('#rApps').textContent = S.resumen.apps || S.apps.length;
    $('#rCaps').textContent = S.resumen.capacidades || 0;
    $('#rPerm').textContent = S.resumen.permisos || 0;
    $('#rFlujos').textContent = S.flujos.length;
  }

  function pintarApps() {
    if (!S.apps.length) { $('#listaApps').innerHTML = '<div class="vacio">Sin aplicaciones registradas.</div>'; return; }
    $('#listaApps').innerHTML = S.apps.map(function (a) {
      var caps = (a.capabilities || []).map(function (c) {
        var on = permisoDe(a.slug, c.id);
        return '<div class="cap">'
          + '<div><b>' + esc(c.nombre || c.id) + '</b><small>' + esc(c.descripcion || c.id)
          + (c.sensible ? ' · dato sensible' : '') + '</small></div>'
          + '<div class="acc">'
          + '<button class="cambia ' + (on ? 'on' : '') + '" data-app="' + esc(a.slug) + '" data-cap="' + esc(c.id) + '" '
          + 'aria-label="Autorizar ' + esc(c.id) + '"></button>'
          + '<button class="btn ghost" data-probar="' + esc(a.slug) + '" data-probarcap="' + esc(c.id) + '">Probar</button>'
          + '</div></div>';
      }).join('');
      var emits = (a.emits || []).join(', ') || 'ninguno';
      return '<article class="app" data-slug="' + esc(a.slug) + '">'
        + '<div class="app-cab"><img src="' + esc(a.icon || '/logo-64.png') + '" alt="" onerror="this.src=\'/logo-64.png\'">'
        + '<div><h3>' + esc(a.name) + '</h3><p>' + esc(a.domain || '') + ' · v' + esc(a.version || '1.0.0')
        + ' · emite: ' + esc(emits) + '</p></div>'
        + '<div class="der"><span class="et ' + (a.status === 'installed' ? 'ok' : 'no') + '">'
        + (a.status === 'installed' ? 'Instalada' : esc(a.status)) + '</span>'
        + '<span class="et">' + (a.capabilities || []).length + ' capacidades</span></div></div>'
        + '<div class="caps">' + (caps || '<div class="vacio">Sin capacidades declaradas.</div>') + '</div>'
        + '</article>';
    }).join('');

    $('#listaApps').querySelectorAll('.app-cab').forEach(function (cab) {
      cab.onclick = function () { cab.parentElement.classList.toggle('abierta'); };
    });
    $('#listaApps').querySelectorAll('.cambia').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var app = b.getAttribute('data-app'), cap = b.getAttribute('data-cap');
        var nuevo = !b.classList.contains('on');
        b.disabled = true;
        B.permiso(app, cap, nuevo).then(function (r) {
          b.disabled = false;
          if (!r.ok) { aviso('No se pudo cambiar el permiso'); return; }
          b.classList.toggle('on', nuevo);
          aviso((nuevo ? 'Permiso concedido: ' : 'Permiso revocado: ') + app + '.' + cap);
          cargar();
        }).catch(function () { b.disabled = false; aviso('Error de conexion'); });
      };
    });
    $('#listaApps').querySelectorAll('[data-probar]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var target = b.getAttribute('data-probar'), cap = b.getAttribute('data-probarcap');
        B.accion('centro-integraciones', target, cap, { prueba: true, origen: 'Centro de integraciones' })
          .then(function (r) {
            if (r.ok) aviso('Accion enviada a ' + target + ' (' + cap + ')');
            else aviso(r.requiere_permiso ? 'Necesita tu autorizacion para ' + cap : (r.error || 'No se pudo ejecutar'));
            cargar();
          }).catch(function () { aviso('Error de conexion'); });
      };
    });
  }

  function pintarFlujos() {
    if (!S.flujos.length) {
      $('#listaFlujos').innerHTML = '<div class="vacio">Todavia no hay automatizaciones. Crea una abajo o pide una a la IA.</div>';
      return;
    }
    $('#listaFlujos').innerHTML = S.flujos.map(function (f) {
      var pasos = (f.actions || []).map(function (a) {
        var on = permisoDe(a.target, a.capability);
        return '<span class="paso ' + (on ? 'dis' : '') + '">' + esc(a.target) + '.' + esc(a.capability) + '</span>';
      }).join('<span class="flecha">→</span>');
      return '<article class="flujo" data-id="' + esc(f.id) + '">'
        + '<h3>' + esc(f.name) + (f.created_by_ai ? ' <span class="et">IA</span>' : '') + '</h3>'
        + '<p>' + esc(f.description || '') + '</p>'
        + '<div class="cadena"><span class="paso">' + esc(f.trigger?.topic || 'manual') + '</span>'
        + '<span class="flecha">→</span>' + pasos + '</div>'
        + '<div class="acc">'
        + '<button class="cambia ' + (f.enabled ? 'on' : '') + '" data-flujo="' + esc(f.id) + '" aria-label="Activar"></button>'
        + '<button class="btn" data-ejecutar="' + esc(f.id) + '">Ejecutar ahora</button>'
        + '<button class="btn ghost" data-borrar="' + esc(f.id) + '">Borrar</button>'
        + '<span class="hora" style="margin-left:auto;color:var(--suave);font-size:11.5px">'
        + (f.runs ? f.runs + ' ejecuciones · ' + fecha(f.last_run) : 'sin ejecutar') + '</span>'
        + '</div></article>';
    }).join('');

    $('#listaFlujos').querySelectorAll('[data-flujo]').forEach(function (b) {
      b.onclick = function () {
        var on = !b.classList.contains('on');
        B.flujoAlternar(b.getAttribute('data-flujo'), on).then(function (r) {
          if (r.ok) { b.classList.toggle('on', on); aviso(on ? 'Automatizacion activada' : 'Automatizacion desactivada'); cargar(); }
          else aviso('No se pudo cambiar');
        });
      };
    });
    $('#listaFlujos').querySelectorAll('[data-ejecutar]').forEach(function (b) {
      b.onclick = function () {
        b.disabled = true;
        B.flujoEjecutar(b.getAttribute('data-ejecutar'), { prueba: true }).then(function (r) {
          b.disabled = false;
          if (!r.ok) { aviso(r.error || 'No se pudo ejecutar'); return; }
          var denegadas = (r.acciones || []).filter(function (x) { return x.estado === 'denegado'; });
          aviso(denegadas.length ? 'Ejecutada con permisos pendientes (' + denegadas.length + ')' : 'Automatizacion ejecutada');
          cargar();
        }).catch(function () { b.disabled = false; aviso('Error de conexion'); });
      };
    });
    $('#listaFlujos').querySelectorAll('[data-borrar]').forEach(function (b) {
      b.onclick = function () {
        B.flujoBorrar(b.getAttribute('data-borrar')).then(function (r) {
          if (r.ok) { aviso('Automatizacion borrada'); cargar(); } else aviso('No se pudo borrar');
        });
      };
    });
  }

  function rellenarSelects() {
    var opciones = S.apps.map(function (a) { return '<option value="' + esc(a.slug) + '">' + esc(a.name) + '</option>'; }).join('');
    $('#fSource').innerHTML = opciones;
    $('#pSource').innerHTML = '<option value="centro-integraciones">Centro de integraciones</option>' + opciones;
    $('#pTarget').innerHTML = opciones;
    actualizarCaps();
  }
  function actualizarCaps() {
    var t = $('#pTarget').value;
    var app = S.apps.filter(function (a) { return a.slug === t; })[0];
    $('#pCap').innerHTML = ((app && app.capabilities) || []).map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.nombre || c.id) + '</option>';
    }).join('') || '<option value="">sin capacidades</option>';
  }

  /* ---------------- historial ---------------- */
  function pintarHistorial() {
    $('#listaHist').innerHTML = '<div class="vacio">Cargando…</div>';
    B.historial().then(function (r) {
      var acciones = r.acciones || [];
      var eventos = (r.eventos || []).slice(0, 12);
      if (!acciones.length && !eventos.length) { $('#listaHist').innerHTML = '<div class="vacio">Sin movimientos todavia.</div>'; return; }
      $('#listaHist').innerHTML =
        '<h3 style="font-size:13px;margin:0 0 8px">Acciones entre aplicaciones</h3>'
        + (acciones.length ? acciones.map(function (a) {
          var clase = a.status === 'denegado' ? 'no' : 'ok';
          return '<div class="fila"><span class="quien">' + esc(a.source) + ' → ' + esc(a.target) + '</span>'
            + '<span>' + esc(a.capability) + '</span>'
            + '<span class="et ' + clase + '">' + esc(a.status) + '</span>'
            + '<span class="hora">' + fecha(a.created_date) + '</span></div>';
        }).join('') : '<div class="vacio">Sin acciones.</div>')
        + '<h3 style="font-size:13px;margin:18px 0 8px">Eventos recientes</h3>'
        + (eventos.length ? eventos.map(function (e) {
          return '<div class="fila"><span class="quien">' + esc(e.topic) + '</span>'
            + '<span>' + esc(e.source) + (e.target ? ' → ' + esc(e.target) : '') + '</span>'
            + '<span class="et">' + esc(e.status) + '</span>'
            + '<span class="hora">' + fecha(e.created_date) + '</span></div>';
        }).join('') : '<div class="vacio">Sin eventos.</div>');
    });
  }

  /* ---------------- formularios ---------------- */
  $('#formFlujo').onsubmit = function (e) {
    e.preventDefault();
    var lineas = $('#fAcciones').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lineas.length) { aviso('Agrega al menos una accion'); return; }
    var acciones = lineas.map(function (l) {
      var p = l.split('.');
      return { target: p[0].trim(), capability: p[1] ? p[1].trim() : '', input: {} };
    });
    B.flujoCrear({
      name: $('#fNombre').value.trim(),
      description: 'Creada desde el Centro de integraciones',
      trigger: { topic: $('#fTopic').value.trim(), source: $('#fSource').value },
      actions: acciones, enabled: true,
    }).then(function (r) {
      if (!r.ok) { aviso(r.error || 'No se pudo crear'); return; }
      aviso('Automatizacion creada');
      $('#formFlujo').reset();
      cargar();
    });
  };

  $('#formIA').onsubmit = function (e) {
    e.preventDefault();
    var texto = $('#iaTexto').value.trim();
    if (!texto) { aviso('Escribe que quieres automatizar'); return; }
    var btn = $('#formIA').querySelector('button');
    btn.disabled = true; btn.textContent = 'Pensando…';
    B.iaProponer(texto).then(function (r) {
      btn.disabled = false; btn.textContent = 'Proponer';
      if (!r.ok) { aviso(r.error || 'No se pudo proponer'); return; }
      var p = r.propuesta || {};
      if (p.error) { $('#iaResultado').innerHTML = '<div class="propuesta"><h4>Sin propuesta</h4><p style="font-size:12.5px;color:var(--suave)">' + esc(p.error) + '</p></div>'; return; }
      var acciones = (p.actions || []).map(function (a) {
        return '<li><b>' + esc(a.target) + '.' + esc(a.capability) + '</b> · ' + esc(JSON.stringify(a.input || {})) + '</li>';
      }).join('');
      var perms = (r.permisos_necesarios || []).map(function (x) { return x.app_slug + '.' + x.capability; }).join(', ');
      $('#iaResultado').innerHTML = '<div class="propuesta">'
        + '<h4>' + esc(p.name || 'Propuesta') + ' <span class="et">' + esc(r.motor === 'ia' ? 'IA' : 'reglas') + '</span></h4>'
        + '<p style="font-size:12.5px;color:var(--suave);margin:0">' + esc(p.description || '') + '</p>'
        + '<p style="font-size:12.5px;margin:8px 0 0">Dispara: <b>' + esc(p.trigger?.topic || '—') + '</b> desde <b>' + esc(p.trigger?.source || '—') + '</b></p>'
        + '<ul>' + acciones + '</ul>'
        + '<p style="font-size:12px;color:var(--suave);margin:10px 0 0">Permisos que necesitara: ' + esc(perms || 'ninguno') + '</p>'
        + '<div class="acciones-form" style="margin-top:12px">'
        + '<button class="btn pri" id="iaActivar">Autorizar y activar</button>'
        + '<button class="btn ghost" id="iaDescartar">Descartar</button></div></div>';

      $('#iaDescartar').onclick = function () { $('#iaResultado').innerHTML = ''; };
      $('#iaActivar').onclick = function () {
        var b = $('#iaActivar'); b.disabled = true; b.textContent = 'Autorizando…';
        var pedidos = (r.permisos_necesarios || []).map(function (x) { return B.permiso(x.app_slug, x.capability, true); });
        Promise.all(pedidos).then(function () {
          return B.flujoCrear({
            name: p.name || 'Automatizacion propuesta', description: p.description || '',
            trigger: p.trigger, actions: p.actions, enabled: true, created_by_ai: true,
          });
        }).then(function (rr) {
          b.disabled = false; b.textContent = 'Autorizar y activar';
          if (!rr || !rr.ok) { aviso('No se pudo activar'); return; }
          aviso('Permisos autorizados y automatizacion activa');
          $('#iaResultado').innerHTML = '';
          cargar();
          document.querySelector('.tab[data-p="flujos"]').click();
        });
      };
    }).catch(function () { btn.disabled = false; btn.textContent = 'Proponer'; aviso('Error de conexion'); });
  };

  $('#formPrueba').onsubmit = function (e) {
    e.preventDefault();
    var input = {};
    try { input = JSON.parse($('#pInput').value || '{}'); } catch (err) { aviso('Los datos deben ser JSON valido'); return; }
    B.accion($('#pSource').value, $('#pTarget').value, $('#pCap').value, input).then(function (r) {
      if (r.ok) aviso('Accion entregada a ' + r.target);
      else aviso(r.requiere_permiso ? 'Esa capacidad necesita tu autorizacion' : (r.error || 'No se pudo ejecutar'));
    });
  };
  $('#btnEvento').onclick = function () {
    var t = prompt('Evento a publicar (por ejemplo venta.credito)', 'venta.credito');
    if (!t) return;
    B.publicar(t, { prueba: true, origen: 'Centro de integraciones' }, { source: $('#pSource').value })
      .then(function (r) {
        if (!r.ok) { aviso(r.error || 'No se pudo publicar'); return; }
        var n = (r.flujos_ejecutados || []).length;
        aviso(n ? 'Evento publicado · ' + n + ' automatizacion(es) ejecutada(s)' : 'Evento publicado · sin automatizaciones suscritas');
      });
  };

  $('#pTarget').onchange = actualizarCaps;

  /* ---------------- pestañas ---------------- */
  document.querySelectorAll('.tab').forEach(function (t) {
    t.onclick = function () {
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('on'); });
      document.querySelectorAll('.panel').forEach(function (x) { x.classList.remove('on'); });
      t.classList.add('on');
      var p = document.getElementById('p-' + t.getAttribute('data-p'));
      if (p) p.classList.add('on');
      if (t.getAttribute('data-p') === 'hist') pintarHistorial();
    };
  });

  cargar();
  setInterval(function () { if (!$('#p-hist').classList.contains('on')) cargar(); }, 45000);
})();
