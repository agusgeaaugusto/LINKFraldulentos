# Inspector de Enlaces (Heurístico, Offline)

Herramienta **100% estática** para GitHub Pages. Analiza enlaces y produce:
- **Tipo** (acortador, IP directa, descarga, login, etc.).
- **Riesgo 1–10** con **motivos** (HTTP, TLD raro, punycode, puerto extraño, palabras señuelo, ejecutables, etc.).
- **Exportar CSV** del informe.

> **Privacidad**: todo corre en el navegador. No se envía ninguna URL a servidores.

## Publicar en GitHub Pages
1. Crea un repositorio (ej: `link-risk-tester`).
2. Sube estos archivos tal cual.
3. En **Settings → Pages**: `Deploy from a branch` → Branch `main` → `/root`.
4. Abre la URL de Pages cuando GitHub termine el deploy.

## Estructura
```
index.html
assets/
  ├─ style.css
  └─ app.js
README.md
LICENSE
```

## Limitaciones
- Es **heurístico**; no sustituye servicios de reputación.
- No sigue acortadores ni redirecciones (requiere backend / función serverless).
- No abre enlaces desde la tabla (seguridad).

## Licencia
MIT
