/* Domingo.tech Bridge · cliente oficial del servicio de interoperabilidad.
   Cualquier app del ecosistema puede cargarlo y usar estas funciones. */
(function (global) {
  'use strict';

  var URL_BASE = 'https://superagent-4abc0f58.base44.app/functions/bridge';

  function llamar(action, datos) {
    return fetch(URL_BASE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.assign({ action: action }, datos || {})),
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok && !j) throw new Error('Bridge respondio ' + r.status);
        return j;
      });
    });
  }

  var API = {
    url: URL_BASE,
    llamar: llamar,

    salud: function () { return llamar('salud'); },
    catalogo: function () { return llamar('catalogo'); },
    sembrar: function () { return llamar('sembrar'); },
    registrar: function (app) { return llamar('registrar', app); },
    estado: function (slug, status) { return llamar('estado', { slug: slug, status: status }); },

    permisos: function () { return llamar('permisos'); },
    permiso: function (app_slug, capability, granted) {
      return llamar('permiso', { app_slug: app_slug, capability: capability, granted: granted });
    },

    publicar: function (topic, payload, opts) {
      opts = opts || {};
      return llamar('publicar', {
        topic: topic, source: opts.source || 'escritorio',
        payload: payload || {}, idempotency_key: opts.idempotency_key || '',
      });
    },
    bandeja: function (app) { return llamar('bandeja', { app: app }); },

    accion: function (source, target, capability, input) {
      return llamar('accion', { source: source, target: target, capability: capability, input: input || {} });
    },
    historial: function () { return llamar('historial'); },

    flujos: function () { return llamar('flujos'); },
    flujoCrear: function (f) { return llamar('flujo_crear', f); },
    flujoAlternar: function (id, enabled) { return llamar('flujo_alternar', { id: id, enabled: enabled }); },
    flujoEjecutar: function (id, payload) { return llamar('flujo_ejecutar', { id: id, payload: payload || {} }); },
    flujoBorrar: function (id) { return llamar('flujo_borrar', { id: id }); },

    iaProponer: function (instruccion) { return llamar('ia_proponer', { instruccion: instruccion }); },
  };

  global.DTBRIDGE = API;
  if (global.DTOS) global.DTOS.bridge = API;
})(window);
