/* Calendario · Domingo.tech OS
   Habla con el servicio central DTOS.calendario. Los eventos que crean otras
   aplicaciones aparecen aquí y viceversa. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var D = window.DTOS;

  var S = {
    vista: localStorage.getItem('dgcal.vista') || 'mes',
    ref: new Date(),
    eventos: [],
    editando: null
  };

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function aviso(t) {
    var a = $('#aviso'); a.textContent = t; a.classList.add('on');
    clearTimeout(a._t); a._t = setTimeout(function () { a.classList.remove('on'); }, 2600);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hhmm(iso) { var d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function mismoDia(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

  /* ---------------- datos ---------------- */
  function cargar() {
    if (!D) { aviso('El servicio central no cargó'); return; }
    D.calendario.eventos().then(function (lista) {
      S.eventos = lista || [];
      pintar();
    }).catch(function (e) { aviso('No se pudieron leer los eventos: ' + e.message); });
  }

  function estado() {
    if (!D) return;
    D.sesion().then(function (s) {
      var e = $('#estado');
      e.querySelector('span').textContent = s.conectado ? 'Sincronizado con Puter' : 'Solo en este dispositivo';
      e.querySelector('i').style.background = s.conectado ? '#22a06b' : '#e0a11b';
    });
  }

  /* ---------------- pintura ---------------- */
  function pintar() {
    var t = $('#titulo');
    if (S.vista === 'mes') {
      t.textContent = MESES[S.ref.getMonth()] + ' ' + S.ref.getFullYear();
      $('#vistaMes').hidden = false; $('#vistaAgenda').hidden = true;
      pintarMes();
    } else {
      t.textContent = 'Agenda';
      $('#vistaMes').hidden = true; $('#vistaAgenda').hidden = false;
      pintarAgenda();
    }
    pintarProximos();
    pintarChoques();
  }

  function pintarMes() {
    var cont = $('#cuadricula');
    cont.innerHTML = '';
    var y = S.ref.getFullYear(), m = S.ref.getMonth();
    var primero = new Date(y, m, 1);
    var inicio = (primero.getDay() + 6) % 7; /* lunes primero */
    var dias = new Date(y, m + 1, 0).getDate();
    var hoy = new Date();
    var celdaIni = new Date(y, m, 1 - inicio);

    for (var i = 0; i < 42; i++) {
      var d = new Date(celdaIni.getFullYear(), celdaIni.getMonth(), celdaIni.getDate() + i);
      var c = document.createElement('div');
      c.className = 'celda' + (d.getMonth() !== m ? ' fuera' : '') + (mismoDia(d, hoy) ? ' hoy' : '');
      var num = document.createElement('div'); num.className = 'num'; num.textContent = d.getDate();
      c.appendChild(num);

      var delDia = S.eventos.filter(function (e) { return mismoDia(new Date(e.inicio), d); });
      delDia.slice(0, 3).forEach(function (e) {
        var p = document.createElement('div');
        p.className = 'p ' + (e.categoria || '');
        p.textContent = (e.todoElDia ? '' : hhmm(e.inicio) + ' ') + e.titulo;
        p.onclick = function (ev) { ev.stopPropagation(); abrirEdicion(e); };
        c.appendChild(p);
      });
      if (delDia.length > 3) {
        var mas = document.createElement('div'); mas.className = 'mas'; mas.textContent = '+' + (delDia.length - 3) + ' más';
        c.appendChild(mas);
      }
      c.onclick = function (fecha) { return function () { nuevoEn(fecha); }; }(d);
      cont.appendChild(c);
    }
  }

  function pintarAgenda() {
    var cont = $('#vistaAgenda');
    var desde = new Date(); desde.setHours(0, 0, 0, 0);
    var lista = S.eventos.filter(function (e) { return new Date(e.inicio) >= desde; })
      .sort(function (a, b) { return new Date(a.inicio) - new Date(b.inicio); });

    if (!lista.length) {
      cont.innerHTML = '<div class="vacio" style="padding:28px 8px">No hay compromisos próximos. Crea uno con «Nuevo evento» o deja que otra aplicación lo envíe al Calendario.</div>';
      return;
    }
    cont.innerHTML = '';
    var porDia = {};
    lista.forEach(function (e) {
      var k = ymd(new Date(e.inicio));
      (porDia[k] = porDia[k] || []).push(e);
    });
    Object.keys(porDia).sort().forEach(function (k) {
      var d = new Date(k + 'T12:00:00');
      var g = document.createElement('div'); g.className = 'grupo';
      var h = document.createElement('h3');
      var hoy = new Date();
      h.textContent = (mismoDia(d, hoy) ? 'Hoy · ' : '') + DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()];
      g.appendChild(h);

      porDia[k].forEach(function (e) {
        var f = document.createElement('div'); f.className = 'fila';
        var hora = document.createElement('div'); hora.className = 'hora'; hora.textContent = e.todoElDia ? 'Todo' : hhmm(e.inicio);
        var cuerpo = document.createElement('div'); cuerpo.className = 'cuerpo';
        var b = document.createElement('b'); b.textContent = e.titulo;
        var sp = document.createElement('span');
        sp.textContent = [e.lugar, e.app ? 'desde ' + e.app : ''].filter(Boolean).join(' · ');
        cuerpo.appendChild(b); if (sp.textContent) cuerpo.appendChild(sp);
        var etq = document.createElement('span'); etq.className = 'etq'; etq.textContent = e.categoria || 'general';
        var x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.title = 'Eliminar';
        x.onclick = function (ev) {
          ev.stopPropagation();
          if (!confirm('¿Eliminar «' + e.titulo + '»?')) return;
          D.calendario.borrar(e.id).then(function () { aviso('Evento eliminado'); cargar(); });
        };
        f.appendChild(hora); f.appendChild(cuerpo); f.appendChild(etq); f.appendChild(x);
        f.onclick = function () { abrirEdicion(e); };
        g.appendChild(f);
      });
      cont.appendChild(g);
    });
  }

  function pintarProximos() {
    var cont = $('#prox');
    var ahora = Date.now();
    var lista = S.eventos.filter(function (e) { return new Date(e.inicio).getTime() >= ahora - 3600e3; })
      .sort(function (a, b) { return new Date(a.inicio) - new Date(b.inicio); }).slice(0, 8);

    if (!lista.length) { cont.innerHTML = '<div class="vacio">Sin compromisos próximos.</div>'; return; }
    cont.innerHTML = '';
    lista.forEach(function (e) {
      var d = new Date(e.inicio);
      var b = document.createElement('button'); b.className = 'ev';
      var hoy = new Date();
      var dia = mismoDia(d, hoy) ? 'Hoy' : (DIAS[d.getDay()] + ' ' + d.getDate());
      b.innerHTML = '<b>' + esc(e.titulo) + '</b><span>' + dia + ' · ' + hhmm(e.inicio) + (e.lugar ? ' · ' + esc(e.lugar) : '') + '</span>';
      b.onclick = function () { abrirEdicion(e); };
      cont.appendChild(b);
    });
  }

  function pintarChoques() {
    var c = $('#alertaChoques');
    var futuros = S.eventos.filter(function (e) { return new Date(e.inicio) >= new Date(Date.now() - 864e5); });
    var ch = D && D.calendario.choques ? D.calendario.choques(futuros) : [];
    if (!ch.length) { c.innerHTML = ''; return; }
    c.innerHTML = '<div class="alerta"><b>Ojo:</b> ' + ch.length + ' choque' + (ch.length > 1 ? 's' : '') +
      ' de horario. ' + esc(ch[0][0].titulo) + ' se cruza con ' + esc(ch[0][1].titulo) + '.</div>';
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ---------------- alta y edición ---------------- */
  function nuevoEn(fecha) {
    S.editando = null;
    $('#cajaTitulo').textContent = 'Nuevo evento';
    $('#fTitulo').value = '';
    $('#fFecha').value = ymd(fecha || new Date());
    $('#fHora').value = '09:00';
    $('#fDur').value = '60';
    $('#fRec').value = '30';
    $('#fLugar').value = '';
    $('#fApp').value = 'calendario';
    $('#fNotas').value = '';
    $('#velo').classList.add('on');
    setTimeout(function () { $('#fTitulo').focus(); }, 120);
  }

  function abrirEdicion(e) {
    S.editando = e;
    var d = new Date(e.inicio);
    $('#cajaTitulo').textContent = 'Editar evento';
    $('#fTitulo').value = e.titulo || '';
    $('#fFecha').value = ymd(d);
    $('#fHora').value = hhmm(e.inicio);
    var min = 60;
    if (e.fin) min = Math.max(15, Math.round((new Date(e.fin) - d) / 60000));
    $('#fDur').value = String([30, 60, 90, 120].indexOf(min) >= 0 ? min : 60);
    $('#fRec').value = String(e.recordatorio || 30);
    $('#fLugar').value = e.lugar || '';
    $('#fApp').value = e.app || 'calendario';
    $('#fNotas').value = e.notas || '';
    $('#velo').classList.add('on');
  }

  function cerrar() { $('#velo').classList.remove('on'); }

  function guardar() {
    var titulo = $('#fTitulo').value.trim();
    if (!titulo) { aviso('Ponle un título al evento'); $('#fTitulo').focus(); return; }
    var fecha = $('#fFecha').value, hora = $('#fHora').value || '09:00';
    if (!fecha) { aviso('Elige la fecha'); return; }
    var inicio = new Date(fecha + 'T' + hora + ':00');
    var dur = parseInt($('#fDur').value, 10) || 60;
    var fin = new Date(inicio.getTime() + dur * 60000);
    var datos = {
      titulo: titulo,
      inicio: inicio.toISOString(),
      fin: fin.toISOString(),
      lugar: $('#fLugar').value.trim(),
      notas: $('#fNotas').value.trim(),
      app: $('#fApp').value,
      recordatorio: parseInt($('#fRec').value, 10),
      categoria: $('#fApp').value === 'panel' ? 'factura' : ($('#fApp').value === 'pedipos' ? 'gestion' : 'general')
    };
    var btn = $('#guardar'); btn.disabled = true; btn.textContent = 'Guardando…';

    var p = S.editando ? D.calendario.actualizar(S.editando.id, datos) : D.calendario.crear(datos);
    p.then(function () {
      btn.disabled = false; btn.textContent = 'Guardar';
      cerrar(); aviso(S.editando ? 'Evento actualizado' : 'Evento creado'); cargar();
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = 'Guardar';
      aviso('No se pudo guardar: ' + e.message);
    });
  }

  /* ---------------- cableado ---------------- */
  function cablear() {
    $('#nuevo').onclick = function () { nuevoEn(new Date()); };
    $('#cancelar').onclick = cerrar;
    $('#velo').onclick = function (e) { if (e.target === $('#velo')) cerrar(); };
    $('#guardar').onclick = guardar;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') cerrar();
      if (e.key === 'Enter' && $('#velo').classList.contains('on') && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); guardar(); }
    });

    $('#prev').onclick = function () {
      if (S.vista === 'mes') S.ref = new Date(S.ref.getFullYear(), S.ref.getMonth() - 1, 1);
      pintar();
    };
    $('#next').onclick = function () {
      if (S.vista === 'mes') S.ref = new Date(S.ref.getFullYear(), S.ref.getMonth() + 1, 1);
      pintar();
    };
    $('#hoy').onclick = function () { S.ref = new Date(); pintar(); };

    $$('.vistas button').forEach(function (b) {
      b.onclick = function () {
        $$('.vistas button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        S.vista = b.getAttribute('data-v');
        localStorage.setItem('dgcal.vista', S.vista);
        pintar();
      };
    });
    if (S.vista === 'agenda') {
      $$('.vistas button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === 'agenda'); });
    }

    /* cambios que llegan de otras aplicaciones */
    if (D) {
      D.on('calendario:cambio', function () { cargar(); });
      D.on('notificaciones', function () {});
    }
    window.addEventListener('focus', function () { cargar(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) cargar(); });
  }

  /* ---------------- Bridge: acciones de otras aplicaciones ---------------- */
  function consumirPuente() {
    if (!window.DTBRIDGE) return Promise.resolve();
    return window.DTBRIDGE.bandeja('calendario').then(function (r) {
      var eventos = (r && r.eventos) || [];
      if (!eventos.length) return;
      var tareas = eventos
        .filter(function (e) { return e.topic === 'accion:crear_evento'; })
        .map(function (e) {
          var p = e.payload || {};
          return D.calendario.crear({
            titulo: p.titulo || 'Compromiso',
            inicio: p.inicio || new Date().toISOString(),
            lugar: p.lugar || '',
            notas: p.contexto ? 'Origen: ' + (p.contexto.source || 'otra app') : 'Desde el Bridge',
            app: (p.contexto && p.contexto.source) || 'bridge',
            categoria: 'trabajo',
          });
        });
      return Promise.all(tareas).then(function () {
        if (tareas.length) { cargar(); aviso(tareas.length + ' compromiso(s) recibido(s) del sistema'); }
      });
    }).catch(function () { /* si el Bridge no responde, la agenda sigue igual */ });
  }

  cablear();
  cargar();
  estado();
  consumirPuente();
  setInterval(consumirPuente, 60000);
  setInterval(function () {
    if (!D) return;
    D.calendario.revisarRecordatorios().then(function (n) { if (n && n.length) aviso('Recordatorio: ' + n[0].titulo); });
  }, 60000);
  setTimeout(function () { if (D) D.calendario.revisarRecordatorios(); }, 2500);
})();
