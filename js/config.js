/* Fuente única corporativa. Ejecutar node tools/sync-config.cjs al editarla.
   Datos de Marketing, Draft 01.1. WhatsApp confirmado por el usuario. */
(function (root) {
  const config = {
    version: '01.3',
    company: {
      name: 'CHANCAY LOGISTIC',
      ruc: '20613814702',
      website: 'https://www.chancaylogistic.com.pe/',
      email: 'jefecomercial@chancaylogistic.com.pe',
      phone: { display: '+51 981 317 823', e164: '+51981317823' },
      whatsapp: { confirmed: true, confirmationSource: 'Confirmación del usuario: «si habilitado», Draft 01.1' }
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
