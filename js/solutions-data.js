/* Propuestas comerciales, no planes ni tarifas. Draft 01.4: textos de acción unificados;
   solo la propuesta destacada usa fotografía (las demás, icono) para no repetir imágenes. Los servicios son referencias
   al catálogo de Draft 01.2; no duplicar sus definiciones en este archivo. */
(function (root) {
  const solutions = [
    {
      id: 'storage', title: 'Almacenamiento', enabled: true, featured: false, icon: 'warehouse',
      eyebrow: 'Espacio para tu operación',
      description: 'Evaluemos infraestructura y servicios de almacenamiento adaptados a las necesidades de tu empresa.',
      serviceRefs: [{ serviceId: 'warehousing' }],
      evaluationTopics: ['Control de inventarios y servicios de valor agregado.', 'Requerimientos de seguridad operativa y ubicación.', 'Almacenamiento especializado, sujeto a validación técnica.'],
      image: 'assets/images/ate.webp', imageAlt: 'Fotografía oficial de almacenamiento en racks, como apoyo visual de la solución',
      quoteLabel: 'Solicitar cotización', whatsappLabel: 'WhatsApp',
      inquiry: 'Hola, estoy interesado en una solución de almacenamiento para mi empresa.',
      closing: 'Me gustaría consultar las condiciones y disponibilidad, y solicitar una cotización.',
      quoteFormValue: 'Almacenes', validation: 'commercial-operations-validation-required', landing: null
    },
    {
      id: 'customs-management', title: 'Gestión aduanera', enabled: true, featured: false, icon: 'document',
      eyebrow: 'Comercio exterior',
      description: 'Conversemos sobre la gestión de tus operaciones de comercio exterior y sus requerimientos documentales.',
      serviceRefs: [{ serviceId: 'customs-import' }],
      evaluationTopics: ['Despacho aduanero y gestión documental.', 'Trámites VUCE y clasificación arancelaria, previa validación.', 'Asesoría especializada según el alcance aprobado.'],
      image: 'assets/images/operations.webp', imageAlt: 'Fotografía oficial de operaciones con mercancía; imagen de apoyo, no una oficina aduanera',
      quoteLabel: 'Solicitar cotización', whatsappLabel: 'WhatsApp',
      inquiry: 'Hola, estoy interesado en una solución de gestión aduanera y comercio exterior.',
      closing: 'Me gustaría evaluar el alcance del servicio y solicitar una cotización para mi empresa.',
      quoteFormValue: 'Agencia de aduanas', validation: 'commercial-entity-validation-required', landing: null
    },
    {
      id: 'integral-360', title: 'Logística Integral 360°', enabled: true, featured: true, icon: 'route',
      eyebrow: 'Una visión de principio a fin',
      description: 'Centraliza la conversación sobre tu cadena logística. Una propuesta coordinada para conectar cada etapa de tu operación.',
      serviceRefs: [{ serviceId: 'customs-import' }, { serviceId: 'transport-distribution', subserviceId: 'transport' }, { serviceId: 'warehousing' }, { serviceId: 'transport-distribution', subserviceId: 'distribution' }],
      evaluationTopics: ['Coordinación integral y servicios complementarios.', 'Distribución de última milla, sujeta a cobertura y alcance.', 'Esquema de atención con ejecutivo dedicado, por confirmar.'],
      image: 'assets/images/oquendo.webp', imageAlt: 'Patio de contenedores con equipos de manipulación de carga; fotografía publicada en la web oficial de Chancay Logistic',
      quoteLabel: 'Solicitar cotización', whatsappLabel: 'Hablar con un especialista',
      inquiry: 'Hola, estoy interesado en una solución de logística integral para mi empresa.',
      closing: 'Me gustaría conversar con un especialista para evaluar mis necesidades y confirmar el alcance y la disponibilidad de los servicios.',
      quoteFormValue: 'Solución integral / Otro', validation: 'commercial-operations-validation-required', landing: null
    },
    {
      id: 'project-cargo', title: 'Carga proyecto y sobredimensionada', enabled: true, featured: false, icon: 'crane',
      eyebrow: 'Operaciones de alta complejidad',
      description: 'Una evaluación a medida para los requerimientos de transporte y gestión de tus operaciones especiales.',
      serviceRefs: [{ serviceId: 'transport-distribution', subserviceId: 'project-oversized' }],
      evaluationTopics: ['Evaluación de rutas críticas y permisos especiales.', 'Coordinación de equipos y transporte sobredimensionado.', 'Planificación operativa, sujeta a viabilidad técnica.'],
      image: 'assets/images/oquendo.webp', imageAlt: 'Fotografía operativa oficial de apoyo; no acredita equipos o capacidades para carga proyecto',
      quoteLabel: 'Solicitar cotización', whatsappLabel: 'WhatsApp',
      inquiry: 'Hola, necesito información sobre soluciones de transporte y gestión de carga proyecto o sobredimensionada.',
      closing: 'Me gustaría solicitar una evaluación comercial y técnica para mi operación.',
      quoteFormValue: 'Transporte', validation: 'technical-feasibility-validation-required', landing: null
    }
  ];
  if (typeof module === 'object' && module.exports) module.exports = solutions;
  else root.CHANCAY_SOLUTIONS = solutions;
})(typeof window === 'undefined' ? globalThis : window);
