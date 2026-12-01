/* Mapa · Domingo.tech OS
   Servicio de ubicación. Lee los compromisos del Calendario central, guarda tus
   lugares y calcula distancias reales desde tu posición autorizada. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var D = window.DTOS;

  var S = { lugares: [], eventos: [], yo: null, mapa: null, marcas: [] };

  function aviso(t) {
    var a = $('#aviso'); a.textContent = t; a.classList.add('on');
    clearTimeout(a._t); a._t = setTimeout(function () { a.classList.remove('on'); }, 2800);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function km(n) { return n < 1 ? Math.round(n * 1000) + ' m' : n.toFixed(1).replace('.', ',') + ' km'; }

  /* ---------------- mapa ---------------- */
  function iniciarMapa() {
    if (!window.L) { aviso('No se pudo cargar el mapa'); return; }
    S.mapa = L.map('mapa', { zoomControl: true, attributionControl: true }).setView([18.4861, -69.9312], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(S.mapa);
  }

  function pintarMarcas() {
    if (!S.mapa) return;
    S.marcas.forEach(function (m) { S.mapa.removeLayer(m); });
    S.marcas = [];
    S.lugares.forEach(function (l) {
      var m = L.marker([l.lat, l.lon]).addTo(S.mapa)
        .bindPopup('<b>' + esc(l.nombre) + '</b><br><span style="font-size:11px;color:#64748b">' + esc(l.direccion || '') + '</span>');
      S.marcas.push(m);
    });
    if (S.yo) {
      var c = L.circle([S.yo.lat, S.yo.lon], { radius: Math.min(200, S.yo.precision || 60), color: '#0b4bd6', weight: 1, fillOpacity: .12 }).addTo(S.mapa);
      var m2 = L.marker([S.yo.lat, S.yo.lon]).addTo(S.mapa).bindPopup('Estás aquí');
      S.marcas.push(c); S.marcas.push(m2);
    }
  }

  /* ---------------- lugares ---------------- */
  function cargarLugares() {
    if (!D) return;
    D.ubicacion.lugares().then(function (l) {
      S.lugares = l || [];
      pintarLugares();
      pintarMarcas();
      revisarCercania();
    });
  }

  function pintarLugares() {
    var cont = $('#lugares');
    if (!S.lugares.length) {
      cont.innerHTML = '<div class="vacio">Aún no guardas lugares. Busca una dirección arriba y guárdala como Casa, Trabajo o favorito.</div>';
      return;
    }
    cont.innerHTML = '';
    S.lugares.forEach(function (l) {
      var f = document.createElement('div'); f.className = 'lugar';
      var pin = document.createElement('div'); pin.className = 'pin';
      pin.textContent = l.tipo === 'casa' ? '🏠' : (l.tipo === 'trabajo' ? '🏢' : '★');
      var txt = document.createElement('div'); txt.style.flex = '1'; txt.style.minWidth = '0';
      var b = document.createElement('b'); b.textContent = l.nombre;
      var sp = document.createElement('span'); sp.textContent = l.direccion || (l.lat.toFixed(4) + ', ' + l.lon.toFixed(4));
      txt.appendChild(b); txt.appendChild(sp);
      var x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.title = 'Quitar';
      x.onclick = function (e) {
        e.stopPropagation();
        D.ubicacion.borrar(l.id).then(function () { aviso('Lugar eliminado'); cargarLugares(); });
      };
      f.appendChild(pin); f.appendChild(txt); f.appendChild(x);
      f.onclick = function () {
        if (!S.mapa) return;
        S.mapa.setView([l.lat, l.lon], 15);
        if (S.yo) {
          var d = D.ubicacion.distanciaKm(S.yo, l);
          aviso('Estás a ' + km(d) + ' de ' + l.nombre);
        }
      };
      cont.appendChild(f);
    });
  }

  /* ---------------- búsqueda ---------------- */
  var tBusca = null;
  function buscar(texto) {
    var res = $('#res');
    if (!texto || texto.length < 3) { res.hidden = true; return; }
    res.hidden = false;
    res.innerHTML = '<button disabled>Buscando…</button>';
    D.ubicacion.buscarDireccion(texto).then(function (lista) {
      if (!lista.length) { res.innerHTML = '<button disabled>Sin resultados</button>'; return; }
      res.innerHTML = '';
      lista.forEach(function (r) {
        var b = document.createElement('button');
        b.innerHTML = '<b>' + esc(r.nombre) + '</b><span>' + esc(r.direccion) + '</span>';
        b.onclick = function () { guardarLugar(r); res.hidden = true; $('#q').value = ''; };
        res.appendChild(b);
      });
    }).catch(function () { res.innerHTML = '<button disabled>No se pudo buscar</button>'; });
  }

  function guardarLugar(r) {
    var tipo = 'favorito';
    var n = prompt('¿Cómo llamamos a este lugar? (Casa, Trabajo, Cliente…)', r.nombre);
    if (!n) return;
    if (/casa|hogar/i.test(n)) tipo = 'casa';
    else if (/trabajo|oficina/i.test(n)) tipo = 'trabajo';
    D.ubicacion.agregar({ nombre: n, direccion: r.direccion, lat: r.lat, lon: r.lon, tipo: tipo })
      .then(function () { aviso('Lugar guardado'); cargarLugares(); })
      .catch(function (e) { aviso('No se pudo guardar: ' + e.message); });
  }

  /* ---------------- calendario y cercanía ---------------- */
  function cargarEventos() {
    if (!D) return;
    D.calendario.proximos(48).then(function (l) {
      S.eventos = l || [];
      pintarProximo();
      revisarCercania();
    });
  }

  function pintarProximo() {
    var t = $('#proxTitulo'), det = $('#proxDetalle'), ruta = $('#proxRuta');
    if (!S.eventos.length) {
      t.textContent = 'Sin compromisos próximos';
      det.textContent = 'El Calendario alimenta esta vista';
      ruta.hidden = true;
      return;
    }
    var e = S.eventos[0];
    var d = new Date(e.inicio);
    t.textContent = e.titulo;
    det.textContent = d.toLocaleString('es-DO', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) +
      (e.lugar ? ' · ' + e.lugar : '');

    var destino = ubicacionDe(e);
    if (destino) {
      ruta.hidden = false;
      ruta.href = 'https://www.openstreetmap.org/directions?from=&to=' + destino.lat + ',' + destino.lon;
      ruta.target = '_blank'; ruta.rel = 'noopener';
    } else ruta.hidden = true;
  }

  /* empareja el lugar del evento con un lugar guardado o con una dirección textual */
  function ubicacionDe(e) {
    if (!e) return null;
    if (e.lat && e.lon) return { lat: e.lat, lon: e.lon };
    if (!e.lugar) return null;
    var t = e.lugar.toLowerCase();
    var encontrado = S.lugares.filter(function (l) { return t.indexOf(l.nombre.toLowerCase()) >= 0 || l.nombre.toLowerCase().indexOf(t) >= 0; })[0];
    return encontrado ? { lat: encontrado.lat, lon: encontrado.lon, nombre: encontrado.nombre } : null;
  }

  function revisarCercania() {
    var c = $('#cerca');
    if (!S.yo || !S.eventos.length) { c.innerHTML = ''; return; }
    var e = S.eventos[0];
    var destino = ubicacionDe(e);
    if (!destino) { c.innerHTML = ''; return; }
    var d = D.ubicacion.distanciaKm(S.yo, destino);
    if (d > 5) { c.innerHTML = ''; return; }
    var avisado = 'dgmap.avisado.' + e.id;
    var ya = false;
    try { ya = localStorage.getItem(avisado) === '1'; } catch (err) {}
    if (!ya) {
      try { localStorage.setItem(avisado, '1'); } catch (err) {}
      D.notificaciones.avisar({
        titulo: '¡Estás cerca de ' + e.titulo + '!',
        cuerpo: 'A ' + km(d) + (e.lugar ? ' · ' + e.lugar : ''),
        app: 'mapa', nivel: 'contexto', accion: 'mapa'
      }).catch(function () {});
    }
    c.innerHTML = '<div class="cerca"><b>¡Estás cerca de tu próximo compromiso!</b>' + esc(e.titulo) +
      '<div class="fila"><a href="https://www.openstreetmap.org/directions?to=' + destino.lat + ',' + destino.lon + '" target="_blank" rel="noopener">Ver ruta · ' + km(d) + '</a></div></div>';
  }

  /* ---------------- ubicación ---------------- */
  function ubicarme() {
    var b = $('#btnUbica');
    b.disabled = true; b.textContent = 'Buscando…';
    D.ubicacion.posicion().then(function (p) {
      S.yo = p;
      b.disabled = false; b.textContent = '📍 Mi ubicación';
      if (S.mapa) S.mapa.setView([p.lat, p.lon], 15);
      pintarMarcas();
      revisarCercania();
      aviso('Ubicación obtenida (±' + Math.round(p.precision) + ' m)');
    }).catch(function (e) {
      b.disabled = false; b.textContent = '📍 Mi ubicación';
      aviso('Sin ubicación: ' + e.message);
    });
  }

  /* ---------------- arranque ---------------- */
  iniciarMapa();
  cargarLugares();
  cargarEventos();

  $('#btnUbica').onclick = ubicarme;
  $('#q').oninput = function (e) {
    clearTimeout(tBusca);
    var v = e.target.value;
    tBusca = setTimeout(function () { buscar(v); }, 420);
  };
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.busca')) $('#res').hidden = true;
  });

  if (D) {
    D.on('calendario:cambio', cargarEventos);
    D.on('ubicacion:lugares', function () { cargarLugares(); });
  }
  window.addEventListener('focus', function () { cargarEventos(); cargarLugares(); });
})();
