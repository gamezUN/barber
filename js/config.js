/* Personalización por barbería: este es el único archivo que se edita para un cliente nuevo. */
window.GMZ = window.GMZ || {};

GMZ.config = {
  business: {
    id: 'demo-filo-norte',
    name: 'Filo Norte',
    headline: 'El oficio del buen corte',
    intro: 'Corte y barba con cita. Elige tu barbero y tu hora en menos de un minuto.',
    address: 'Av. Ejemplo 123, Col. Centro, Ciudad de México',
    whatsapp: '',              // Número de la barbería con lada de país, p. ej. '525512345678'
    countryCode: '52',         // Se antepone a los números de 10 dígitos de los clientes
    timeZone: 'America/Mexico_City',
    locale: 'es-MX',
    currency: 'MXN',
    mapsQuery: 'Centro Histórico, Ciudad de México',  // Dirección exacta que se busca en el mapa
    about: 'Una barbería de citas puntuales: pocas sillas, tiempo suficiente para cada corte y atención sin prisas.',
    heroImage: 'assets/images/portada.svg',   // Cambiar por una foto horizontal, 1920×1080
    isDemo: true
  },

  // Tipos de corte (imagen vertical 4:5). Las ilustraciones se reemplazan por fotos reales.
  styles: [
    { name: 'Degradado', description: 'De piel a largo, con transición limpia a los lados.', image: 'assets/images/corte-degradado.svg' },
    { name: 'Clásico a tijera', description: 'Largo parejo y peinado de lado.', image: 'assets/images/corte-tijera.svg' },
    { name: 'Texturizado', description: 'Volumen arriba con movimiento natural.', image: 'assets/images/corte-texturizado.svg' },
    { name: 'Corto militar', description: 'Máquina uniforme, fácil de mantener.', image: 'assets/images/corte-militar.svg' }
  ],

  // Respuestas rápidas de la portada. Confirmar cada una con el dueño antes de publicar.
  faq: [
    { title: 'Formas de pago', text: 'Efectivo y tarjeta.' },
    { title: '¿Llego tarde?', text: 'Te esperamos 10 minutos; después se libera el horario.' },
    { title: 'Niños', text: 'Sí cortamos a niños, acompañados de un adulto.' },
    { title: 'Cancelaciones', text: 'Avisa al menos una hora antes.' }
  ],

  // Fotos del local y de trabajos reales. Agrega o quita las que quieras.
  gallery: [
    { image: 'assets/images/galeria-local.svg', alt: 'El local' },
    { image: 'assets/images/galeria-silla.svg', alt: 'Silla de barbero' },
    { image: 'assets/images/galeria-corte.svg', alt: 'Corte terminado' },
    { image: 'assets/images/galeria-barba.svg', alt: 'Arreglo de barba' },
    { image: 'assets/images/galeria-herramientas.svg', alt: 'Herramientas' }
  ],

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
    { id: 'diego', name: 'Diego Ramírez', specialty: 'Degradados y diseño', photo: 'assets/images/barbero-diego.svg', daysOff: [], break: ['14:00', '15:00'] },
    { id: 'marco', name: 'Marco Salas', specialty: 'Corte a tijera', photo: 'assets/images/barbero-marco.svg', daysOff: [2], break: ['15:00', '16:00'] },
    { id: 'ivan', name: 'Iván Torres', specialty: 'Barba y navaja', photo: 'assets/images/barbero-ivan.svg', daysOff: [3], break: ['13:00', '14:00'] }
  ],

  /* PIN solo para la demostración. No es seguridad real: cualquiera puede leer este archivo.
     Al integrar Supabase se reemplaza por Supabase Auth. */
  demoAccess: { admin: '0000', diego: '1111', marco: '2222', ivan: '3333' }
};
