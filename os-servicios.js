/* Centro de notificaciones y puente con los servicios centrales de Domingo.tech OS.
   Todo lo que avisan Calendario, Mapa, Archivos y las demás apps cae aquí. */
(function () {
  'use strict';
  if (window.__dgServicios) return;
  window.__dgServicios = 1;

  var D = window.DTOS;
  var avisos = [];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function hace(iso) {
    var m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return 'ahora';
    if (m < 60) return 'hace ' + m + ' min';
    var h = Math.floor(m / 60);
    if (h < 24) return 'hace ' + h + ' h';
    return 'hace ' + Math.floor(h / 24) + ' d';
  }

  /* ---------------- estructura ---------------- */
  function montar() {
    if (document.getElementById('ntBtn')) return;

    var btn = document.createElement('button');
    btn.id = 'ntBtn';
    btn.className = 'nt-btn';
    btn.setAttribute('aria-label', 'Notificaciones');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg><i id="ntDot"></i>';

    var status = document.querySelector('.pc-status');
    if (status) status.appendChild(btn);
    else { btn.classList.add('nt-flotante'); document.body.appendChild(btn); }

    var panel = document.createElement('aside');
    panel.id = 'ntPanel';
    panel.className = 'nt-panel';
    panel.innerHTML =
      '<header><h3>Notificaciones</h3><div class="nt-acc">' +
      '<button id="ntLeer" title="Marcar como leídas">Leídas</button>' +
      '<button id="ntLimpiar" title="Vaciar">Limpiar</button>' +
      '<button id="ntCerrar" title="Cerrar">✕</button></div></header>' +
      '<div class="nt-lista" id="ntLista"></div>';
    document.body.appendChild(panel);

    btn.onclick = function (e) { e.stopPropagation(); abrir(); };
    panel.querySelector('#ntCerrar').onclick = cerrar;
    panel.querySelector('#ntLeer').onclick = function () { D && D.notificaciones.leer('todos').then(pintar); };
    panel.querySelector('#ntLimpiar').onclick = function () { D && D.notificaciones.limpiar().then(pintar); };
  }

  function abrir() {
    montar();
    var p = document.getElementById('ntPanel');
    p.classList.add('on');
    if (D) D.notificaciones.leer('todos').then(function (l) { avisos = l || []; pintar(); });
  }
  function cerrar() {
    var p = document.getElementById('ntPanel');
    if (p) p.classList.remove('on');
  }

  /* ---------------- pintura ---------------- */
  function pintar() {
    var lista = document.getElementById('ntLista');
    var dot = document.getElementById('ntDot');
    if (!lista) return;

    var sinLeer = avisos.filter(function (a) { return !a.leido; }).length;
    if (dot) { dot.style.display = sinLeer ? 'block' : 'none'; dot.textContent = sinLeer > 9 ? '9+' : (sinLeer || ''); }

    if (!avisos.length) {
      lista.innerHTML = '<div class="nt-vacio">Sin notificaciones por ahora.<br><span>El Calendario y las aplicaciones avisarán aquí.</span></div>';
      return;
    }
    lista.innerHTML = avisos.map(function (a) {
      var icono = a.app === 'calendario' ? '📅' : a.app === 'mapa' ? '📍' : a.app === 'archivos' ? '🗂️' : '🔔';
      return '<div class="nt-item' + (a.leido ? '' : ' nuevo') + '">' +
        '<div class="nt-ico">' + icono + '</div>' +
        '<div class="nt-txt"><b>' + esc(a.titulo) + '</b>' +
        (a.cuerpo ? '<span>' + esc(a.cuerpo) + '</span>' : '') +
        '<small>' + esc(a.app) + ' · ' + hace(a.fecha) + '</small></div></div>';
    }).join('');
  }

  function cargar() {
    if (!D) return;
    D.notificaciones.lista().then(function (l) { avisos = l || []; pintar(); });
  }

  /* ---------------- arranque ---------------- */
  function iniciar() {
    montar();
    cargar();
    if (D) {
      D.on('notificaciones', function (l) { avisos = l || []; pintar(); });
      /* recordatorios del calendario mientras el escritorio está abierto */
      setTimeout(function () { D.calendario.revisarRecordatorios().then(cargar); }, 4000);
      setInterval(function () { D.calendario.revisarRecordatorios().then(function (n) { if (n && n.length) cargar(); }); }, 90000);
    }
    document.addEventListener('click', function (e) {
      var p = document.getElementById('ntPanel');
      if (!p || !p.classList.contains('on')) return;
      if (e.target.closest('#ntPanel') || e.target.closest('#ntBtn')) return;
      cerrar();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
