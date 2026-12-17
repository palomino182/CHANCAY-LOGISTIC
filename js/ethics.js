/* Draft 01.5: renderizado de la página de Ética desde js/ethics-data.js. Funciones puras,
   compartidas por el navegador y tools/sync-config.cjs. Nada sin confirmar se publica. */
(function (root) {
  const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const text = value => typeof value === 'string' && value.trim().length > 0;
  const isoDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));
  const href = item => {
    if (text(item.url) && /^https:\/\/[^\s"<>]+$/.test(item.url)) return item.url;
    if (text(item.file) && /^assets\/documents\/[\w.-]+\.pdf$/.test(item.file)) return item.file;
    return null;
  };
  const typeLabels = { privacy: 'Política', 'ethics-code': 'Código', infosec: 'Política', policy: 'Política', other: 'Documento' };
  const dateFormat = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const formatDate = value => dateFormat.format(new Date(`${value}T00:00:00Z`));

  function create(data, icons, now = Date.now()) {
    const icon = (name, className = 'icon') => icons ? icons.markup(name, className) : '';
    const today = new Date(now).toISOString().slice(0, 10);
    const documents = data.documents.filter(item => item.confirmed === true && text(item.title) && href(item) && typeLabels[item.type]);
    const certifications = data.certifications.filter(item => item.confirmed === true && text(item.standard) && text(item.issuer) &&
      isoDate(item.validUntil) && item.validUntil >= today && (!item.validFrom || (isoDate(item.validFrom) && item.validFrom <= today)) && href(item));
    const channelData = data.ethicsChannel;
    const channelHref = channelData && channelData.confirmed === true && text(channelData.value) && ({
      email: /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(channelData.value) && `mailto:${channelData.value}`,
      phone: /^\+\d{7,15}$/.test(channelData.value) && `tel:${channelData.value}`,
      url: /^https:\/\/[^\s"<>]+$/.test(channelData.value) && channelData.value
    })[channelData.type];
    const channel = channelHref ? { ...channelData, href: channelHref } : null;
    const external = link => /^https:/.test(link);
    const linkAttributes = link => external(link) ? ' target="_blank" rel="noopener"' : '';
    const opensNote = link => external(link) ? ' (nueva pestaña)' : ' (PDF)';

    function pillarsHtml() {
      return data.pillars.map((pillar, index) => {
        const list = pillar.style === 'chips'
          ? `<ul class="value-chips">${pillar.points.map(point => `<li>${escape(point)}</li>`).join('')}</ul>`
          : `<ul class="pillar-points">${pillar.points.map(point => `<li>${escape(point)}</li>`).join('')}</ul>`;
        return `<article class="pillar-card" id="pilar-${escape(pillar.id)}" aria-labelledby="pilar-${escape(pillar.id)}-title"><div class="pillar-top"><span class="pillar-number" aria-hidden="true">0${index + 1}</span>${icon(pillar.icon, 'pillar-icon')}</div><h3 id="pilar-${escape(pillar.id)}-title">${escape(pillar.title)}</h3><p class="pillar-lead">${escape(pillar.lead)}</p>${list}<p class="pillar-source">Fuente: <a href="${escape(pillar.source.url)}" target="_blank" rel="noopener">${escape(pillar.source.label)}<span class="sr-only"> (nueva pestaña)</span></a></p></article>`;
      }).join('');
    }
    function documentsHtml() {
      return documents.map(item => {
        const link = href(item);
        const meta = [item.updatedAt && isoDate(item.updatedAt) ? `Última actualización: ${formatDate(item.updatedAt)}` : null, text(item.format) ? item.format : null].filter(Boolean).join(' · ');
        return `<li class="doc-row">${icon(item.type === 'privacy' ? 'shield-lock' : 'document', 'doc-icon')}<div class="doc-copy"><span class="doc-type">${escape(typeLabels[item.type])}</span><h3>${escape(item.title)}</h3>${text(item.summary) ? `<p>${escape(item.summary)}</p>` : ''}${meta ? `<p class="doc-meta">${escape(meta)}</p>` : ''}</div><a class="button ghost" data-document-id="${escape(item.id)}" href="${escape(link)}"${linkAttributes(link)} aria-label="Ver documento: ${escape(item.title)}${opensNote(link)}">Ver documento${external(link) ? icon('external', 'icon doc-external') : ''}</a></li>`;
      }).join('');
    }
    function certificationsHtml() {
      return certifications.map(item => {
        const link = href(item);
        const facts = [['Entidad', item.issuer], ['Alcance', item.scope], ['N.º', item.number], ['Vigencia', `${item.validFrom && isoDate(item.validFrom) ? formatDate(item.validFrom) + ' – ' : 'Hasta '}${formatDate(item.validUntil)}`]].filter(([, value]) => text(value));
        return `<li class="cert-card">${icon('award', 'cert-icon')}<h4>${escape(item.standard)}</h4><dl>${facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl><a class="text-link" data-certification-id="${escape(item.id)}" href="${escape(link)}"${linkAttributes(link)} aria-label="Ver certificado ${escape(item.standard)}${opensNote(link)}">Ver certificado</a></li>`;
      }).join('');
    }
    function channelHtml() {
      if (!channel) return '';
      const traits = [channel.confidential === true ? 'Confidencial' : null, channel.anonymous === true ? 'Admite consultas anónimas' : null].filter(Boolean);
      return `<div class="ethics-channel">${icon('message', 'channel-icon')}<div><h3>${escape(text(channel.title) ? channel.title : 'Canal de consultas éticas')}</h3>${text(channel.description) ? `<p>${escape(channel.description)}</p>` : ''}${traits.length ? `<ul class="value-chips">${traits.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}${text(channel.owner) ? `<p class="doc-meta">Responsable: ${escape(channel.owner)}</p>` : ''}</div><a class="button" data-ethics-channel="${escape(channel.type)}" href="${escape(channel.href)}"${linkAttributes(channel.href)}>Ir al canal</a></div>`;
    }
    const documentation = Boolean(documents.length || certifications.length || channel);
    function indexHtml() {
      const items = data.pillars.map((pillar, index) => `<li><a href="#pilar-${escape(pillar.id)}"><span aria-hidden="true">0${index + 1}</span>${escape(pillar.title)}</a></li>`);
      if (documentation) items.push(`<li><a href="#documentacion"><span aria-hidden="true">0${items.length + 1}</span>Documentación institucional</a></li>`);
      return items.join('');
    }
    const blocks = { 'ethics-index': indexHtml(), 'ethics-pillars': pillarsHtml(), 'ethics-documents': documentsHtml(), 'ethics-certifications': certificationsHtml(), 'ethics-channel': channelHtml() };
    /* Una sección o subsección sin contenido confirmado no se muestra. */
    const sections = {
      documentation,
      documents: Boolean(blocks['ethics-documents']), certifications: Boolean(blocks['ethics-certifications']), channel: Boolean(blocks['ethics-channel'])
    };
    return Object.freeze({ documents, certifications, channel, blocks, sections });
  }

  function apply(view) {
    for (const [name, html] of Object.entries(view.blocks)) root.document.querySelectorAll(`[data-ethics-block="${name}"]`).forEach(node => { node.innerHTML = html; });
    for (const [name, visible] of Object.entries(view.sections)) root.document.querySelectorAll(`[data-ethics-section="${name}"]`).forEach(node => { node.hidden = !visible; });
  }
  const api = Object.freeze({ create, escape });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root.CHANCAY_ETHICS) { root.ChancayEthics = api.create(root.CHANCAY_ETHICS, root.CHANCAY_ICONS); apply(root.ChancayEthics); }
})(typeof window === 'undefined' ? globalThis : window);
