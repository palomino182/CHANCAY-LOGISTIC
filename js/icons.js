/* Iconografía lineal compartida. Trazos 24×24, decorativos: siempre aria-hidden. */
(function (root) {
  const paths = {
    document: 'M7 3h8l4 4v14H5V3h2 M14 3v5h5 M8 12h8 M8 16h6',
    warehouse: 'M3 21V8l9-5 9 5v13 M7 21V11h10v10 M7 15h10 M7 18h10',
    truck: 'M2 5h12v12H2Z M14 10h4l4 4v3h-8 M5 17a2 2 0 1 0 4 0 M16 17a2 2 0 1 0 4 0',
    plane: 'm3 10 7 2 7-7c3-3 5-2 2 1l-6 8 1 7-3 1-3-6-5-3Z',
    shield: 'M12 3 3 6v6c0 5 9 9 9 9s9-4 9-9V6Z M8 12l3 3 5-6',
    container: 'M2 7h20v12H2Z M6 7v12 M10 7v12 M14 7v12 M18 7v12 M5 4h14',
    crane: 'M4 21V5h3v16 M2 21h8 M7 5h14 M7 5l3-3 M18 5v6 M16 11h4v3h-4Z M7 9l4-4',
    route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
    whatsapp: 'M4 20.5 5.4 16A8.5 8.5 0 1 1 8.3 19Z M9 8.3c0 3.7 3 6.7 6.7 6.7l1.1-1.7-2.2-1.1-1 1c-1.3-.6-2.3-1.6-2.9-2.9l1-1-1.1-2.2Z',
    phone: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z',
    mail: 'M3 5h18v14H3Z m0 0 9 8 9-8',
    play: 'M8 5v14l11-7Z',
    pillar: 'M12 3 4 7v2h16V7Z M6 10v7 M10 10v7 M14 10v7 M18 10v7 M4 20h16',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M12 12h.01',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    /* Ética y protección de la información. */
    scale: 'M12 3v18 M7 21h10 M4 7h16 M6 7l-3 7a3.5 3.5 0 0 0 6 0Z M18 7l-3 7a3.5 3.5 0 0 0 6 0Z M12 3l-2 2h4Z',
    'shield-lock': 'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6Z M9.5 11.5h5v4h-5Z M10.5 11.5V10a1.5 1.5 0 0 1 3 0v1.5',
    'doc-check': 'M7 3h8l4 4v14H5V3h2 M14 3v5h5 M9 14l2 2 4-4',
    award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z M8.5 13.9 7 21l5-3 5 3-1.5-7.1',
    message: 'M4 5h16v11H9l-5 4Z M8 9h8 M8 12h5',
    external: 'M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6',
    /* Redes sociales: glifos reconocibles de cada plataforma en el mismo trazo lineal (base Feather, MIT). */
    instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Z M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z M17.5 6.5h.01',
    linkedin: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z M2 9h4v12H2Z M4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z',
    facebook: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3Z',
    youtube: 'M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33Z M9.75 15.02l5.75-3.27-5.75-3.27Z',
    tiktok: 'M15 2v13.5a4.5 4.5 0 1 1-4.5-4.5 M15 2c.5 3 2.7 5.3 6 5.8'
  };
  const markup = (name, className = 'icon') => `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name] || paths.document}"/></svg>`;
  function element(name, className = 'icon') {
    const svg = root.document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', className);
    const path = root.document.createElementNS(svg.namespaceURI, 'path'); path.setAttribute('d', paths[name] || paths.document); svg.append(path);
    return svg;
  }
  const api = Object.freeze({ paths: Object.freeze(paths), markup, element });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CHANCAY_ICONS = api;
})(typeof window === 'undefined' ? globalThis : window);
