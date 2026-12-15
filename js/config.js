/* Personalización por barbería: este es el único archivo que se edita para un cliente nuevo. */
window.GMZ = window.GMZ || {};

GMZ.config = {
  business: {
    id: 'demo-filo-norte',
    name: 'Filo Norte',
    headline: 'Tu corte, a la hora que dijiste',
    intro: 'Elige barbero y horario en menos de un minuto. Sin llamadas y sin hacer fila.',
    address: 'Av. Ejemplo 123, Col. Centro, Ciudad de México',
    whatsapp: '',              // Número de la barbería con lada de país, p. ej. '525512345678'
    countryCode: '52',         // Se antepone a los números de 10 dígitos de los clientes
    timeZone: 'America/Mexico_City',
    locale: 'es-MX',
    currency: 'MXN',
    isDemo: true
  },

  booking: {
    slotStepMinutes: 20,       // Cada cuánto se ofrece un horario de inicio
    leadMinutes: 30,           // Anticipación mínima para reservar
    daysAhead: 21              // Hasta cuántos días adelante se puede reservar
  },

  // 0 = domingo … 6 = sábado. null = cerrado.
  hours: {
    0: null,
    1: ['10:00', '20:00'],
    2: ['10:00', '20:00'],
    3: ['10:00', '20:00'],
    4: ['10:00', '20:00'],
    5: ['10:00', '21:00'],
    6: ['09:00', '18:00']
  },

  services: [
    { id: 'corte', name: 'Corte clásico', minutes: 40, price: 220,
      description: 'Tijera o máquina, lavado y peinado.' },
    { id: 'corte-barba', name: 'Corte y barba', minutes: 60, price: 320,
      description: 'Corte completo y diseño de barba con toalla caliente.' },
    { id: 'barba', name: 'Arreglo de barba', minutes: 40, price: 160,
      description: 'Perfilado, rebaje y aceite para barba.' }
  ],

  // daysOff y break son individuales: cada barbero tiene su propia agenda.
  barbers: [
    { id: 'diego', name: 'Diego Ramírez', specialty: 'Degradados y diseño', daysOff: [], break: ['14:00', '15:00'] },
    { id: 'marco', name: 'Marco Salas', specialty: 'Corte a tijera', daysOff: [2], break: ['15:00', '16:00'] },
    { id: 'ivan', name: 'Iván Torres', specialty: 'Barba y navaja', daysOff: [3], break: ['13:00', '14:00'] }
  ],

  /* PIN solo para la demostración. No es seguridad real: cualquiera puede leer este archivo.
     Al integrar Supabase se reemplaza por Supabase Auth. */
  demoAccess: { admin: '0000', diego: '1111', marco: '2222', ivan: '3333' }
};
