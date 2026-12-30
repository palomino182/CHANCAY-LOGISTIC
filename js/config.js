/* Fuente única corporativa y de canales. Ejecutar `npm run sync` al editarla.
   Regla: un canal solo se publica si `confirmed: true` y tiene valor.
   Los elementos en null quedan como pendientes de Marketing y NO se muestran.
   Las direcciones, fotos y videos de cada sede viven en js/sites-data.js. */
(function (root) {
  const config = {
    version: '1.2',
    company: {
      name: 'CHANCAY LOGISTIC',
      ruc: '20613814702',
      website: 'https://www.chancaylogistic.com.pe/'
    },
    contact: {
      phones: [
        { id: 'commercial', label: 'Teléfono comercial', display: '+51 981 317 823', e164: '+51981317823', primary: true, confirmed: true, source: 'Marketing · Draft 01.1' }
      ],
      whatsapp: {
        // Mismo número del teléfono comercial, habilitado por confirmación expresa del usuario.
        // Si Marketing indica un número distinto para WhatsApp, reemplazar solo este bloque.
        e164: '+51981317823', display: '+51 981 317 823', confirmed: true,
        source: 'Confirmación del usuario: «si habilitado», Draft 01.1'
      },
      emails: [
        { id: 'commercial', label: 'Correo comercial', address: 'jefecomercial@chancaylogistic.com.pe', primary: true, confirmed: true, source: 'Marketing · Draft 01.1' }
      ],
      /* Redes y canales oficiales. Se publica solo lo que tiene url https, confirmed: true y
         enabled: true. Cabecera de escritorio: desde 1440 px todas; entre 1280 y 1439 px solo las de
         `header: true`. El menú móvil y el pie muestran todas. El orden aquí es el orden en la web. */
      social: [
        { id: 'instagram', label: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/chancaylogistic/', enabled: true, header: true, confirmed: true, source: 'Linktree oficial (linktr.ee/chancayloogistic), entregado por el usuario el 28/12/2026' },
        { id: 'linkedin', label: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/company/chancay-logistic-sac/', enabled: true, header: true, confirmed: true, source: 'Linktree oficial, 28/12/2026' },
        { id: 'facebook', label: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/profile.php?id=61588915862543', enabled: true, header: true, confirmed: true, source: 'Linktree oficial, 28/12/2026 (destino permanente del enlace de compartir facebook.com/share/1JqNZ1Kfok)' },
        { id: 'youtube', label: 'YouTube', icon: 'youtube', url: 'https://www.youtube.com/@ChancayLogistic', enabled: true, header: false, confirmed: true, source: 'Linktree oficial, 28/12/2026' },
        { id: 'tiktok', label: 'TikTok', icon: 'tiktok', url: 'https://www.tiktok.com/@chancaylogistic', enabled: true, header: false, confirmed: true, source: 'Linktree oficial, 28/12/2026' },
        { id: 'whatsapp-channel', label: 'Canal de WhatsApp', icon: 'whatsapp', url: 'https://www.whatsapp.com/channel/0029Vb9W0C3FnSz1obS5PD0q', enabled: true, header: false, confirmed: true, source: 'Linktree oficial («Canal de difusión»), 28/12/2026' }
      ]
    },
    /* Mensajes predefinidos de WhatsApp. Siempre los envía el visitante, tras revisarlos.
       `general` se usa cuando no hay un servicio claramente identificado. */
    whatsappMessages: {
      general: 'Hola, me comunico desde la web de Chancay Logistic. Me gustaría recibir información sobre sus soluciones logísticas y solicitar una cotización.',
      sedes: 'Hola, me gustaría conocer la infraestructura y las sedes de Chancay Logistic. Me gustaría solicitar información para mi operación.',
      site: 'Hola, me gustaría recibir información sobre la {site} de Chancay Logistic y su disponibilidad para mi operación. Me gustaría solicitar una cotización.',
      /* Recorrido virtual 3D (Drafts 01.8 y 01.8.1). {site} = instalación; {area} = nave elegida; tourYard = área a la intemperie. Sin referencias a disponibilidad. */
      tour: 'Hola, he realizado el recorrido virtual de las instalaciones de {site} y me gustaría recibir información sobre sus servicios de almacenamiento y soluciones logísticas.',
      tourArea: 'Hola, he realizado el recorrido virtual de las instalaciones de {site}, donde revisé la {area}, y me gustaría recibir información sobre sus servicios de almacenamiento y soluciones logísticas.',
      tourYard: 'Hola, he explorado las instalaciones de {site} mediante el recorrido virtual y me gustaría recibir información sobre sus soluciones de almacenamiento a la intemperie.',
      units: {
        almacenes: 'Hola, estoy interesado en el servicio de almacenamiento de Chancay Logistic. Me gustaría solicitar información y una cotización.',
        transporte: 'Hola, estoy interesado en el servicio de transporte de carga de Chancay Logistic. Me gustaría solicitar información y una cotización.',
        aduanas: 'Hola, estoy interesado en el servicio de agencia de aduanas y comercio exterior de Chancay Logistic. Me gustaría solicitar información y una cotización.'
      }
    },
    analytics: {
      // Los eventos se emiten solo como CustomEvent local `chancay:commercial`.
      // Reenviar a window.dataLayer requiere autorización expresa; no carga ningún script externo.
      forwardToDataLayer: false
    },
    map: {
      // Encuadre regional de Lima–Callao. NO es la ubicación de una sede.
      overviewCenter: [-12.05, -77.04], overviewZoom: 10,
      minZoom: 4, maxZoom: 18, siteZoom: 15,
      tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
      libraryPath: 'assets/vendor/leaflet/leaflet.js',
      stylesheetPath: 'assets/vendor/leaflet/leaflet.css'
    }
  };
  if (typeof module === 'object' && module.exports) module.exports = config;
  else root.CHANCAY_CONFIG = config;
})(typeof window === 'undefined' ? globalThis : window);
