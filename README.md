# CHANCAY LOGISTIC — Digital Experience 2027

**Draft 01.6 — Activación comercial permanente** · 16 de diciembre de 2026.

Franja comercial permanente (ámbar) en index.html y etica.html: arriba e independiente de la cabecera en escritorio y tablet, abajo en móvil. Incluye mensajes según la sección visitada, cotización y WhatsApp contextuales, campañas administrables desde `js/promotions-data.js` (ninguna activa) y analítica local v4 de impresiones y clics. Sustituye al botón flotante de WhatsApp y a la franja de borrador; la versión figura en el pie.

Consulta la [implementación 01.6](docs/draft-01.6/technical.md), [cómo configurar campañas](docs/draft-01.6/campaigns.md), la [analítica v4](docs/draft-01.6/analytics.md), la [validación](docs/draft-01.6/validation.md) y la [información pendiente de Marketing](docs/draft-01.6/pending-validation.md).

### Historial: Draft 01.5

**Ética y confianza corporativa.** Nueva página `etica.html` («Ética y datos» en el menú y el pie): tres pilares basados solo en fuentes oficiales, la Política de Privacidad oficial y una sección de documentación preparada para Código de Ética, Política de Seguridad de la Información, certificaciones y canal ético, que se publican solo al confirmarse en `js/ethics-data.js`. La página principal conserva la compactación del Draft 01.4.

Consulta la [implementación 01.5](docs/draft-01.5/technical.md), la [validación](docs/draft-01.5/validation.md) y la [información pendiente de Marketing consolidada](docs/draft-01.5/pending-validation.md).

### Historial: Draft 01.4

**Optimización de experiencia y conversión comercial.** Página principal un 39,5 % más corta en móvil (390 px) y un 35 % en escritorio (1440 px). Incluye:
- soluciones integradas como bloque principal y unidades de negocio en cuadrícula compacta;
- WhatsApp flotante tras la portada y mensajes contextuales por unidad, sede y canal;
- canales corporativos centralizados con publicación solo de datos confirmados;
- video institucional por sede bajo demanda, preparado para recibir el material oficial;
- analítica local `schemaVersion 3`, sin rastreadores.

Consulta la [implementación 01.4](docs/draft-01.4/technical.md), la [analítica](docs/draft-01.4/analytics.md), la [información pendiente de Marketing](docs/draft-01.4/pending-validation.md) y la [validación con alturas antes/después](docs/draft-01.4/validation.md).

### Historial: Draft 01.3

Cuatro propuestas comerciales, con protagonismo de Logística Integral 360°, servicios asociados ajustables, cotización editable y WhatsApp contextual. Promoción preparada e inactiva. Consulta la [implementación 01.3](docs/draft-01.3/technical.md), las [validaciones pendientes](docs/draft-01.3/pending-validation.md) y los [resultados de pruebas](docs/draft-01.3/validation.md).

Incluye selector de cinco necesidades comerciales y cinco modalidades de almacenamiento. WhatsApp contextual se abre solo por clic explícito; el mensaje queda para revisión/envío manual. No requiere formulario. «Preparar cotización» conserva el formulario demostrativo sin transmisión.

Documentación vigente: [implementación y archivos modificados](docs/draft-01.2/technical.md), [servicios y rangos pendientes](docs/draft-01.2/pending-validation.md), [pruebas y Lighthouse](docs/draft-01.2/validation.md). Los documentos y capturas de Draft 01 y 01.1 permanecen como historial.

Continuación del Draft 01, con branding, fotografías, formulario demostrativo y noindex conservados. RUC y canales comerciales actualizados desde Marketing. WhatsApp habilitado tras confirmación expresa del usuario.

## Abrir el prototipo

La landing, la lista de sedes y el formulario funcionan abriendo `index.html` directamente. **Para el mapa, usar el servidor local indicado abajo**: OpenStreetMap necesita conexión y Referer HTTP; geolocalización requiere HTTPS o localhost. Leaflet, HTML, CSS, JavaScript e imágenes se sirven localmente. La cartografía externa se solicita solo al abrir el mapa. Los enlaces a canales oficiales abren servicios reales.

Para revisión con servidor local, desde esta carpeta:

```sh
node tools/serve.cjs
```

Abre http://127.0.0.1:4173. Detén el servidor con Ctrl+C. Solo escucha en la interfaz local.

No hay coordenadas de sedes verificadas todavía: el mapa ofrece un encuadre regional de Lima–Callao, sin pines provisionales. «Ver en el mapa» y «Cómo llegar» se habilitan por sede al validar su ubicación; «Encontrar la sede más cercana» explica el pendiente sin solicitar ubicación innecesaria. Las funciones completas se verificaron con fixtures aislados de desarrollo, nunca publicados como sedes reales.

## Configuración y documentación actual

