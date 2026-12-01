# Estándar de integración de aplicaciones en DGTech OS

Toda aplicación que entre al catálogo (actual o futura) cumple esto. El modelo de
referencia es **FirmAbal**.

## 1. Requisitos de la aplicación

| Requisito | Detalle |
|---|---|
| `manifest.webmanifest` | `name`, `short_name`, `id`, `start_url`, `scope`, `display: standalone`, `theme_color` |
| Iconos | PNG 192, 512 y 512 maskable, más `apple-touch-icon` |
| Service worker | Registrado en la página con su propio `scope`, con manejador `fetch` |
| Instalación | Al entrar con `?instalar=1` debe ofrecer la instalación (o mostrarla siempre que no esté instalada) |
| Icono oficial | El mismo del manifiesto, servido en `/icons/<slug>.png` dentro de DGTech OS |

## 2. Comportamiento del lanzador

El escritorio usa un único lanzador (`abrirApp`) para todas las apps:

1. **Primera vez:** abre la aplicación en una pestaña nueva con `?instalar=1`, para que
   el navegador ofrezca instalarla como PWA.
2. **Ya instalada:** abre la dirección normal de la aplicación; el sistema la ejecuta
   como aplicación independiente, sin pasar por la pestaña del navegador.
3. La detección se hace con `navigator.getInstalledRelatedApps()` cuando el navegador lo
   permite y, si no, con el registro local `dg.instaladas`, que se escribe al recibir el
   evento `appinstalled` en las apps propias (Tienda y Panel).

## 3. Ficha en el catálogo

Cada app necesita su entrada en `/api/apps` con `slug`, `name`, `appUrl` (la página real
de la aplicación, no la raíz del repositorio), `iconUrl`, `installUrl` y `downloadUrl`.

## 4. Aplicaciones actuales

Cada aplicación vive en su propio dominio y se despliega por separado.

| App | Dominio | Repositorio |
|---|---|---|
| PediPOS | https://pedipos.pages.dev | `Mingo20/pedipos` |
| PlanApp | https://mingo20.github.io/colegio-reformado-esperanza/plan-docente-inicial.html | `Mingo20/colegio-reformado-esperanza` |
| FirmAbal | https://mingo20.github.io/firmabal-pwa/ | `Mingo20/firmabal-pwa` |
| DGTech Tienda | https://dgtech-tienda.pages.dev | `Mingo20/dgtech-tienda` |
| DGTech Panel | https://dgtech-panel.pages.dev | `Mingo20/dgtech-panel` |

El sistema operativo (https://os-dgtech.pages.dev) ya no sirve copias propias de
Tienda ni de Panel: `/tienda/` y `/panel/` redirigen a sus dominios.

## 5. Servicios centrales (DTOS)

Calendario, Ubicación, Archivos, Inteligencia y Notificaciones son servicios del
sistema, no funciones sueltas. Viven en `/services.js` y se exponen como `window.DTOS`:

| Servicio | API | App propia |
|---|---|---|
| Calendario | `DTOS.calendario.crear/entre/proximos/actualizar/borrar/choques` | https://dgtech-calendario.pages.dev |
| Ubicación | `DTOS.ubicacion.posicion/lugares/agregar/distanciaKm/buscarDireccion` | https://dgtech-mapa.pages.dev |
| Archivos | `DTOS.archivos.listar/guardar` | https://dgtech-archivos.pages.dev |
| Inteligencia | `DTOS.ia.preguntar` | — |
| Notificaciones | `DTOS.notificaciones.avisar/lista/leer/limpiar` | campana del escritorio |

Los datos se guardan en la cuenta de Puter (`puter.kv`) y se replican en el
navegador. Si no hay sesión de Puter, cada app trabaja con su copia local sin
bloquearse. Cualquier app nueva que cargue `services.js` entra al ecosistema:
crea un evento y aparece en Calendario, o avisa y aparece en la campana.


## 6. Domingo.tech Bridge (interoperabilidad)

Servicio central en Base44 (Deno): `POST https://superagent-4abc0f58.base44.app/functions/bridge`

Entidades: `BridgeApp` (registro), `BridgeGrant` (permisos), `BridgeEvent` (eventos y bandejas),
`BridgeActionLog` (auditoria) y `BridgeFlow` (automatizaciones).

| Accion | Que hace |
|---|---|
| `salud` | Estado del servicio y usuario autenticado |
| `sembrar` | Registra las aplicaciones oficiales del ecosistema |
| `registrar` / `estado` | Alta y estado de una aplicacion |
| `catalogo` | Apps, capacidades, permisos y flujos del usuario |
| `permiso` / `permisos` | Autorizar o revocar una capacidad |
| `publicar` | Emite un evento (con clave de idempotencia) |
| `bandeja` | La app recoge sus acciones pendientes |
| `accion` | Pide una capacidad a otra app (exige permiso) |
| `historial` | Acciones y eventos recientes |
| `flujos`, `flujo_crear`, `flujo_alternar`, `flujo_ejecutar`, `flujo_borrar` | Flow |
| `ia_proponer` | Propuesta de automatizacion a partir de lenguaje natural |

Cliente oficial: `/bridge.js` expone `window.DTBRIDGE` con todos los metodos.
El Centro de integraciones vive en `/integraciones/`.

Reglas: ninguna app usa una capacidad de otra sin un `BridgeGrant` concedido por el usuario;
toda accion queda en el historial; los eventos repetidos se descartan por `idempotency_key`;
la entrega es por bandeja (la app destino recoge lo pendiente) y el calendario ya la consume.
