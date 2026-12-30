# CHANCAY LOGISTIC — Sitio web corporativo · v1.1

Sitio estático (HTML, CSS y JavaScript sin frameworks) con dos páginas:

- `index.html`: portada, soluciones logísticas integradas, unidades de negocio, selector de servicios, sedes con mapa, nosotros y contacto.
- `etica.html`: ética, protección de la información y Política de Privacidad oficial.

No tiene backend, cookies, rastreadores externos ni recogida de datos personales. El formulario de cotización valida los datos y redacta la solicitud; el visitante la envía desde su propio correo (al correo comercial) o WhatsApp (al número comercial), definidos en `js/config.js`. El sitio no transmite ni guarda esos datos.

El mapa de sedes (OpenStreetMap) se carga solo cuando el visitante pulsa «Cargar mapa»: hasta entonces no hay conexiones externas.

## Estructura

| Ruta | Contenido |
|---|---|
| `js/config.js` | Fuente única corporativa: nombre, RUC, teléfonos, WhatsApp, correos y redes. Solo se publica lo marcado `confirmed: true` |
| `js/services-data.js`, `js/solutions-data.js` | Catálogo comercial, unidades de negocio y soluciones integradas |
| `js/promotions-data.js` | Barra comercial (mensajes por sección) y campañas. Ninguna campaña activa |
| `js/sites-data.js` | Sedes y locales: dirección, coordenadas, fotos y video. Solo se publican las sedes confirmadas por Marketing |
| `js/ethics-data.js` | Documentos, certificaciones y canal ético de `etica.html`. Solo se publica lo confirmado |
| `partials/header.html`, `partials/footer.html` | Cabecera y pie comunes a todas las páginas |
| `chorrillos-3.html`, `js/virtual-tour/` | Recorrido virtual 3D: motor genérico (`viewer.js`), página (`page.js`) y configuración por sede (`sites/<sede>.js`: cámaras, instalaciones por tipo —naves, áreas a la intemperie— y fichas autorizadas) |
| `assets/models/<sede>/model.json` | Geometría pública del recorrido, generada con `tools/build-tour-model.cjs` (lista blanca, sin datos operativos) |
| `css/` | Tokens, base, componentes, secciones y responsive |
| `assets/brand/` | Logos oficiales sin modificar y sus derivados sin eslogan (`*-sin-eslogan.png`) |
| `assets/images/` | Fotografías optimizadas (WebP) |
| `assets/vendor/leaflet/` | Leaflet 1.9.4 local (licencia y SHA-256 en `source.json`) |
| `assets/vendor/three/` | Three.js r147 y OrbitControls locales (MIT; licencia y SHA-256 en `source.json`). Solo los carga el recorrido virtual |
| `tools/` | Servidor local, sincronización y pruebas (no se usan en la web) |

## Editar contenido

1. Cambia el dato en el archivo de `js/` que corresponda, o en `partials/`.
2. Ejecuta `npm run sync`: regenera el HTML estático de `index.html`, `etica.html` y `chorrillos-3.html` (cabecera, pie, canales, barra comercial, sedes y ética).
3. Comprueba con `npm run test:all`.

No edites a mano los bloques entre marcadores `<!--partial:...-->` o `<!--activation-bar-->` de los HTML: `sync` los sobrescribe.

## Ver en local

```sh
npm ci
npm start        # http://127.0.0.1:4173
```

Las páginas también se abren directamente desde el archivo, pero el mapa y la geolocalización necesitan el servidor local o HTTPS.

## Pruebas

Node.js 22 o posterior. Las dependencias (`playwright`, `@axe-core/playwright`, `lighthouse`, `sharp`) son solo de desarrollo.

```sh
npm run test:all
```

Comprueba que el HTML esté sincronizado y ejecuta las ocho suites (general, selector, soluciones, conversión, mapa, ética, barra comercial y recorrido virtual) en 375, 390, 768, 1024, 1440 y 1920 px, con accesibilidad (axe) e interacciones. Si el servidor local no está activo, lo inicia y lo detiene al terminar. Resultados y capturas en `docs/qa/`.

Las suites usan Chrome en `C:/Program Files/Google/Chrome/Application/chrome.exe`; en otro equipo, ajusta `executablePath`. El mapa se prueba con cartografía interceptada y ubicaciones ficticias que solo viven en `tools/fixtures/`.

## Publicar

GitHub Pages publica la rama `main`: cada `git push` a `main` actualiza la web.

Antes de abrir el sitio a buscadores, con el dominio oficial definido:

- quitar `<meta name="robots" content="noindex, nofollow">` de las dos páginas;
- cambiar `robots.txt` (hoy `Disallow: /`);
- usar URL absolutas del dominio en `og:image` y añadir `canonical`/`og:url`.

## Documentación

La carpeta `docs/` es local y queda fuera de git:

- `docs/pendientes.md`: información pendiente de Marketing, en una sola lista;
- `docs/draft-01.x/`: implementación, validación y capturas de cada draft (historial);
- `docs/qa/`: resultados de la última ejecución de pruebas.
