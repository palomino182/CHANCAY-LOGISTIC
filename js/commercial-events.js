/* Contrato interno anónimo. No SDK, red, cookies, storage ni lectura de UTMs.
   Un clic de intención NO acredita un lead. No se recibe texto del formulario. */
(() => {
  const allowed = new Set(['service_selected', 'storage_mode_selected', 'whatsapp_clicked', 'quote_clicked', 'solution_viewed', 'solution_selected', 'associated_services_selected', 'promotion_clicked']);
  window.ChancayCommercialEvents = Object.freeze({
    emit(eventName, { serviceId = null, storageModeId = null, solutionId = null, serviceRefs = null, promotionId = null } = {}, channel = null) {
      if (!allowed.has(eventName)) return;
      const catalog = window.CHANCAY_SERVICES;
      const service = catalog.services.find(item => item.enabled && item.id === serviceId);
      const solution = window.CHANCAY_SOLUTIONS?.find(item => item.enabled && item.id === solutionId);
      if (!service && !solution) return;
      const modality = catalog.storageModalities.find(item => item.enabled && service?.modalities.includes(item.id) && item.id === storageModeId);
      const relations = solution ? window.ChancayCommercialCatalog.resolve(serviceRefs || solution.serviceRefs).filter(ref => solution.serviceRefs.some(item => window.ChancayCommercialCatalog.key(item) === ref.key)) : [];
      const campaign = window.CHANCAY_PROMOTIONS?.find(item => item.id === promotionId && item.solutionId === solution?.id && window.ChancayCommercialCatalog.campaignActive(item));
      if (eventName === 'promotion_clicked' && !campaign) return;
      const detail = Object.freeze({
        schemaVersion: 2, eventName, serviceId: service?.id || null, subserviceId: null,
        storageModeId: modality?.id || null, businessUnitId: service?.businessUnitId || null,
        solutionId: solution?.id || null,
        associatedServices: Object.freeze(relations.map(ref => Object.freeze({ serviceId: ref.serviceId, subserviceId: ref.subserviceId, businessUnitId: ref.businessUnitId }))),
        promotionId: campaign?.id || null,
        channel: ['whatsapp', 'quote'].includes(channel) ? channel : null,
        page: Object.freeze({ id: catalog.page.id, path: catalog.page.path }),
        utm: Object.freeze({ source: null, medium: null, campaign: null, term: null, content: null }),
        conversionEvent: ['whatsapp_clicked', 'quote_clicked'].includes(eventName) ? eventName : null,
        leadStatus: 'unconfirmed'
      });
      document.dispatchEvent(new CustomEvent('chancay:commercial', { detail }));
    }
  });
})();
