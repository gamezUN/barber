/* Enlaces wa.me con mensajes preparados. No envía nada automáticamente. */
window.GMZ = window.GMZ || {};

GMZ.whatsapp = (function () {
  const config = GMZ.config;

  // Devuelve el número con lada de país, o '' si no es válido.
  function normalizePhone(value) {
    const digits = String(value || '').replace(/\D/g, '');
    const code = config.business.countryCode;
    if (digits.length === 10) return code + digits;
    if (digits.length === 10 + code.length && digits.startsWith(code)) return digits;
    return '';
  }

  // Sin número, WhatsApp deja elegir el contacto.
  const link = (phone, text) => `https://wa.me/${phone || ''}?text=${encodeURIComponent(text)}`;

  function details(a) {
    const barber = config.barbers.find((b) => b.id === a.barberId);
    return `${a.serviceName} con ${barber ? barber.name : 'nuestro equipo'}, ` +
           `${GMZ.ui.longDate(a.date)} a las ${GMZ.availability.toTime(a.start)}`;
  }

  const TEMPLATES = {
    confirmada: (a) => `Hola ${a.customerName}, tu cita en ${config.business.name} quedó confirmada: ${details(a)}. ¡Te esperamos!`,
    rechazada: (a) => `Hola ${a.customerName}, no podemos atender tu solicitud en ${config.business.name}: ${details(a)}. ¿Buscamos otro horario?`,
    cancelada: (a) => `Hola ${a.customerName}, tu cita en ${config.business.name} fue cancelada: ${details(a)}.`,
    pendiente: (a) => `Hola ${a.customerName}, recibimos tu solicitud en ${config.business.name}: ${details(a)}. En breve te confirmamos.`
  };

  return {
    normalizePhone,
    link,
    toCustomer: (a) => link(a.customerPhone, TEMPLATES[a.status](a)),
    toBusiness: (a) => link(config.business.whatsapp,
      `Hola, soy ${a.customerName}. Envié una solicitud de cita: ${details(a)}.`)
  };
})();