- `js/services-data.js`: catálogo comercial, rangos orientativos, mensajes, canales, unidades y futuras subcategorías/landings. Los servicios nuevos se agregan aquí sin repetir HTML.
- `js/service-selector.js`: selección progresiva, mensajes codificados, reinicio y contexto para cotización. Renderizado diferido al acercarse a la sección.
- `js/commercial-events.js`: eventos locales sin red, almacenamiento, datos personales ni analítica; clic no equivale a lead confirmado. UTMs reservadas en null.

- `js/config.js`: única fuente corporativa (Draft 01.4): teléfonos, WhatsApp, correos, redes sociales, mensajes de WhatsApp y opción de analítica. Solo se publica lo marcado `confirmed: true`. También contiene la configuración del proveedor cartográfico.
- `js/promotions-data.js`, `js/activation-bar.js`: barra comercial, mensajes por sección y campañas (guía en `docs/draft-01.6/campaigns.md`).
- `js/ethics-data.js`, `js/ethics.js`: documentos, certificaciones, canal ético y pilares de `etica.html` (reglas en `docs/draft-01.5/technical.md`).
- `partials/header.html`, `partials/footer.html`: cabecera y pie comunes; `npm run sync` los inserta en ambas páginas.
- `js/contact.js`, `js/icons.js`: canales derivados de la configuración e iconografía compartida (navegador y `sync`).
- `js/sites-data.js`: dirección, coordenadas, fotos y `video` de cada sede (formato en `docs/draft-01.4/technical.md`). Después de editar, ejecutar `npm run sync` para regenerar el HTML estático. El runtime también actualiza los enlaces desde esta fuente.
- `docs/draft-01.1/technical.md`: implementación, fuentes, requisitos y archivos modificados.
- `docs/draft-01.1/pending-validation.md`: información necesaria para activar ubicaciones reales.
- `docs/draft-01.1/validation.md`: resultados, comparación Lighthouse y límites de las pruebas.
- `docs/draft-01.1/screenshots/`: capturas responsive y QA; las que incluyen `qa` o `NOT-REAL` usan cartografía de prueba, no son capturas comerciales.

Los documentos `docs/draft-01.md`, `docs/content-inventory.md`, `docs/validation.md`, `docs/source-*` y `docs/screenshots/` conservan el historial del Draft 01. Sus datos de contacto antiguos son evidencia histórica, no configuración vigente. Los nuevos datos de Marketing prevalecen.

## Entrega

- `index.html`: contenido semántico y componentes de la landing.
- `css/`: tokens, estilos base, componentes, secciones y responsive.
- `js/main.js`: datos corporativos, navegación móvil y formulario demostrativo.
- `js/sites-map.js`, `css/sites-map.css`: directorio, mapa, geolocalización y alternativa sin cartografía.
- `assets/vendor/leaflet/`: Leaflet 1.9.4 local, licencia y origen con SHA-256.
- `assets/brand/`: archivos oficiales sin modificaciones.
- `assets/images/`: originales recuperados y derivados WebP optimizados.
- `docs/design-system.md`: decisiones y sistema visual.
- `docs/content-inventory.md`: fuentes, atribuciones y pendientes.
- `docs/draft-01.md`: alcance, decisiones y siguientes pasos.
- `docs/qa-results.json`, `docs/screenshots/`: resultados y capturas de los seis anchos.
- `docs/source-*`: evidencia de las páginas oficiales consultadas, no cargada por la landing.

## Validación reproducible

Node.js 22 o posterior. Las dependencias son exclusivamente herramientas de desarrollo; la web no las utiliza.

```sh
npm ci
npm start
# En otra terminal:
npm test
npm run test:map
npm run test:selector
npm run test:solutions
npm run test:conversion
npm run test:ethics
npm run test:activation
npm run measure -- after-01.6
npm run measure -- etica-01.6 etica.html
node tools/sync-config.cjs --check
```

Los scripts de QA usan Chrome instalado en la ruta de Windows indicada en `tools/qa.cjs` y `tools/qa-map.cjs`. En otro equipo, ajustar `executablePath`. Prueban 375, 390, 768, 1024, 1440 y 1920 px, accesibilidad e interacciones. El mapa se prueba con teselas interceptadas para no descargar cartografía de OpenStreetMap mediante bots. Las ubicaciones ficticias solo viven en `tools/fixtures/`, carpeta bloqueada por el servidor de preview. La geolocalización simulada también se limita al contexto aislado de Playwright.

## Límites

No hay backend, almacenamiento, CRM, analítica ni autenticación. Formulario sin envíos y sin persistencia. `noindex` en HTML, `robots.txt` y servidor local. Sin publicación, commits ni cambios en producción. Los enlaces operativos heredados pendientes de validación están documentados; no se han activado accesos de extranet.

Antes de publicar, validar información corporativa y política aplicable, sustituir la confirmación de demostración, definir el dominio para Open Graph y revisar de forma deliberada `noindex`.
