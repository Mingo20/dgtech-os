/* ============================================================================
   Servicios centrales de Domingo.tech OS  ·  DTOS 1.0
   Calendario · Ubicación · Archivos · Inteligencia · Notificaciones
   ----------------------------------------------------------------------------
   Una sola capa que comparten el escritorio y todas las aplicaciones.
   Los datos viven en la cuenta de Puter del usuario (puter.kv) para que se
   compartan entre dominios y dispositivos. Si no hay sesión de Puter, se usa
   el almacenamiento local del navegador de forma transparente.
   ============================================================================ */
(function (global) {
  'use strict';

  var NS = 'dtos:';
  var CLAVES = { eventos: NS + 'cal:eventos', lugares: NS + 'loc:lugares', avisos: NS + 'notif', permisos: NS + 'permisos' };

  var P = {
    calendario: true,
    ubicacion: false,
    archivos: true,
    inteligencia: true
  };

  var cache = {};
  var oyentes = {};
  var listo = null;

  /* ---------------- utilidades ---------------- */
  function leerLocal(k, def) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function guardarLocal(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function clon(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }

  /* Ninguna llamada a Puter puede dejar la interfaz esperando: si tarda, se
     responde con lo local y la nube se reintenta en la siguiente lectura. */
  function conLimite(fn, ms, porDefecto) {
    return new Promise(function (ok) {
      var hecho = false;
      var t = setTimeout(function () { if (!hecho) { hecho = true; ok(porDefecto); } }, ms);
      var cerrar = function (v) { if (!hecho) { hecho = true; clearTimeout(t); ok(v); } };
      /* la llamada va dentro de una promesa: si Puter lanza de forma sincrona
         (por ejemplo sin sesion), se trata como fallo y no rompe la app */
      Promise.resolve().then(fn).then(cerrar).catch(function () { cerrar(porDefecto); });
    });
  }

  function hayPuter() { return !!(global.puter && global.puter.kv); }

  /* ¿hay sesión de Puter? Se recuerda 30 s para no preguntar en cada lectura. */
  var nube = null, nubeCuando = 0;
  function enNube() {
    if (nube !== null && Date.now() - nubeCuando < 30000) return Promise.resolve(nube);
    if (!hayPuter()) { nube = false; nubeCuando = Date.now(); return Promise.resolve(false); }
    return conLimite(function () { return global.puter.auth.isSignedIn(); }, 1500, false).then(function (v) {
      nube = !!v; nubeCuando = Date.now(); return nube;
    });
  }

  /* ---------------- almacén compartido ---------------- */
  function get(k, def) {
    if (cache[k] !== undefined) return Promise.resolve(clon(cache[k]));
    var local = leerLocal(k, def);
    return enNube().then(function (nube) {
      if (!nube) { cache[k] = local; return clon(local); }
      return conLimite(function () { return global.puter.kv.get(k); }, 2500, null).then(function (v) {
        if (v === undefined || v === null || v === '') return clon(local); /* sin cache: se reintenta luego */
        var dato = v;
        if (typeof dato === 'string') { try { dato = JSON.parse(dato); } catch (e) { dato = local; } }
        cache[k] = dato;
        guardarLocal(k, dato);
        return clon(dato);
      });
    });
  }

  function set(k, v) {
    cache[k] = v;
    guardarLocal(k, v);
    return enNube().then(function (nube) {
      if (!nube) return v;
      return conLimite(function () { return global.puter.kv.set(k, JSON.stringify(v)); }, 3000, null).then(function () { return v; });
    });
  }

  /* ---------------- bus de eventos ---------------- */
  function on(evt, fn) { (oyentes[evt] = oyentes[evt] || []).push(fn); return function () { off(evt, fn); }; }
  function off(evt, fn) { oyentes[evt] = (oyentes[evt] || []).filter(function (f) { return f !== fn; }); }
  function emitir(evt, dato) {
    (oyentes[evt] || []).forEach(function (f) { try { f(dato); } catch (e) {} });
    try { if (global.BroadcastChannel) { (emitir._ch = emitir._ch || new BroadcastChannel('dtos')).postMessage({ evt: evt, dato: dato }); } } catch (e) {}
  }
  try {
    if (global.BroadcastChannel) {
      var ch = new BroadcastChannel('dtos');
      ch.onmessage = function (e) {
        if (!e.data || !e.data.evt) return;
        (oyentes[e.data.evt] || []).forEach(function (f) { try { f(e.data.dato); } catch (err) {} });
      };
    }
  } catch (e) {}

  /* ---------------- identidad y permisos ---------------- */
  function sesion() {
    if (!global.puter || !global.puter.auth) return Promise.resolve({ conectado: false });
    return conLimite(function () { return global.puter.auth.isSignedIn(); }, 2200, false).then(function (si) {
      if (!si) return { conectado: false };
      return conLimite(function () { return global.puter.auth.getUser(); }, 2200, null).then(function (u) {
        return { conectado: true, usuario: u && (u.username || u.email) || 'Tu cuenta', bruto: u };
      }).catch(function () { return { conectado: true, usuario: 'Tu cuenta' }; });
    }).catch(function () { return { conectado: false }; });
  }

  function permisos() { return get(CLAVES.permisos, P).then(function (p) { return Object.assign({}, P, p); }); }
  function permiso(nombre, valor) {
    return permisos().then(function (p) {
      p[nombre] = !!valor;
      return set(CLAVES.permisos, p).then(function () { emitir('permisos', p); return p; });
    });
  }

  /* ---------------- CALENDARIO ---------------- */
  function id() { return 'ev' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function eventos() { return get(CLAVES.eventos, []); }

  function crearEvento(ev) {
    if (!ev || !ev.titulo || !ev.inicio) return Promise.reject(new Error('Falta título o fecha'));
    return eventos().then(function (lista) {
      var nuevo = {
        id: id(),
        titulo: String(ev.titulo).slice(0, 120),
        inicio: ev.inicio,
        fin: ev.fin || null,
        todoElDia: !!ev.todoElDia,
        lugar: ev.lugar || '',
        notas: ev.notas || '',
        categoria: ev.categoria || 'general',
        app: ev.app || 'calendario',
        recordatorio: typeof ev.recordatorio === 'number' ? ev.recordatorio : 30,
        creado: new Date().toISOString()
      };
      lista.push(nuevo);
      return set(CLAVES.eventos, lista).then(function () { emitir('calendario:cambio', { tipo: 'crear', evento: nuevo }); return nuevo; });
    });
  }

  function actualizarEvento(eid, parche) {
    return eventos().then(function (lista) {
      var i = lista.findIndex(function (e) { return e.id === eid; });
      if (i < 0) throw new Error('Evento no encontrado');
      lista[i] = Object.assign({}, lista[i], parche, { id: eid });
      return set(CLAVES.eventos, lista).then(function () { emitir('calendario:cambio', { tipo: 'actualizar', evento: lista[i] }); return lista[i]; });
    });
  }

  function borrarEvento(eid) {
    return eventos().then(function (lista) {
      var nuevo = lista.filter(function (e) { return e.id !== eid; });
      return set(CLAVES.eventos, nuevo).then(function () { emitir('calendario:cambio', { tipo: 'borrar', id: eid }); return true; });
    });
  }

  function entre(a, b) {
    return eventos().then(function (lista) {
      var desde = a ? new Date(a).getTime() : 0, hasta = b ? new Date(b).getTime() : 8.64e15;
      return lista.filter(function (e) {
        var t = new Date(e.inicio).getTime();
        return t >= desde && t <= hasta;
      }).sort(function (x, y) { return new Date(x.inicio) - new Date(y.inicio); });
    });
  }

  function proximos(horas) {
    var ahora = Date.now(), fin = ahora + (horas || 24) * 3600e3;
    return eventos().then(function (lista) {
      return lista.filter(function (e) {
        var t = new Date(e.inicio).getTime();
        return t >= ahora - 3600e3 && t <= fin;
      }).sort(function (x, y) { return new Date(x.inicio) - new Date(y.inicio); });
    });
  }

  /* choques de horario */
  function choques(lista) {
    var res = [];
    for (var i = 0; i < lista.length; i++) {
      for (var j = i + 1; j < lista.length; j++) {
        var a = lista[i], b = lista[j];
        var ai = new Date(a.inicio).getTime(), af = a.fin ? new Date(a.fin).getTime() : ai + 3600e3;
        var bi = new Date(b.inicio).getTime(), bf = b.fin ? new Date(b.fin).getTime() : bi + 3600e3;
        if (ai < bf && bi < af) res.push([a, b]);
      }
    }
    return res;
  }

  /* ---------------- UBICACIÓN ---------------- */
  function lugares() { return get(CLAVES.lugares, []); }

  function agregarLugar(l) {
    if (!l || !l.nombre || typeof l.lat !== 'number') return Promise.reject(new Error('Lugar incompleto'));
    return lugares().then(function (lista) {
      var nuevo = { id: 'lg' + Date.now().toString(36), nombre: String(l.nombre).slice(0, 60), direccion: l.direccion || '', lat: l.lat, lon: l.lon, tipo: l.tipo || 'favorito' };
      var sin = lista.filter(function (x) { return x.nombre.toLowerCase() !== nuevo.nombre.toLowerCase(); });
      sin.push(nuevo);
      return set(CLAVES.lugares, sin).then(function () { emitir('ubicacion:lugares', sin); return nuevo; });
    });
  }

  function borrarLugar(lid) {
    return lugares().then(function (lista) {
      var nuevo = lista.filter(function (x) { return x.id !== lid; });
      return set(CLAVES.lugares, nuevo).then(function () { emitir('ubicacion:lugares', nuevo); return true; });
    });
  }

  function posicion() {
    if (!global.navigator || !navigator.geolocation) return Promise.reject(new Error('Este dispositivo no ofrece ubicación'));
    return new Promise(function (ok, mal) {
      navigator.geolocation.getCurrentPosition(function (p) {
        ok({ lat: p.coords.latitude, lon: p.coords.longitude, precision: p.coords.accuracy });
      }, function (e) { mal(new Error(e.message || 'No se pudo obtener la ubicación')); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    });
  }

  function distanciaKm(a, b) {
    var R = 6371, rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /* geocodificación abierta (Nominatim) */
  function buscarDireccion(texto) {
    var u = 'https://nominatim.openstreetmap.org/search?format=json&limit=5&q=' + encodeURIComponent(texto);
    return fetch(u, { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }).then(function (l) {
      return (l || []).map(function (x) { return { nombre: x.display_name.split(',')[0], direccion: x.display_name, lat: parseFloat(x.lat), lon: parseFloat(x.lon) }; });
    });
  }

  /* ---------------- ARCHIVOS ---------------- */
  function carpeta() { return '/Domingo.tech'; }

  function archivosListar(ruta) {
    if (!global.puter || !global.puter.fs) return Promise.reject(new Error('Puter no disponible'));
    return global.puter.fs.readdir(ruta || carpeta()).catch(function () { return global.puter.fs.readdir('/').then(function (l) { return l; }); });
  }

  function archivoGuardar(nombre, contenido) {
    if (!global.puter || !global.puter.fs) return Promise.reject(new Error('Puter no disponible'));
    var ruta = carpeta() + '/' + nombre;
    return global.puter.fs.write(ruta, contenido, { createMissingParents: true, overwrite: true }).then(function () {
      emitir('archivos:cambio', { nombre: nombre, ruta: ruta });
      return ruta;
    });
  }

  /* ---------------- INTELIGENCIA ---------------- */
  function preguntarIA(texto) {
    if (!global.puter || !global.puter.ai) return Promise.reject(new Error('Puter no disponible'));
    return global.puter.ai.chat(texto).then(function (r) {
      return r && r.message ? r.message.content : String(r);
    });
  }

  /* ---------------- NOTIFICACIONES ---------------- */
  function avisos() { return get(CLAVES.avisos, []); }

  function avisar(a) {
    return avisos().then(function (lista) {
      var n = {
        id: 'nt' + Date.now().toString(36),
        titulo: a.titulo || 'Aviso',
        cuerpo: a.cuerpo || '',
        app: a.app || 'sistema',
        nivel: a.nivel || 'info',
        fecha: new Date().toISOString(),
        leido: false,
        accion: a.accion || null
      };
      lista.unshift(n);
      var recorte = lista.slice(0, 120);
      return set(CLAVES.avisos, recorte).then(function () { emitir('notificaciones', recorte); return n; });
    });
  }

  function marcarLeido(nid) {
    return avisos().then(function (lista) {
      var nuevo = lista.map(function (n) { return nid === 'todos' ? Object.assign({}, n, { leido: true }) : (n.id === nid ? Object.assign({}, n, { leido: true }) : n); });
      return set(CLAVES.avisos, nuevo).then(function () { emitir('notificaciones', nuevo); return nuevo; });
    });
  }

  function borrarAvisos() {
    return set(CLAVES.avisos, []).then(function () { emitir('notificaciones', []); return true; });
  }

  /* recordatorios: avisa de lo que vence pronto (una vez por evento) */
  function revisarRecordatorios() {
    return eventos().then(function (lista) {
      var ahora = Date.now();
      var hechos = leerLocal(NS + 'avisados', []);
      var nuevos = [];
      lista.forEach(function (e) {
        var t = new Date(e.inicio).getTime();
        var min = (t - ahora) / 60000;
        var margen = typeof e.recordatorio === 'number' ? e.recordatorio : 30;
        if (min <= margen && min > -5 && hechos.indexOf(e.id) < 0) {
          hechos.push(e.id);
          nuevos.push(e);
        }
      });
      if (!nuevos.length) return [];
      guardarLocal(NS + 'avisados', hechos);
      return nuevos.reduce(function (p, e) {
        return p.then(function () {
          return avisar({
            titulo: e.titulo,
            cuerpo: (e.lugar ? e.lugar + ' · ' : '') + new Date(e.inicio).toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit' }),
            app: e.app || 'calendario',
            nivel: 'recordatorio',
            accion: 'calendario'
          });
        });
      }, Promise.resolve()).then(function () { return nuevos; });
    });
  }

  /* ---------------- API pública ---------------- */
  global.DTOS = {
    version: '1.0.0',
    sesion: sesion,
    permisos: permisos,
    permiso: permiso,
    on: on, off: off, emitir: emitir,
    calendario: {
      eventos: eventos, entre: entre, proximos: proximos, crear: crearEvento,
      actualizar: actualizarEvento, borrar: borrarEvento, choques: choques,
      revisarRecordatorios: revisarRecordatorios
    },
    ubicacion: {
      lugares: lugares, agregar: agregarLugar, borrar: borrarLugar,
      posicion: posicion, distanciaKm: distanciaKm, buscarDireccion: buscarDireccion
    },
    archivos: { listar: archivosListar, guardar: archivoGuardar, carpeta: carpeta },
    ia: { preguntar: preguntarIA },
    notificaciones: { lista: avisos, avisar: avisar, leer: marcarLeido, limpiar: borrarAvisos },
    refrescar: function () { cache = {}; emitir('datos', {}); return Promise.resolve(true); }
  };
})(window);
