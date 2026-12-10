/* Relaciones y reglas compartidas entre presentación y eventos comerciales. */
(() => {
  const key = ref => `${ref.serviceId}:${ref.subserviceId || ''}`;
  function resolve(refs) {
    const seen = new Set();
    return (refs || []).flatMap(ref => {
      if (!ref || seen.has(key(ref))) return [];
      const service = window.CHANCAY_SERVICES.services.find(item => item.enabled && item.id === ref.serviceId);
      if (!service) return [];
      const subservice = ref.subserviceId ? service.subservices.find(item => item.enabled && item.id === ref.subserviceId) : null;
      if (ref.subserviceId && !subservice) return [];
      seen.add(key(ref));
      return [{ serviceId: service.id, subserviceId: subservice?.id || null, key: key(ref), title: subservice?.title || service.shortLabel || service.title, businessUnitId: service.businessUnitId }];
    });
  }
  function campaignReady(campaign) {
    const text = value => typeof value === 'string' && value.trim().length > 0;
    const timestamp = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
    return campaign.active === true && text(campaign.name) && text(campaign.benefit) && text(campaign.approvalReference) &&
      window.CHANCAY_SOLUTIONS.some(solution => solution.enabled && solution.id === campaign.solutionId) &&
      Array.isArray(campaign.siteIds) && campaign.siteIds.length > 0 && campaign.siteIds.every(id => window.CHANCAY_SITES.some(site => site.id === id && ['preview', 'published'].includes(site.publication))) &&
      Array.isArray(campaign.conditions) && campaign.conditions.length > 0 && campaign.conditions.every(text) &&
      Array.isArray(campaign.restrictions) && campaign.restrictions.length > 0 && campaign.restrictions.every(text) &&
      timestamp(campaign.startsAt) && timestamp(campaign.endsAt) && Date.parse(campaign.startsAt) < Date.parse(campaign.endsAt);
  }
  const campaignActive = (campaign, now = Date.now()) => campaignReady(campaign) && Date.parse(campaign.startsAt) <= now && now < Date.parse(campaign.endsAt);
  window.ChancayCommercialCatalog = Object.freeze({ key, resolve, campaignReady, campaignActive });
})();
