/* Propuesta NO autorizada. No activar sin aprobación y condiciones completas.
   Las fechas futuras deben incluir hora y zona, por ejemplo -05:00 para Lima. */
(function (root) {
  const promotions = [{
    id: 'integral-storage-first-week',
    name: 'Primera semana de almacenamiento para Logística Integral 360°',
    benefit: 'Primera semana de almacenamiento gratis.',
    solutionId: 'integral-360', siteIds: ['oquendo', 'ate'],
    startsAt: null, endsAt: null, conditions: [], restrictions: [],
    active: false, approvalReference: null
  }];
  if (typeof module === 'object' && module.exports) module.exports = promotions;
  else root.CHANCAY_PROMOTIONS = promotions;
})(typeof window === 'undefined' ? globalThis : window);
