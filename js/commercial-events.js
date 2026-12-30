/* Contrato interno anónimo (schemaVersion 4). Sin SDK, red, cookies, storage
   ni lectura de UTMs. Un clic de intención NO acredita un lead. Nunca recibe texto del
   formulario ni datos personales: solo identificadores de catálogo validados.
   Salida: CustomEvent `chancay:commercial` en document. Ver docs/draft-01.4/analytics.md.
   Eventos de documentación ética y página identificada por <body data-page-id>.
   Barra comercial — impresión (una por campaña o contexto y página vista),
   campaignId, activationContext y sectionId. Ver docs/draft-01.6/analytics.md. */
(() => {
  /* Requieren un servicio o una solución del catálogo (contrato 01.2/01.3). */
  const commercial = new Set(['service_selected', 'storage_mode_selected', 'solution_viewed', 'solution_selected', 'associated_services_selected', 'promotion_clicked']);
  /* Intención y canales sin servicio obligatorio. */
  const generic = new Set(['whatsapp_clicked', 'quote_clicked', 'quote_submitted', 'contact_channel_clicked', 'service_interest', 'site_video_played', 'site_video_completed', 'document_opened', 'ethics_channel_clicked', 'activation_bar_impression']);
  const pages = { 'corporate-landing': '/', ethics: '/etica.html', 'virtual-tour-chorrillos-3': '/chorrillos-3.html' };
  const emptyCatalog = { services: [], storageModalities: [], businessUnits: [], page: { id: 'corporate-landing', path: '/' } };
  const conversions = new Set(['whatsapp_clicked', 'quote_clicked', 'quote_submitted', 'contact_channel_clicked']); // el canal ético no es una conversión comercial
  const channels = new Set(['whatsapp', 'quote', 'phone', 'email', 'social']);
  const oncePerPage = new Set(['site_video_played', 'site_video_completed']);
  const impressions = new Set();
  const emitted = new Set();
  let previous = { key: null, time: 0 };
  const slug = value => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value) ? value : null;

  function emit(eventName, refs = {}, channel = null) {
    if (!commercial.has(eventName) && !generic.has(eventName)) return;
    const { serviceId = null, storageModeId = null, solutionId = null, serviceRefs = null, promotionId = null,
      unitId = null, siteId = null, placement = null, socialNetwork = null, messageContext = null, documentId = null, certificationId = null,
      campaignId = null, activationContext = null, sectionId = null } = refs || {};
    const catalog = window.CHANCAY_SERVICES || emptyCatalog;
    const pageId = pages[document.body?.dataset.pageId] ? document.body.dataset.pageId : catalog.page.id;
    const ethicsView = window.ChancayEthics;
    const document_ = ethicsView?.documents.find(item => item.id === documentId) || null;
    const certification = ethicsView?.certifications.find(item => item.id === certificationId) || null;
    const service = catalog.services.find(item => item.enabled && item.id === serviceId);
    const solution = window.CHANCAY_SOLUTIONS?.find(item => item.enabled && item.id === solutionId);
    const unit = catalog.businessUnits?.find(item => item.id === unitId) || null;
    const site = window.CHANCAY_SITES?.find(item => item.id === siteId && ['preview', 'published'].includes(item.publication)) || null;
    const network = window.CHANCAY_CONFIG.contact.social.find(item => item.id === socialNetwork && item.confirmed === true) || null;
    const units = Object.keys(window.CHANCAY_CONFIG.whatsappMessages.units);
    const context = ['general', 'sedes', 'site', 'campaign', 'tour', 'tourArea', 'tourYard'].includes(messageContext) || (typeof messageContext === 'string' && messageContext.startsWith('units.') && units.includes(messageContext.slice(6))) ? messageContext : null;
    const channelId = channels.has(channel) ? channel : null;
    /* Barra comercial: solo campañas que la barra está mostrando y contextos configurados. */
    const activation = window.CHANCAY_ACTIVATION;
    const barCampaign = slug(campaignId) && window.ChancayActivation?.isLive(campaignId) ? campaignId : null;
    const barContext = activation && Object.hasOwn(activation.contexts, activationContext) ? activationContext : null;
    const section = slug(sectionId) && document.getElementById(sectionId) ? sectionId : null;

    if (commercial.has(eventName) && !service && !solution) return;
    if (eventName === 'service_interest' && !unit && !service && !solution) return;
    if (oncePerPage.has(eventName) && !(site && site.video)) return;
    if (eventName === 'contact_channel_clicked' && !['phone', 'email', 'social'].includes(channelId)) return;
    if (eventName === 'contact_channel_clicked' && channelId === 'social' && !network) return;
    if (eventName === 'document_opened' && !document_ && !certification) return;
    if (eventName === 'ethics_channel_clicked' && !ethicsView?.channel) return;
    if (eventName === 'activation_bar_impression' && !barContext) return;

    const modality = catalog.storageModalities.find(item => item.enabled && service?.modalities.includes(item.id) && item.id === storageModeId);
    const relations = solution && window.ChancayCommercialCatalog ? window.ChancayCommercialCatalog.resolve(serviceRefs || solution.serviceRefs).filter(ref => solution.serviceRefs.some(item => window.ChancayCommercialCatalog.key(item) === ref.key)) : [];
    const campaign = window.CHANCAY_PROMOTIONS?.find(item => item.id === promotionId && item.solutionId === solution?.id && window.ChancayCommercialCatalog?.campaignActive(item));
    if (eventName === 'promotion_clicked' && !campaign) return;

    const detail = Object.freeze({
      schemaVersion: 4, eventName, serviceId: service?.id || null, subserviceId: null,
      storageModeId: modality?.id || null, businessUnitId: service?.businessUnitId || unit?.businessUnitId || null,
      solutionId: solution?.id || null,
      associatedServices: Object.freeze(relations.map(ref => Object.freeze({ serviceId: ref.serviceId, subserviceId: ref.subserviceId, businessUnitId: ref.businessUnitId }))),
      promotionId: campaign?.id || null,
      unitId: unit?.id || null, siteId: site?.id || null,
      placement: slug(placement), messageContext: context, socialNetwork: network?.id || null,
      documentId: document_?.id || null, documentType: document_?.type || null, certificationId: certification?.id || null,
      campaignId: barCampaign, activationContext: barContext, sectionId: section,
      channel: channelId,
      page: Object.freeze({ id: pageId, path: pages[pageId] }),
      utm: Object.freeze({ source: null, medium: null, campaign: null, term: null, content: null }),
      conversionEvent: conversions.has(eventName) ? eventName : null,
      leadStatus: 'unconfirmed'
    });

    /* Sin duplicados: un video cuenta una vez por sede y carga de página; un mismo evento
       idéntico en menos de 600 ms (doble clic, propagación) se descarta. */
    const key = JSON.stringify(detail);
    if (eventName === 'activation_bar_impression') { const id = `${detail.page.id}:${detail.campaignId || detail.activationContext}`; if (impressions.has(id)) return; impressions.add(id); }
    if (oncePerPage.has(eventName)) { const id = `${eventName}:${detail.siteId}`; if (emitted.has(id)) return; emitted.add(id); }
    const now = Date.now();
    if (previous.key === key && now - previous.time < 600) return;
    previous = { key, time: now };

    document.dispatchEvent(new CustomEvent('chancay:commercial', { detail }));
    /* Preparado, desactivado: solo reenvía si se autoriza y ya existe un dataLayer. */
    if (window.CHANCAY_CONFIG.analytics?.forwardToDataLayer === true && Array.isArray(window.dataLayer)) window.dataLayer.push({ event: `chancay_${eventName}`, chancay: detail });
  }
  window.ChancayCommercialEvents = Object.freeze({ emit });
})();
