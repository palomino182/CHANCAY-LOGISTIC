/* Leaflet se carga solo a petición. La ubicación personal se usa únicamente
   en el callback de geolocalización y nunca se persiste, registra o transmite.
   Panel visual por sede (fotografía de portada y video institucional bajo
   demanda, sin reproducción automática ni precarga) y lista compacta tipo acordeón.
   Varios locales verificados por sede (`locations`); los que están a menos de
   80 m comparten un marcador para no superponerse. */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const settings = window.CHANCAY_CONFIG.map;
  const sites = window.CHANCAY_SITES.filter(site => ['preview', 'published'].includes(site.publication));
  const validPoint = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const validated = site => site.validation.coordinates === true && Boolean(site.validation.coordinateSource) && Boolean(site.validation.validatedAt);
  /* Puntos verificados de una sede: sus locales o, en el formato anterior, un único punto. */
  function pointsOf(site) {
    if (!validated(site)) return [];
    if (Array.isArray(site.locations)) return site.locations.filter(item => item && item.verified === true && validPoint(item.latitude, item.longitude))
      .map(item => ({ id: item.id, name: item.name || null, address: item.address || null, latitude: item.latitude, longitude: item.longitude }));
    return validPoint(site.latitude, site.longitude) ? [{ id: site.id, name: null, address: site.validation.address ? site.address : null, latitude: site.latitude, longitude: site.longitude }] : [];
  }
  const isLocated = site => pointsOf(site).length > 0;
  const located = sites.filter(isLocated);
  const allPoints = () => located.flatMap(site => pointsOf(site).map(point => ({ site, point })));
  /* Locales a menos de 80 m comparten marcador (por ejemplo, dos lotes contiguos). */
  function groupsOf(site) {
    const groups = [];
    for (const point of pointsOf(site)) {
      const group = groups.find(items => distanceKm(items[0].latitude, items[0].longitude, point.latitude, point.longitude) < 0.08);
      if (group) group.push(point); else groups.push([point]);
    }
    return groups;
  }
  const list = $('#site-list');
  const mapElement = $('#sites-map');
  let selectedId = sites[0]?.id || null;
  let map = null, layer = null, libraryPromise = null, initialization = null, tileTimer = null;
  let libraryReady = false;
  let nearestId = null;
  const markers = new Map();
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const status = (message) => { $('#map-status').textContent = message; };
  const events = window.ChancayCommercialEvents;
  /* Solo archivos alojados en el sitio. Si el video no es válido, se muestra únicamente la fotografía. */
  const localVideo = /^assets\/video\/[\w.-]+$/;
  const hasVideo = site => Boolean(site.video && typeof site.video.title === 'string' && site.video.title.trim() && Array.isArray(site.video.sources) && site.video.sources.length &&
    site.video.sources.every(source => typeof source.src === 'string' && localVideo.test(source.src) && ['video/mp4', 'video/webm'].includes(source.type)) &&
    (!site.video.poster || localVideo.test(site.video.poster) || /^assets\/images\/[\w.-]+$/.test(site.video.poster)));
  function durationText(iso) {
    const match = /^PT(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || ''); if (!match || (!match[1] && !match[2])) return '';
    return [match[1] && `${Number(match[1])} min`, match[2] && `${Number(match[2])} s`].filter(Boolean).join(' ');
  }
  function el(tag, className, text) {
    const node = document.createElement(tag); if (className) node.className = className;
    if (text !== undefined) node.textContent = text; return node;
  }
  function directionUrl(point) {
    const params = new URLSearchParams({ api: '1', destination: `${point.latitude},${point.longitude}` });
    return `https://www.google.com/maps/dir/?${params}`;
  }
  /* Un enlace por local verificado; sin ubicación, un enlace deshabilitado que explica el pendiente. */
  function makeDirections(site, points = pointsOf(site), className = 'site-action') {
    if (!points.length) {
      const link = el('a', className, 'Cómo llegar');
      link.setAttribute('aria-disabled', 'true'); link.setAttribute('role', 'link'); link.setAttribute('aria-describedby', `pending-${site.id}`);
      return [link];
    }
    const named = pointsOf(site).length > 1;
    return points.map(point => {
      const link = el('a', className, named && point.name ? `Cómo llegar a ${point.name}` : 'Cómo llegar');
      link.href = directionUrl(point); link.target = '_blank'; link.rel = 'noopener'; link.dataset.locationId = point.id;
      link.setAttribute('aria-label', named && point.name ? `Cómo llegar a ${point.name} (${site.name}) en Google Maps (nueva pestaña)` : `Cómo llegar a ${site.name} en Google Maps (nueva pestaña)`);
      return link;
    });
  }
  function addressNodes(site, points = pointsOf(site)) {
    if (!points.length || !points.some(point => point.address)) return [el('p', 'location-address', 'Dirección exacta pendiente de validación.')];
    return points.map(point => {
      const p = el('p', 'location-address');
      if (point.name && pointsOf(site).length > 1) p.append(el('strong', '', point.name), document.createTextNode(' · '));
      p.append(document.createTextNode(point.address || 'Dirección pendiente de validación.')); return p;
    });
  }
  function consultLink(site) {
    const link = el('a', 'text-link light-link', 'Consultar por esta sede');
    link.href = '#contacto'; link.dataset.siteInquiry = site.id;
    link.setAttribute('aria-label', `Consultar comercialmente por ${site.name}`); return link;
  }
  function buildList() {
    const fragment = document.createDocumentFragment();
    for (const site of sites) {
      const card = el('article', 'location-card'); card.dataset.siteCard = site.id;
      const heading = el('h3'); const select = el('button', 'location-select');
      select.type = 'button'; select.dataset.site = site.id; select.setAttribute('aria-controls', 'site-context');
      select.append(el('span', 'location-name', site.name), el('span', 'location-zone', site.zone)); heading.append(select); card.append(heading);
      const content = el('div', 'location-content');
      content.append(...addressNodes(site));
      const pending = el('p', 'location-validation', isLocated(site) ? 'Ubicación verificada' : 'Ubicación pendiente de validación'); pending.id = `pending-${site.id}`; content.append(pending);
      const actions = el('div', 'location-actions'); const view = el('button', 'site-action', 'Ver en el mapa');
      view.type = 'button'; view.dataset.viewSite = site.id; view.disabled = !isLocated(site); view.setAttribute('aria-describedby', pending.id);
      actions.append(view, ...makeDirections(site)); content.append(actions, consultLink(site)); card.append(content); fragment.append(card);
    }
    list.replaceChildren(fragment);
  }
  function playVideo(site, figure) {
    const video = el('video', 'site-video'); video.controls = true; video.preload = 'none'; video.playsInline = true;
    video.poster = site.video.poster || site.photos[0]?.src || ''; video.setAttribute('aria-label', site.video.title);
    for (const item of site.video.sources) { const source = el('source'); source.src = item.src; source.type = item.type; video.append(source); }
    const captions = site.video.captions;
    if (captions?.src && localVideo.test(captions.src)) { const track = el('track'); track.kind = 'captions'; track.src = captions.src; track.srclang = captions.srclang || 'es'; track.label = captions.label || 'Español'; track.default = true; video.append(track); }
    video.addEventListener('play', () => events.emit('site_video_played', { siteId: site.id, placement: 'sedes' }));
    video.addEventListener('ended', () => events.emit('site_video_completed', { siteId: site.id, placement: 'sedes' }));
    figure.replaceChildren(video); figure.classList.add('is-playing');
    video.focus(); video.play().catch(() => {});
  }
  function siteMedia(site) {
    const photo = site.photos[0]; const video = hasVideo(site);
    const cover = video && site.video.poster ? site.video.poster : photo?.src;
    if (!cover) return null;
    const figure = el('figure', 'site-media');
    const img = el('img'); img.src = cover; img.alt = photo?.alt || ''; img.width = 1254; img.height = 940; img.loading = 'lazy'; img.decoding = 'async';
    figure.append(img);
    if (video) {
      const duration = durationText(site.video.duration);
      const play = el('button', 'site-play'); play.type = 'button';
      play.setAttribute('aria-label', `Reproducir video: ${site.video.title}${duration ? `, ${duration}` : ''}`);
      play.append(window.CHANCAY_ICONS.element('play', 'site-play-icon'), el('span', '', duration ? `Ver video · ${duration}` : 'Ver video'));
      play.addEventListener('click', () => playVideo(site, figure)); figure.append(play);
    }
    return figure;
  }
  function renderContext() {
    const site = sites.find(item => item.id === selectedId);
    const context = $('#site-context'); context.replaceChildren();
    if (!site) {
      const copy = el('div', 'location-context-copy'); copy.append(el('p', 'eyebrow light', 'Presencia estratégica'), el('h3', '', 'Todas las sedes'), el('p', '', `${sites.length} sedes en el alcance inicial. ${located.length} con ubicación verificada para el mapa.`)); context.append(copy); return;
    }
    const figure = siteMedia(site); if (figure) context.append(figure);
    const copy = el('div', 'location-context-copy');
    copy.append(el('p', 'eyebrow light', site.zone), el('h3', '', site.name));
    copy.append(el('p', '', site.validation.services && site.services.length ? `Servicios confirmados: ${site.services.join(' · ')}` : 'Consulta al equipo comercial los servicios y la disponibilidad para tu operación.'));
    if (site.validation.capacities && site.capacities.length) copy.append(el('p', '', `Capacidades confirmadas: ${site.capacities.join(' · ')}`));
    for (const advantage of site.advantages.filter(item => item.verified && item.source)) copy.append(el('p', '', advantage.text));
    const contact = window.ChancayContact;
    if (contact.whatsapp) {
      const whatsapp = el('a', 'text-link light-link wa-link'); whatsapp.append(window.CHANCAY_ICONS.element('whatsapp', 'wa-link-icon'), document.createTextNode('Consultar por WhatsApp'));
      whatsapp.href = contact.whatsappUrl(contact.message('site', { site: site.name })); whatsapp.target = '_blank'; whatsapp.rel = 'noopener';
      whatsapp.dataset.companyLink = 'whatsapp'; whatsapp.dataset.waContext = 'site'; whatsapp.dataset.siteId = site.id;
      whatsapp.setAttribute('aria-label', `Consultar por WhatsApp sobre ${site.name} (nueva pestaña)`); copy.append(whatsapp);
    }
    copy.append(el('small', '', hasVideo(site) ? 'Video y fotografía institucionales.' : 'Fotografía referencial.')); context.append(copy);
  }
  function updateSelection() {
    list.classList.toggle('is-all', !selectedId);
    for (const card of list.querySelectorAll('[data-site-card]')) {
      const active = card.dataset.siteCard === selectedId;
      card.classList.toggle('is-selected', active); card.classList.toggle('is-nearest', card.dataset.siteCard === nearestId);
      card.querySelector('[data-site]').setAttribute('aria-pressed', String(active));
    }
    for (const [id, group] of markers) for (const marker of group) {
      const icon = marker.getElement(); if (!icon) continue;
      icon.classList.toggle('is-selected', id === selectedId); icon.setAttribute('aria-pressed', String(id === selectedId)); marker.setZIndexOffset(id === selectedId ? 1000 : 0);
    }
    renderContext();
  }
  function fitAll() {
    if (!map) return;
    if (located.length) map.fitBounds(allPoints().map(({ point }) => [point.latitude, point.longitude]), { padding: [45, 45], maxZoom: settings.siteZoom, animate: false });
    else map.setView(settings.overviewCenter, settings.overviewZoom, { animate: false });
  }
  /* Selección desde la lista: el mapa encuadra la sede y resalta sus marcadores, sin ventana
     (dirección y rutas ya están en la tarjeta). Al pulsar un marcador se abre su ventana, igual
     en todas las sedes, sin reencuadrar (reencuadrar cerraba la ventana en sedes con varios marcadores). */
  function focusSelected(marker) {
    if (!map) return;
    const site = sites.find(item => item.id === selectedId);
    if (marker) marker.openPopup();
    else if (site && isLocated(site)) {
      const group = markers.get(site.id) || [];
      map.closePopup();
      if (group.length > 1) map.fitBounds(pointsOf(site).map(point => [point.latitude, point.longitude]), { padding: [60, 60], maxZoom: settings.siteZoom, animate: !reducedMotion() });
      else { const point = pointsOf(site)[0]; map.setView([point.latitude, point.longitude], settings.siteZoom, { animate: !reducedMotion() }); }
    }
    else { map.closePopup(); fitAll(); }
    updateSelection();
  }
  function selectSite(id, marker) {
    selectedId = id; updateSelection(); focusSelected(marker);
    const site = sites.find(item => item.id === id);
    $('#selection-status').textContent = site ? `${site.name} seleccionada. ${isLocated(site) ? 'Ubicación verificada.' : 'Sin marcador ni indicaciones hasta validar sus coordenadas.'}` : 'Vista de todas las sedes.';
  }
  function loadLibrary() {
    if (libraryReady) return Promise.resolve();
    if (libraryPromise) return libraryPromise;
    libraryPromise = Promise.all([
      new Promise((resolve, reject) => {
        if (document.querySelector('link[data-leaflet-ready]')) { resolve(); return; }
        const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = settings.stylesheetPath;
        const timeout = setTimeout(() => { css.remove(); reject(new Error('Stylesheet timeout')); }, 10000);
        css.onload = () => { clearTimeout(timeout); css.dataset.leafletReady = 'true'; resolve(); }; css.onerror = () => { clearTimeout(timeout); css.remove(); reject(new Error('Stylesheet unavailable')); };
        document.head.insertBefore(css, document.querySelector('link[href="css/sites-map.css"]'));
      }),
      new Promise((resolve, reject) => {
        if (window.L) { resolve(); return; }
        const script = document.createElement('script'); script.src = settings.libraryPath;
        const timeout = setTimeout(() => { script.remove(); reject(new Error('Library timeout')); }, 10000);
        script.onload = () => { clearTimeout(timeout); window.L ? resolve() : reject(new Error('Leaflet unavailable')); }; script.onerror = () => { clearTimeout(timeout); script.remove(); reject(new Error('Library unavailable')); }; document.head.append(script);
      })
    ]).then(() => { libraryReady = true; }).catch(error => { libraryPromise = null; throw error; });
    return libraryPromise;
  }
  function tileFailure() {
    clearTimeout(tileTimer); $('#map-retry').hidden = false;
    status('El fondo cartográfico no está disponible. Puedes seleccionar sedes y consultar al equipo comercial. Las rutas verificadas siguen disponibles.');
    mapElement.classList.add('map-unavailable');
  }
  function connectTiles() {
    if (layer) map.removeLayer(layer);
    clearTimeout(tileTimer); $('#map-retry').hidden = true; mapElement.classList.remove('map-unavailable');
    let loaded = 0, failed = 0;
    status('Cargando cartografía de OpenStreetMap…');
    layer = window.L.tileLayer(settings.tileUrl, { attribution: settings.attribution, maxZoom: settings.maxZoom, minZoom: settings.minZoom, keepBuffer: 1, updateWhenIdle: true });
    layer.on('loading', () => { clearTimeout(tileTimer); tileTimer = setTimeout(tileFailure, 12000); });
    layer.on('tileload', () => { loaded++; });
    layer.on('tileerror', () => { failed++; });
    layer.on('load', () => {
      clearTimeout(tileTimer);
      if (!loaded) { tileFailure(); return; }
      if (failed) { $('#map-retry').hidden = false; status('Parte de la cartografía no está disponible. La selección de sedes sigue funcionando.'); }
      else { status(located.length ? 'Mapa disponible. Selecciona una sede o un marcador.' : 'Vista regional de Lima y Callao. No se muestran marcadores: las coordenadas de las sedes están pendientes.'); }
    });
    layer.addTo(map);
  }
  async function ensureMap() {
    if (map) return true;
    if (initialization) return initialization;
    initialization = (async () => {
      if (!['http:', 'https:'].includes(location.protocol)) { status('Para abrir el mapa, inicia el servidor local indicado en README y accede mediante localhost. La selección manual de sedes sigue disponible.'); return false; }
      $('#load-map').disabled = true; $('#load-map').textContent = 'Cargando mapa…';
      try {
        await loadLibrary();
        $('#map-placeholder').hidden = true; mapElement.hidden = false; mapElement.parentElement.classList.add('is-loaded');
        map = window.L.map(mapElement, { scrollWheelZoom: false, zoomControl: false, minZoom: settings.minZoom, maxZoom: settings.maxZoom, zoomAnimation: !reducedMotion(), fadeAnimation: !reducedMotion(), markerZoomAnimation: !reducedMotion() });
        map.setView(settings.overviewCenter, settings.overviewZoom, { animate: false });
        window.L.control.zoom({ position: 'topright', zoomInTitle: 'Acercar mapa', zoomOutTitle: 'Alejar mapa' }).addTo(map);
        map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
        for (const site of located) for (const group of groupsOf(site)) {
          const names = group.map(point => point.name).filter(Boolean);
          const label = names.length ? `${site.name} · ${names.join(' y ')}` : site.name;
          const lat = group.reduce((sum, point) => sum + point.latitude, 0) / group.length;
          const lng = group.reduce((sum, point) => sum + point.longitude, 0) / group.length;
          const icon = window.L.divIcon({ className: 'site-marker', html: '<span aria-hidden="true"></span>', iconSize: [36, 44], iconAnchor: [18, 42], popupAnchor: [0, -40] });
          const marker = window.L.marker([lat, lng], { icon, title: label, alt: label, keyboard: true });
          const popup = el('div', 'site-popup'); popup.append(el('strong', '', site.name));
          popup.append(...(group.some(point => point.address) ? addressNodes(site, group) : [el('p', '', site.zone)]), ...makeDirections(site, group), consultLink(site));
          marker.bindPopup(popup, { autoPan: true, autoPanPadding: [24, 24], closeButton: true, maxWidth: 260 }); /* la ventana completa queda dentro del mapa */
          marker.on('click', () => selectSite(site.id, marker)); marker.addTo(map);
          markers.set(site.id, [...(markers.get(site.id) || []), marker]);
          const markerElement = marker.getElement();
          markerElement?.setAttribute('role', 'button');
          markerElement?.setAttribute('aria-label', `Seleccionar ${label}`);
          markerElement?.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); selectSite(site.id, marker); }
          });
          marker.on('popupopen', () => marker.getPopup().getElement()?.querySelector('.leaflet-popup-close-button')?.setAttribute('aria-label', 'Cerrar información de la sede'));
        }
        fitAll(); focusSelected(); connectTiles();
        new ResizeObserver(() => map?.invalidateSize({ pan: false })).observe(mapElement);
        return true;
      } catch (_) {
        map?.remove(); map = null; markers.clear(); mapElement.hidden = true; mapElement.parentElement.classList.remove('is-loaded'); $('#map-placeholder').hidden = false;
        status('No se pudo cargar el mapa. Puedes reintentarlo o continuar con la lista de sedes y la consulta comercial.'); return false;
      } finally { $('#load-map').disabled = false; $('#load-map').textContent = 'Cargar mapa'; }
    })();
    const result = await initialization; initialization = null; return result;
  }
  function distanceKm(lat1, lon1, lat2, lon2) {
    const rad = value => value * Math.PI / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
    return 6371.0088 * 2 * Math.atan2(Math.sqrt(Math.min(1, a)), Math.sqrt(Math.max(0, 1 - a)));
  }
  function findNearest() {
    const geoStatus = $('#geo-status'); const button = $('#find-nearest');
    if (!located.length) { geoStatus.textContent = 'Aún no hay coordenadas verificadas para calcular la sede más cercana. No solicitaremos tu ubicación. Puedes elegir una sede y consultar al equipo comercial.'; return; }
    if (!window.isSecureContext || !['https:', 'http:'].includes(location.protocol)) { geoStatus.textContent = 'La ubicación requiere HTTPS o localhost. Puedes seguir seleccionando sedes manualmente.'; return; }
    if (!navigator.geolocation) { geoStatus.textContent = 'Tu navegador no ofrece geolocalización. Selecciona una sede manualmente.'; return; }
    button.disabled = true; geoStatus.textContent = 'Esperando tu permiso para consultar la ubicación…';
    navigator.geolocation.getCurrentPosition(position => {
      button.disabled = false;
      const { latitude, longitude, accuracy } = position.coords;
      if (!validPoint(latitude, longitude)) { geoStatus.textContent = 'No pudimos obtener una ubicación válida. Selecciona una sede manualmente.'; return; }
      const nearest = allPoints().map(({ site, point }) => ({ site, point, km: distanceKm(latitude, longitude, point.latitude, point.longitude) })).sort((a, b) => a.km - b.km)[0];
      nearestId = nearest.site.id; selectSite(nearest.site.id);
      const formatted = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 }).format(nearest.km);
      const place = nearest.point.name && pointsOf(nearest.site).length > 1 ? `${nearest.site.name} (${nearest.point.name})` : nearest.site.name;
      geoStatus.textContent = `${place}: aproximadamente ${formatted} km en línea recta. Es la más cercana entre las sedes con coordenadas verificadas; no es distancia por carretera ni tiempo de viaje.${accuracy > 1000 ? ' La ubicación del dispositivo tiene baja precisión.' : ''}`;
      // No se centra el mapa en el visitante ni se envía su posición al proveedor.
      ensureMap();
    }, error => {
      button.disabled = false;
      geoStatus.textContent = ({ 1: 'No autorizaste el acceso a tu ubicación.', 2: 'No pudimos obtener tu ubicación.', 3: 'Se agotó el tiempo para obtener tu ubicación.' }[error.code] || 'La geolocalización no está disponible.') + ' Puedes seleccionar una sede manualmente.';
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }
  list.addEventListener('click', async event => {
    const selection = event.target.closest('[data-site]'); if (selection) selectSite(selection.dataset.site);
    const view = event.target.closest('[data-view-site]');
    if (view && !view.disabled) { selectSite(view.dataset.viewSite); if (await ensureMap()) { focusSelected(); mapElement.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); mapElement.focus({ preventScroll: true }); } }
  });
  $('#load-map').addEventListener('click', ensureMap);
  $('#all-sites').addEventListener('click', async () => { nearestId = null; selectSite(null); if (await ensureMap()) { map.closePopup(); fitAll(); } });
  $('#map-retry').addEventListener('click', () => map ? connectTiles() : ensureMap());
  $('#find-nearest').addEventListener('click', findNearest);
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-site-inquiry]'); if (!link) return;
    const site = sites.find(item => item.id === link.dataset.siteInquiry); if (!site) return;
    $('#inquiry-site').value = site.id; $('#site-inquiry-label').textContent = site.name; $('#site-inquiry').hidden = false;
    $('#form-status').hidden = true;
  });
  /* Llegada desde un recorrido virtual (p. ej. chorrillos-3.html): precarga la sede y un motivo de una
     lista cerrada. Nunca copia texto de la URL al formulario. */
  (() => {
    const params = new URLSearchParams(location.search);
    const site = sites.find(item => item.id === params.get('sede')); if (!site) return;
    $('#inquiry-site').value = site.id; $('#site-inquiry-label').textContent = site.name; $('#site-inquiry').hidden = false;
    const point = pointsOf(site).find(item => item.id === params.get('ubicacion'));
    const place = point?.name || site.name;
    const reasons = { recorrido: `Realicé el recorrido virtual de ${place} y me gustaría recibir información y una cotización de almacenamiento.`, visita: `Me gustaría coordinar una visita a las instalaciones de ${place}.`, intemperie: `Realicé el recorrido virtual de ${place} y me gustaría recibir información sobre almacenamiento a la intemperie.` };
    const reason = reasons[params.get('consulta')];
    if (reason && !$('#message').value) $('#message').value = reason;
    const service = $('#service'); if (reason && !service.value && [...service.options].some(o => o.value === 'Almacenes')) service.value = 'Almacenes';
  })();
  $('#clear-site-inquiry').addEventListener('click', () => { $('#inquiry-site').value = ''; $('#site-inquiry').hidden = true; $('#service').focus(); });
  $('#quote-form').addEventListener('reset', () => { $('#site-inquiry').hidden = true; });
  buildList(); updateSelection();
})();
