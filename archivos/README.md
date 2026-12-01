# Archivos · Domingo.tech OS

Explorador de archivos del sistema operativo, como aplicación independiente en
Cloudflare Pages. Trabaja directamente sobre el almacenamiento de Puter: no
duplica archivos ni guarda credenciales.

- `index.html`, `app.js`: interfaz y operaciones (listar, crear carpeta, subir,
  descargar, renombrar, mover, copiar, eliminar, restaurar, favoritos, buscar).
- `manifest.webmanifest`, `sw.js`, iconos: instalación como PWA.
- Consumo: `puter.auth.getMonthlyUsage().allowanceInfo` para almacenamiento y
  créditos de IA, igual que PediPOS.

Dominio: https://dgtech-archivos.pages.dev
