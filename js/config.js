/* Fuente única corporativa y de canales. Ejecutar `npm run sync` al editarla.
   Regla Draft 01.4: un canal solo se publica si `confirmed: true` y tiene valor.
   Los elementos en null quedan como pendientes de Marketing y NO se muestran.
   Las direcciones, fotos y videos de cada sede viven en js/sites-data.js. */
(function (root) {
  const config = {
    version: '01.6',
    versionLabel: 'Activación comercial permanente',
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
        // Mismo número del teléfono comercial, habilitado por confirmación expresa del usuario (Draft 01.1).
        // Si Marketing indica un número distinto para WhatsApp, reemplazar solo este bloque.
        e164: '+51981317823', display: '+51 981 317 823', confirmed: true,
        source: 'Confirmación del usuario: «si habilitado», Draft 01.1'
      },
      emails: [
        { id: 'commercial', label: 'Correo comercial', address: 'jefecomercial@chancaylogistic.com.pe', primary: true, confirmed: true, source: 'Marketing · Draft 01.1' }
      ],
      // Pendientes de Marketing: completar url y cambiar confirmed a true para publicarlas.
      social: [
        { id: 'linkedin', label: 'LinkedIn', url: null, confirmed: false },
        { id: 'facebook', label: 'Facebook', url: null, confirmed: false },
        { id: 'instagram', label: 'Instagram', url: null, confirmed: false },
        { id: 'youtube', label: 'YouTube', url: null, confirmed: false },
        { id: 'tiktok', label: 'TikTok', url: null, confirmed: false }
      ]
    },
    /* Mensajes predefinidos de WhatsApp. Siempre los envía el visitante, tras revisarlos.
       `general` se usa cuando no hay un servicio claramente identificado. */
    whatsappMessages: {
      general: 'Hola, me comunico desde la web de Chancay Logistic. Me gustaría recibir información sobre sus soluciones logísticas y solicitar una cotización.',
      sedes: 'Hola, me gustaría conocer la infraestructura y las sedes de Chancay Logistic. Me gustaría solicitar información para mi operación.',
      site: 'Hola, me gustaría recibir información sobre la {site} de Chancay Logistic y su disponibilidad para mi operación. Me gustaría solicitar una cotización.',
      units: {
        almacenes: 'Hola, estoy interesado en el servicio de almacenamiento de Chancay Logistic. Me gustaría solicitar información y una cotización.',
        deposito: 'Hola, estoy interesado en el servicio de depósito temporal de Chancay Logistic. Me gustaría solicitar información y una cotización.',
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
