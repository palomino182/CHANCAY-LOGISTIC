/* Draft 01.5: configuración administrable de Ética y Protección de la Información.
   Regla: solo se publica lo marcado `confirmed: true` con un enlace o archivo válido.
   Lo pendiente no se muestra (ni título vacío, ni «próximamente», ni enlace inactivo).
   Enlaces admitidos: https://… o archivos locales en assets/documents/*.pdf.
   Tras editar, ejecutar `npm run sync`. Ver docs/draft-01.5/technical.md. */
(function (root) {
  const SOURCES = {
    values: { label: 'Misión, Visión y Valores (web oficial)', url: 'https://www.chancaylogistic.com.pe/corporativo/' },
    privacy: { label: 'Política de Privacidad (web oficial)', url: 'https://www.chancaylogistic.com.pe/politicas-de-privacidad/' }
  };
  const ethics = {
    /* Textos tomados exclusivamente de fuentes oficiales publicadas (verificadas el 05/12/2026). */
    pillars: [
      {
        id: 'etica', icon: 'scale', title: 'Ética e integridad',
        lead: 'La integridad y el rechazo al fraude y a la corrupción forman parte de los valores corporativos de Chancay Logistic.',
        points: ['Integridad.', 'Rechazo al fraude y a la corrupción.', 'Relaciones a largo plazo con nuestros clientes, como parte de nuestra visión.'],
        source: SOURCES.values
      },
      {
        id: 'informacion', icon: 'shield-lock', title: 'Protección de la información',
        lead: 'Según nuestra Política de Privacidad, tratamos los datos personales de acuerdo con la Ley N.° 29733, Ley de Protección de Datos Personales, su reglamento y demás normas aplicables en el Perú.',
        points: [
          'Medidas razonables de seguridad técnicas, organizativas y administrativas para proteger los datos personales.',
          'Derechos de acceso, rectificación, cancelación, oposición y revocación del consentimiento.',
          'Alcance: usuarios, clientes, proveedores, postulantes y visitantes de la web.'
        ],
        source: SOURCES.privacy
      },
      {
        id: 'cumplimiento', icon: 'doc-check', title: 'Valores y cumplimiento corporativo',
        lead: 'Los valores corporativos de Chancay Logistic:',
        points: ['Calidad en el servicio', 'Innovación', 'Integridad', 'Diversidad e inclusión', 'Rechazo al fraude y corrupción', 'Compromiso con el medio ambiente'],
        style: 'chips',
        source: SOURCES.values
      }
    ],

    /* type: privacy | ethics-code | infosec | policy | other */
    documents: [
      {
        id: 'privacy-policy', type: 'privacy', title: 'Política de Privacidad y Tratamiento de Datos Personales',
        summary: 'Tratamiento de datos personales conforme a la Ley N.° 29733, finalidades, seguridad y derechos de los titulares.',
        url: SOURCES.privacy.url, file: null, format: 'Web oficial', updatedAt: '2026-06-26',
        confirmed: true, source: 'Publicada en la web oficial (verificada 05/12/2026). Enlace aprobado por el usuario, Draft 01.5.',
        pending: 'Ratificar el correo y la dirección indicados para ejercer derechos (almaceneslima@chancaylogistic.com.pe; Av. Javier Prado Este 3080, San Borja).'
      },
      { id: 'code-of-ethics', type: 'ethics-code', title: 'Código de Ética', summary: null, url: null, file: null, format: null, updatedAt: null, confirmed: false, source: null },
      { id: 'infosec-policy', type: 'infosec', title: 'Política de Seguridad de la Información', summary: null, url: null, file: null, format: null, updatedAt: null, confirmed: false, source: null }
    ],

    /* Ninguna certificación confirmada. Formato (se oculta automáticamente al vencer):
       { id: 'iso-9001', standard: 'ISO 9001:2015', issuer: 'Entidad certificadora', scope: 'Alcance certificado',
         number: 'N.º de certificado', validFrom: '2026-01-01', validUntil: '2029-01-01',
         url: 'https://verificacion…' | file: 'assets/documents/certificado.pdf', confirmed: true, source: '…' }
       Los logotipos de certificadoras no se usan sin autorización expresa de la entidad. */
    certifications: [],

    /* Sin canal de consultas éticas confirmado. Formato:
       { type: 'email' | 'url' | 'phone', value: '…', title: 'Canal de consultas éticas', description: '…',
         confidential: true | false | null, anonymous: true | false | null, owner: 'Área responsable', confirmed: true, source: '…' }
       Las características (confidencialidad, anonimato) solo se muestran si se declaran en true. */
    ethicsChannel: null
  };
  if (typeof module === 'object' && module.exports) module.exports = ethics;
  else root.CHANCAY_ETHICS = ethics;
})(typeof window === 'undefined' ? globalThis : window);
