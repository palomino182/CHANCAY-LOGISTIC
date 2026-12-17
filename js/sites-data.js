/* Catálogo editorial y fuente única de cada sede (dirección, coordenadas, fotos, video).
   null NO equivale a cero: nunca colocar un pin sin evidencia. No contiene ubicaciones simuladas.
   Video institucional (Draft 01.4): mientras `video` sea null solo se muestra la fotografía.
   Formato esperado, archivos alojados en el sitio (assets/video/), sin reproducción automática:
   video: { title: 'Recorrido por la Sede Ate', duration: 'PT1M30S', poster: 'assets/video/ate-poster.webp',
            sources: [{ src: 'assets/video/ate.webm', type: 'video/webm' }, { src: 'assets/video/ate.mp4', type: 'video/mp4' }],
            captions: { src: 'assets/video/ate.es.vtt', srclang: 'es', label: 'Español' } }
   Ver docs/draft-01.4/technical.md. */
(function (root) {
  const sites = [
    {
      id: 'ate', name: 'Sede Ate', legalName: null, zone: 'Lima Este',
      address: null, latitude: null, longitude: null,
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/ate.webp', alt: 'Fotografía asociada a Ate en el sitio oficial; ubicación fotográfica por confirmar' }],
      video: null,
      validation: { status: 'pending', address: false, coordinates: false, services: false, capacities: false, coordinateSource: null, validatedAt: null },
      publication: 'preview', source: 'Marketing · Draft 01.1',
      pendingEvidence: { publishedArea: '54.000 m²', source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Área publicada en el sitio; vigencia, titularidad y disponibilidad pendientes.' }
    },
    {
      id: 'chorrillos', name: 'Sede Chorrillos', legalName: null, zone: 'Lima Sur',
      address: null, latitude: null, longitude: null,
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/chorrillos.webp', alt: 'Fotografía asociada a Chorrillos en el sitio oficial; ubicación fotográfica por confirmar' }],
      video: null,
      validation: { status: 'pending', address: false, coordinates: false, services: false, capacities: false, coordinateSource: null, validatedAt: null },
      publication: 'preview', source: 'Marketing · Draft 01.1',
      pendingEvidence: { publishedArea: '210.000 m²', source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Área publicada en el sitio; vigencia, titularidad y disponibilidad pendientes.' }
    },
    {
      id: 'oquendo', name: 'Sede Oquendo', legalName: null, zone: 'Callao',
      address: null, latitude: null, longitude: null,
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/oquendo.webp', alt: 'Fotografía asociada a Oquendo en el sitio oficial; ubicación fotográfica por confirmar' }],
      video: null,
      validation: { status: 'pending', address: false, coordinates: false, services: false, capacities: false, coordinateSource: null, validatedAt: null },
      publication: 'preview', source: 'Marketing · Draft 01.1',
      pendingEvidence: { publishedArea: null, source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Sin capacidad cuantificada confirmada.' }
    }
  ];
  if (typeof module === 'object' && module.exports) module.exports = sites;
  else root.CHANCAY_SITES = sites;
})(typeof window === 'undefined' ? globalThis : window);
