/* Canales oficiales derivados de js/config.js. Funciones puras, compartidas
   por el navegador y por tools/sync-config.cjs. Ningún canal sin confirmar se publica. */
(function (root) {
  const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const published = item => Boolean(item && item.confirmed === true);
  function create(config, icons) {
    const contact = config.contact;
    const phones = contact.phones.filter(item => published(item) && item.e164 && item.display);
    const emails = contact.emails.filter(item => published(item) && item.address);
    const social = contact.social.filter(item => published(item) && item.enabled !== false && typeof item.url === 'string' && /^https:\/\//.test(item.url));
    const whatsapp = published(contact.whatsapp) && contact.whatsapp.e164 ? contact.whatsapp : null;
    const phone = phones.find(item => item.primary) || phones[0] || null;
    const email = emails.find(item => item.primary) || emails[0] || null;
    const units = Object.keys(config.whatsappMessages.units);

    /* context: general | sedes | site | units.<id>. Sin servicio claro → mensaje general. */
    function message(context, vars = {}) {
      const messages = config.whatsappMessages;
      let text = typeof context === 'string' && context.startsWith('units.') ? messages.units[context.slice(6)] : messages[context];
      if (context === 'site' && !vars.site) text = messages.sedes;
      if (['tour', 'tourArea', 'tourYard'].includes(context) && !vars.site) text = messages.general;
      if (context === 'tourArea' && !vars.area) text = messages.tour;
      if (typeof text !== 'string' || !text.trim()) text = messages.general;
      return text.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
    }
    function whatsappUrl(text) {
      if (!whatsapp) return null;
      const base = 'https://wa.me/' + whatsapp.e164.replace(/\D/g, '');
      return text ? `${base}?text=${encodeURIComponent(text)}` : base;
    }
    const links = {
      phone: phone && 'tel:' + phone.e164,
      email: email && 'mailto:' + email.address,
      website: config.company.website,
      whatsapp: whatsappUrl()
    };
    const texts = { name: config.company.name, ruc: config.company.ruc, phone: phone?.display || '', email: email?.address || '', whatsapp: whatsapp?.display || '' };
    const icon = name => icons ? icons.markup(name, 'channel-icon') : '';

    /* Tarjetas de canales de la sección Contacto. */
    function channelsHtml() {
      const items = [];
      if (whatsapp) items.push(`<a class="channel-card channel-whatsapp" data-company-link="whatsapp" data-wa-context="general" target="_blank" rel="noopener" href="${escape(whatsappUrl(message('general')))}" aria-label="WhatsApp comercial ${escape(whatsapp.display)} (abre WhatsApp en una nueva pestaña)">${icon('whatsapp')}<span><small>WhatsApp comercial</small><strong>${escape(whatsapp.display)}</strong></span></a>`);
      for (const item of phones) items.push(`<a class="channel-card" data-company-link="phone" data-channel-id="${escape(item.id)}" href="tel:${escape(item.e164)}">${icon('phone')}<span><small>${escape(item.label)}</small><strong>${escape(item.display)}</strong></span></a>`);
      for (const item of emails) items.push(`<a class="channel-card" data-company-link="email" data-channel-id="${escape(item.id)}" href="mailto:${escape(item.address)}">${icon('mail')}<span><small>${escape(item.label)}</small><strong>${escape(item.address)}</strong></span></a>`);
      return items.join('');
    }
    /* Redes sociales (solo las publicadas). 'icons': fila de iconos de la cabecera y del menú móvil
       (las de header: false se ocultan en escritorio por CSS); 'footer': sección «Síguenos».
       Vacío si no hay ninguna: los contenedores se ocultan con :empty. */
    function socialHtml(variant = 'footer') {
      if (!social.length) return '';
      const link = (item, className, content) => `<a class="${className}" data-company-social="${escape(item.id)}" href="${escape(item.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escape(item.label)} de Chancay Logistic (nueva pestaña)">${content}</a>`;
      const svg = item => icons ? icons.markup(item.icon || item.id, 'icon social-svg') : '';
      if (variant === 'icons') return social.map(item => link(item, 'social-icon' + (item.header ? '' : ' social-secondary'), svg(item))).join('');
      return `<h2>Síguenos</h2><div class="social-links">${social.map(item => link(item, 'social-link', `${svg(item)}<span>${escape(item.label)}</span>`)).join('')}</div>`;
    }
    return Object.freeze({ phone, email, whatsapp, phones, emails, social, units, links, texts, message, whatsappUrl, channelsHtml, socialHtml });
  }
  const api = Object.freeze({ create, escape });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ChancayContact = api.create(root.CHANCAY_CONFIG, root.CHANCAY_ICONS);
})(typeof window === 'undefined' ? globalThis : window);
