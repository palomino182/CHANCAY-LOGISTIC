/* Catálogo editorial. null NO equivale a cero: nunca colocar un pin sin evidencia.
   No contiene ubicaciones simuladas. Ver docs/draft-01.1/technical.md. */
(function (root) {
  const sites = [
    {
      id: 'ate', name: 'Sede Ate', legalName: null, zone: 'Lima Este',
      address: null, latitude: null, longitude: null,
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/ate.webp', alt: 'Fotografía asociada a Ate en el sitio oficial; ubicación fotográfica por confirmar' }],
      validation: { status: 'pending', address: false, coordinates: false, services: false, capacities: false, coordinateSource: null, validatedAt: null },
      publication: 'preview', source: 'Marketing · Draft 01.1',
      pendingEvidence: { publishedArea: '54.000 m²', source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Área publicada en el sitio; vigencia, titularidad y disponibilidad pendientes.' }
    },
    {
      id: 'chorrillos', name: 'Sede Chorrillos', legalName: null, zone: 'Lima Sur',
      address: null, latitude: null, longitude: null,
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/chorrillos.webp', alt: 'Fotografía asociada a Chorrillos en el sitio oficial; ubicación fotográfica por confirmar' }],
      validation: { status: 'pending', address: false, coordinates: false, services: false, capacities: false, coordinateSource: null, validatedAt: null },
      publication: 'preview', source: 'Marketing · Draft 01.1',
      pendingEvidence: { publishedArea: '210.000 m²', source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Área publicada en el sitio; vigencia, titularidad y disponibilidad pendientes.' }
    },
    {
      id: 'oquendo', name: 'Sede Oquendo', legalName: null, zone: 'Callao',
      address: null, latitude: null, longitude: null,
      services: [], advantages: [], capacities: [],
      photos: [{ src: 'assets/images/oquendo.webp', alt: 'Fotografía asociada a Oquendo en el sitio oficial; ubicación fotográfica por confirmar' }],
      validation: { status: 'pending', address: false, coordinates: false, services: false, capacities: false, coordinateSource: null, validatedAt: null },
      publication: 'preview', source: 'Marketing · Draft 01.1',
      pendingEvidence: { publishedArea: null, source: 'https://www.chancaylogistic.com.pe/sedes/', note: 'Sin capacidad cuantificada confirmada.' }
    }
  ];
  if (typeof module === 'object' && module.exports) module.exports = sites;
  else root.CHANCAY_SITES = sites;
})(typeof window === 'undefined' ? globalThis : window);
