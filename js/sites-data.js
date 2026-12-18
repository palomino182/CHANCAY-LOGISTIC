/* Catálogo editorial y fuente única de cada sede (dirección, coordenadas, fotos, video).
   null NO equivale a cero: nunca colocar un pin sin evidencia. No contiene ubicaciones simuladas.
   Video institucional: mientras `video` sea null solo se muestra la fotografía.
   Formato esperado, archivos alojados en el sitio (assets/video/), sin reproducción automática:
   video: { title: 'Recorrido por la Sede Ate', duration: 'PT1M30S', poster: 'assets/video/ate-poster.webp',
            sources: [{ src: 'assets/video/ate.webm', type: 'video/webm' }, { src: 'assets/video/ate.mp4', type: 'video/mp4' }],
            captions: { src: 'assets/video/ate.es.vtt', srclang: 'es', label: 'Español' } }
   Ver docs/draft-01.4/technical.md.
   Cada sede puede tener varios locales en `locations` (nombre, dirección y coordenadas
   WGS84 con 6 decimales). Solo se muestran en el mapa los marcados `verified: true` con la sede
   validada (`validation.coordinates`, `coordinateSource`, `validatedAt`). Ver docs/draft-01.7/technical.md. */
(function (root) {
  const sites = [
    {
      id: 'ate', name: 'Sede Ate', legalName: null, zone: 'Lima Este',
      address: null, latitude: null, longitude: null,
      locations: [
        { id: 'ate-1', name: 'Ate 1', address: 'Ctra. Central Km. 8.6, Ate 15491', latitude: -12.021862, longitude: -76.907622, verified: true },
        { id: 'ate-2', name: 'Ate 2', address: 'Av. Esperanza 320, Lima 15491', latitude: -12.023806, longitude: -76.906731, verified: true }
      ],
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/ate.webp', alt: 'Fotografía asociada a Ate en el sitio oficial; ubicación fotográfica por confirmar' }],
      video: null,
      validation: { status: 'partial', address: true, coordinates: true, services: false, capacities: false, coordinateSource: 'Marketing — ubicaciones confirmadas (18/12/2026)', validatedAt: '2026-12-18' },
      publication: 'preview', source: 'Marketing · Draft 01.1; ubicaciones Draft 01.7',
      pendingEvidence: { publishedArea: '54.000 m²', source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Área publicada en el sitio; vigencia, titularidad y disponibilidad pendientes.' }
    },
    {
      id: 'chorrillos', name: 'Sede Chorrillos', legalName: null, zone: 'Lima Sur',
      address: null, latitude: null, longitude: null,
      locations: [
        { id: 'chorrillos-1', name: 'Chorrillos 1', address: 'Av. Defensores del Morro - Lt A-10 Fundo Villa Baja - Chorrillos', latitude: -12.2085, longitude: -76.986074, verified: true },
        { id: 'chorrillos-3', name: 'Chorrillos 3', address: 'Av. Defensores del Morro (Ex-Huay) Mz. Lt 12A13 Lotiz Fundo Villa Baja', latitude: -12.208581, longitude: -76.985823, verified: true }
      ],
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/chorrillos.webp', alt: 'Fotografía asociada a Chorrillos en el sitio oficial; ubicación fotográfica por confirmar' }],
      video: null,
      validation: { status: 'partial', address: true, coordinates: true, services: false, capacities: false, coordinateSource: 'Marketing — ubicaciones confirmadas (18/12/2026)', validatedAt: '2026-12-18' },
      publication: 'preview', source: 'Marketing · Draft 01.1; ubicaciones Draft 01.7',
      pendingEvidence: { publishedArea: '210.000 m²', source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Área publicada en el sitio; vigencia, titularidad y disponibilidad pendientes.' }
    },
    {
      id: 'oquendo', name: 'Sede Oquendo', legalName: null, zone: 'Callao',
      address: null, latitude: null, longitude: null,
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/oquendo.webp', alt: 'Fotografía asociada a Oquendo en el sitio oficial; ubicación fotográfica por confirmar' }],
      video: null,
      validation: { status: 'pending', address: false, coordinates: false, services: false, capacities: false, coordinateSource: null, validatedAt: null },
      publication: 'hidden' /* Solo se publican sedes con ubicación confirmada por Marketing */, source: 'Marketing · Draft 01.1',
      pendingEvidence: { publishedArea: null, source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Sin capacidad cuantificada confirmada.' }
    }
  ];
  if (typeof module === 'object' && module.exports) module.exports = sites;
  else root.CHANCAY_SITES = sites;
})(typeof window === 'undefined' ? globalThis : window);
