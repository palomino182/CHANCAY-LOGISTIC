/* Configuración comercial centralizada.
   1. `promotions`: beneficios por solución (Draft 01.3). Propuesta NO autorizada. No activar
      sin aprobación y condiciones completas. Fechas con hora y zona, por ejemplo -05:00 (Lima).
   2. `activation` (Draft 01.6): barra comercial permanente de index.html y etica.html.
      Formato y reglas en docs/draft-01.6/campaigns.md. Tras editar: npm run sync y npm run test:activation. */
(function (root) {
  const promotions = [{
    id: 'integral-storage-first-week',
    name: 'Primera semana de almacenamiento para Logística Integral 360°',
    benefit: 'Primera semana de almacenamiento gratis.',
    solutionId: 'integral-360', siteIds: ['oquendo', 'ate'],
    startsAt: null, endsAt: null, conditions: [], restrictions: [],
    active: false, approvalReference: null
  }];

  const activation = {
    label: 'Atención comercial',
    quote: { label: 'Solicitar cotización', shortLabel: 'Cotizar', href: '#contacto' },
    whatsappLabel: 'WhatsApp',
    /* Mensajes contextuales aprobados por Marketing (Draft 01.6). `whatsapp` es una clave de
       config.whatsappMessages; `unit` precarga el servicio en el formulario de cotización. */
    contexts: {
      general: { message: '¡Cotiza tu servicio logístico ahora!', whatsapp: 'general' },
      almacenes: { message: '¿Necesitas espacio de almacenamiento?', whatsapp: 'units.almacenes', unit: 'almacenes', businessUnitId: 'warehousing' },
      deposito: { message: 'Consulta nuestras soluciones de depósito temporal', whatsapp: 'units.deposito', unit: 'deposito', businessUnitId: 'temporary-deposit' },
      transporte: { message: 'Cotiza el transporte de tu próxima carga', whatsapp: 'units.transporte', unit: 'transporte', businessUnitId: 'transport' },
      aduanas: { message: 'Recibe asesoría para tus operaciones aduaneras', whatsapp: 'units.aduanas', unit: 'aduanas', businessUnitId: 'customs' },
      sedes: { message: 'Consulta nuestra infraestructura y disponibilidad', whatsapp: 'sedes' },
      ethics: { message: '¿Necesitas una solución logística? Conversemos', whatsapp: 'general' }
    },
    /* Sección visible → contexto. `intent`: usa el servicio elegido intencionalmente por el
       visitante (detalle de una unidad, selector, botones de una unidad) o, si no hay, el general.
       En móvil, las tarjetas de unidad se detectan también por desplazamiento. */
    pages: {
      'corporate-landing': {
        default: 'general',
        sections: {
          inicio: 'general', 'soluciones-integradas': 'general', soluciones: 'intent',
          almacenes: 'almacenes', deposito: 'deposito', transporte: 'transporte', aduanas: 'aduanas',
          'selector-soluciones': 'intent', sedes: 'sedes', nosotros: 'general', contacto: 'general'
        }
      },
      ethics: { default: 'ethics', sections: {} }
    },
    /* Campañas: ninguna aprobada. Una campaña vigente sustituye al mensaje contextual.
       Plantilla (copiar dentro del arreglo y completar):
       {
         id: 'campana-ejemplo',                 // minúsculas, números y guiones
         active: true,
         approvalReference: 'Correo de Marketing 2027-01-05',   // obligatoria
         title: 'Temporada alta',               // opcional, ≤ 24 caracteres
         message: 'Reserva espacio para tu carga', // obligatorio; título + mensaje ≤ 55 caracteres
         startsAt: '2027-01-10T08:00:00-05:00',  // hora de Perú (-05:00)
         endsAt: '2027-02-10T23:59:59-05:00',
         timeZone: 'America/Lima',
         priority: 10,                          // mayor número = mayor prioridad
         pages: ['corporate-landing', 'ethics'],
         sections: [],                          // vacío = todas; o ids: ['sedes', 'almacenes']
         unit: null,                            // opcional: 'almacenes' | 'deposito' | 'transporte' | 'aduanas'
         quote: { label: 'Solicitar cotización', href: '#contacto' },   // '#seccion' de inicio o https://
         whatsapp: { label: 'WhatsApp', message: 'Hola, me interesa la campaña…' }  // message opcional
       } */
    campaigns: []
  };

  if (typeof module === 'object' && module.exports) module.exports = { promotions, activation };
  else { root.CHANCAY_PROMOTIONS = promotions; root.CHANCAY_ACTIVATION = activation; }
})(typeof window === 'undefined' ? globalThis : window);
