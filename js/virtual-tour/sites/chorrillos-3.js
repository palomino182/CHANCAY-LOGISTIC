/* Recorrido virtual · Chorrillos 3. Configuración comercial del sitio, separada del motor
   (js/virtual-tour/viewer.js) y de la geometría (assets/models/chorrillos-3/model.json).
   Para una sede nueva (Ate, Oquendo): copiar este archivo, generar su modelo con
   tools/build-tour-model.cjs y crear su página a partir de chorrillos-3.html. Sin modelo real, no hay página.

   REGLAS DE CONTENIDO (Drafts 01.8 y 01.8.1, ver docs/draft-01.8):
   - Solo información técnica autorizada: área y alturas de la lámina A-1, como referencia (opción A).
   - Ningún dato operativo ni comercial no aprobado.
   - Cada tipo de instalación se dibuja con un único color neutro; el rojo de marca solo marca la selección.
   - Atributos de ficha con valor null = pendientes de validación: el componente no los muestra. */
(function (root) {
  const site = {
    id: 'chorrillos-3',
    siteId: 'chorrillos',            // sede en js/sites-data.js (formulario y eventos)
    locationId: 'chorrillos-3',      // punto verificado dentro de la sede
    name: 'Chorrillos 3',
    model: 'assets/models/chorrillos-3/model.json',
    poster: 'assets/images/tour/chorrillos-3.webp',
    note: 'Modelo tridimensional referencial de las instalaciones. Las características técnicas están sujetas a validación comercial.',
    sheetNote: 'Datos referenciales, sujetos a validación comercial.',
    source: 'Lámina A-1 del plano de distribución (noviembre de 2023). Valores referenciales.',

    /* Cámara: [destinoX, destinoZ, destinoY, distancia, ángulo polar, azimut] en metros y radianes. */
    camera: { home: [-6, 4, 0, 380, 0.8, 0.28], homePortrait: [-2, 4, 0, 420, 0.8, 0.28], plan: [0, 0, 0, 385, 0.001, 0], minDistance: 8, maxDistance: 1100 },
    /* Equipamiento ilustrativo: solo estructura de racks (sin mercancía). Vehículos de referencia de escala. */
    illustrative: { racks: true, vehicles: true },
    marks: { patio: 'Patio de maniobras', rampa: 'Rampa' },

    /* Instalaciones en el orden del selector. `type`: 'nave' | 'yard' (intemperie); `parts`: ids del modelo;
       `meta`: subtítulo en el selector; `whatsapp` y `quoteReason`: contexto comercial (js/config.js, js/sites-map.js). */
    infrastructure: [
      {
        id: 'nave-1', name: 'Nave 1', type: 'nave', parts: ['nave-1'], azimuth: 0.3,
        summary: 'Nave de almacenamiento techada en el frente norte del predio.',
        sheet: [['Área', '956.36 m²'], ['Altura útil', '6.05 m'], ['Altura máxima', '7.10 m']]
      },
      {
        id: 'nave-2', name: 'Nave 2', type: 'nave', parts: ['nave-2', 'nave-2a', 'nave-2b'], azimuth: 0.3,
        summary: 'Nave con un sector principal y dos sectores anexos (2A y 2B).',
        sheet: [['Área', '2,155.23 m²'], ['Altura útil', '7.10 / 6.80 m'], ['Altura máxima', '8.02 / 7.50 m'], ['Sectores 2A y 2B', '2.75 m útil · 5.35 m máx.']],
        detail: 'Incluye los sectores 2, 2A y 2B. Las alturas varían según el sector.'
      },
      {
        id: 'nave-3', name: 'Nave 3', type: 'nave', parts: ['nave-3'], azimuth: -0.6,
        summary: 'La nave de mayor altura del predio, con estructura de racks.',
        sheet: [['Área', '4,229.76 m²'], ['Altura útil', '13.47 m'], ['Altura máxima', '15.11 m']],
        detail: 'Los racks del modelo son ilustrativos.'
      },
      {
        id: 'nave-4', name: 'Nave 4', type: 'nave', parts: ['nave-4', 'nave-4-anexo'], azimuth: -0.6,
        summary: 'Nave de almacenamiento con un área contigua.',
        sheet: [['Área', '1,964.88 m²'], ['Área contigua', '317.40 m²'], ['Altura útil', '9.00 m'], ['Altura máxima', '10.08 m']]
      },
      {
        id: 'nave-5', name: 'Nave 5', type: 'nave', parts: ['nave-5'], azimuth: 0.3,
        summary: 'Nave de almacenamiento de gran superficie.',
        sheet: [['Área', '4,809.58 m²'], ['Altura útil', '7.30 m'], ['Altura máxima', '8.30 m']]
      },
      {
        id: 'intemperie', type: 'yard', parts: ['yard-1'], name: 'Área de almacenamiento a la intemperie', label: 'Área a la intemperie',
        meta: 'Almacenamiento exterior', camera: { azimuth: 0.35, polar: 0.82, distance: 1.7 },
        eyebrow: 'Ficha comercial', title: 'Almacenamiento a la intemperie',
        summary: 'Área exterior destinada a soluciones de almacenamiento de mercancías que no requieren infraestructura techada, según las características y condiciones de cada operación.',
        /* Pendientes de validación por Operaciones y Comercial: no se muestran mientras sean null. */
        sheet: [['Superficie total', null], ['Tipos de carga admitidos', null], ['Características operativas', null], ['Servicios complementarios', null]],
        detail: 'Cada operación se evalúa con el equipo comercial y de operaciones.',
        whatsapp: 'tourYard', quoteReason: 'intemperie'
      }
    ],
    /* 'overview' = vista general. Recorrido de 7 pasos y retorno a la vista general. */
    tour: { order: ['overview', 'nave-1', 'nave-2', 'nave-3', 'nave-4', 'nave-5', 'intemperie'], stepMs: 4600 },

    /* Integración comercial. Mensajes de WhatsApp: js/config.js (tour, tourArea, tourYard), con el número centralizado.
       Formulario: index.html precarga la sede y el motivo (js/sites-map.js, lista cerrada de motivos). */
    form: { quote: 'index.html?sede=chorrillos&ubicacion=chorrillos-3&consulta=recorrido#contacto', visit: 'index.html?sede=chorrillos&ubicacion=chorrillos-3&consulta=visita#contacto' }
  };
  if (typeof module === 'object' && module.exports) module.exports = site;
  else (root.CHANCAY_TOUR_SITES = root.CHANCAY_TOUR_SITES || {})[site.id] = site;
})(typeof window === 'undefined' ? globalThis : window);
