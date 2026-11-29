# DGTech OS

Escritorio, tienda de aplicaciones y panel administrativo de DGTech, publicados como **Cloudflare Pages**.

- **Sitio en vivo:** https://os-dgtech.pages.dev
- **Escritorio:** https://os-dgtech.pages.dev/escritorio
- **Tienda (PWA):** https://os-dgtech.pages.dev/tienda/
- **Panel (PWA):** https://os-dgtech.pages.dev/panel/

## Qué hay aquí

| Ruta | Qué es |
|---|---|
| `index.html`, `escritorio/` | Escritorio de DGTech OS |
| `tienda/` | Tienda de aplicaciones, instalable como app propia |
| `panel/` | Panel administrativo (abre directo en `#/admin`), instalable como app propia |
| `_worker.js` | Capa de rutas: reenvía `/api/*` y `/apps/*` al backend y sirve los archivos estáticos |

Cada aplicación instalable lleva su `manifest.webmanifest`, su `sw.js` y sus iconos
(192, 512, maskable y apple-touch), así que se instalan por separado en Android, iPhone y PC.

## Cómo publicar

```bash
npm i -g wrangler
wrangler pages deploy . --project-name=os-dgtech --branch=main
```

El catálogo de la tienda se sirve desde el backend real; `_worker.js` le suma las fichas
de **DGTech Tienda** y **DGTech Panel** con su enlace de descarga.
