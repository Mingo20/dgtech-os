# DGTech Panel

Panel administrativo de DGTech Store, como aplicación independiente.

- **En vivo:** https://dgtech-panel.pages.dev
- **Instalable:** manifiesto, service worker e iconos propios (192, 512 y maskable)
- Abre directo en su pantalla de administración (`#/admin`), sin barra lateral.

`_worker.js` reenvía `/api/*` al backend de DGTech Store, así que las operaciones
de apps, clientes y licencias funcionan sin depender del dominio del sistema.

```bash
wrangler pages deploy . --project-name=dgtech-panel --branch=main
```
