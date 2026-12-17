/* Catálogo comercial de Marketing, Draft 01.2 (unidades de negocio: Draft 01.4). Fuente única de opciones y copy.
   Propuestas de consulta: no acreditan disponibilidad, certificaciones ni conservación. */
(function (root) {
  const catalog = {
    page: { id: 'corporate-landing', path: '/' },
    channels: [
      { id: 'whatsapp', label: 'Consultar por WhatsApp', enabled: true },
      { id: 'quote', label: 'Preparar cotización', enabled: true }
    ],
    messages: {
      opening: 'Hola, estoy interesado en {service}.',
      modality: 'Modalidad: {modality}.',
      closing: 'Me gustaría confirmar disponibilidad y recibir información y una cotización para mi empresa.',
      storageCaveat: 'La modalidad y los rangos térmicos están sujetos a validación de Operaciones y Calidad.'
    },
    services: [
      { id: 'customs-import', title: 'Aduanas e importación', shortLabel: 'Gestión aduanera', fullTitle: 'Despacho de Aduanas e Importación',
        description: 'Conversemos sobre el despacho aduanero y los requerimientos de tu importación.',
        inquiryText: 'el despacho de aduanas e importación', icon: 'document', businessUnitId: 'customs', quoteFormValue: 'Agencia de aduanas',
        enabled: true, availability: 'confirm-on-inquiry', modalities: [], subservices: [], landing: null, channels: ['whatsapp', 'quote'] },
      { id: 'warehousing', title: 'Almacenaje y logística de almacén', shortLabel: 'Almacenamiento', fullTitle: 'Servicios de Almacenaje Simple / Aduanero y Logística de Almacén',
        description: 'Cuéntanos qué necesita tu carga. Selecciona la modalidad que deseas consultar.',
        inquiryText: 'los servicios de almacenaje simple / aduanero y logística de almacén', icon: 'warehouse', businessUnitId: 'warehousing', quoteFormValue: 'Almacenes',
        enabled: true, availability: 'operations-quality-validation-required', modalities: ['ambient', 'controlled-cold', 'refrigerated', 'frozen', 'conventional-special'], subservices: [], landing: null, channels: ['whatsapp', 'quote'] },
      { id: 'transport-distribution', title: 'Transporte y distribución', hint: 'Nacional e internacional', fullTitle: 'Transporte y Distribución Nacional e Internacional',
        description: 'Consulta alternativas para movilizar y distribuir tu carga, dentro y fuera del país.',
        inquiryText: 'el transporte y la distribución nacional e internacional', icon: 'truck', businessUnitId: 'transport', quoteFormValue: 'Transporte',
        enabled: true, availability: 'confirm-on-inquiry', modalities: [], subservices: [
          { id: 'transport', title: 'Transporte', enabled: true, validation: 'confirm-on-inquiry' },
          { id: 'distribution', title: 'Distribución', enabled: true, validation: 'confirm-on-inquiry' },
          { id: 'project-oversized', title: 'Carga proyecto y sobredimensionada', enabled: true, validation: 'commercial-operations-validation-required' }
        ], landing: null, channels: ['whatsapp', 'quote'] },
      { id: 'international-freight', title: 'Carga internacional', hint: 'Marítima y aérea', fullTitle: 'Carga Internacional Marítima y Aérea',
        description: 'Inicia una consulta sobre tu próximo embarque marítimo o aéreo.',
        inquiryText: 'la carga internacional marítima y aérea', icon: 'plane', businessUnitId: 'international-freight', quoteFormValue: 'Solución integral / Otro',
        enabled: true, availability: 'confirm-on-inquiry', modalities: [], subservices: [], landing: null, channels: ['whatsapp', 'quote'] },
      { id: 'cargo-insurance', title: 'Seguro de carga y gestión de riesgos', fullTitle: 'Seguro de Carga y Gestión de Riesgos',
        description: 'Consulta el alcance y las alternativas disponibles para las necesidades de protección de tu carga.',
        inquiryText: 'el seguro de carga y la gestión de riesgos', icon: 'shield', businessUnitId: 'risk-management', quoteFormValue: 'Solución integral / Otro',
        enabled: true, availability: 'commercial-validation-required', modalities: [], subservices: [], landing: null, channels: ['whatsapp', 'quote'],
        availabilityNote: 'Servicio propuesto por Marketing. Disponibilidad, entidad prestadora, condiciones y alcance por confirmar.' }
    ],
    /* Draft 01.4: unidades de negocio de la cuadrícula compacta (#almacenes, #deposito,
       #transporte, #aduanas). El id coincide con el ancla y con config.whatsappMessages.units. */
    businessUnits: [
      { id: 'almacenes', title: 'Almacenes', businessUnitId: 'warehousing', icon: 'warehouse', quoteFormValue: 'Almacenes' },
      { id: 'deposito', title: 'Depósito temporal', businessUnitId: 'temporary-deposit', icon: 'container', quoteFormValue: 'Depósito temporal' },
      { id: 'transporte', title: 'Transporte', businessUnitId: 'transport', icon: 'truck', quoteFormValue: 'Transporte' },
      { id: 'aduanas', title: 'Agencia de aduanas', businessUnitId: 'customs', icon: 'document', quoteFormValue: 'Agencia de aduanas' }
    ],
    storageModalities: [
      { id: 'ambient', title: 'Temperatura ambiente', enabled: true, minC: null, maxC: 30,
        description: 'Consulta las condiciones ambientales que requiere tu mercancía.',
        validation: 'pending-operations-quality', pendingExcursionMaxC: 32 },
      { id: 'controlled-cold', title: 'Frío controlado', enabled: true, minC: 15, maxC: 25,
        description: 'Consulta para farmacéuticos, cosméticos e insumos sensibles.', validation: 'pending-operations-quality' },
      { id: 'refrigerated', title: 'Refrigerado', enabled: true, minC: 2, maxC: 8,
        description: 'Consulta para perecederos e insumos médicos.', validation: 'pending-operations-quality' },
      { id: 'frozen', title: 'Congelado', enabled: true, minC: -18, maxC: 0,
        description: 'Consulta el rango de conservación requerido por tu producto.', validation: 'pending-operations-quality' },
      { id: 'conventional-special', title: 'Convencional o requerimiento especial', enabled: true, minC: null, maxC: null,
        description: 'Conversemos sobre otras condiciones o una necesidad a medida.', validation: 'pending-operations-quality' }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = catalog;
  else root.CHANCAY_SERVICES = catalog;
})(typeof window === 'undefined' ? globalThis : window);
