/* Solo QA: coordenadas ficticias en el ecuador. NUNCA se importan en la web.
   Playwright inyecta esta respuesta en su contexto aislado de pruebas. */
const make = (id, longitude, extra = {}) => ({
  id, name: `PRUEBA ${id} — no es una sede real`, legalName: null, zone: 'Entorno de pruebas',
  address: 'Dirección ficticia exclusiva de QA', latitude: 0, longitude,
  services: ['Servicio ficticio QA'], advantages: [], capacities: ['Capacidad ficticia QA'], photos: [],
  validation: { status: 'verified', address: true, coordinates: true, services: true, capacities: true, coordinateSource: 'fixture de prueba, no evidencia corporativa', validatedAt: '2026-12-05' },
  publication: 'published', ...extra
});
module.exports = [
  make('A', 0), make('B', 1),
  make('PENDING', 0.1, { validation: { coordinates: false } }),
  make('HIDDEN', 0.1, { publication: 'hidden' }),
  make('INVALID', 0.1, { latitude: 91 }),
  make('NO_SOURCE', 0.1, { validation: { coordinates: true, validatedAt: '2026-12-05', coordinateSource: null } })
];
