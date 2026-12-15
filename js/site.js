/* Inicio, servicios y confirmación. */
(function () {
  const { config, availability: A, data, ui, whatsapp } = GMZ;
  const { el } = ui;
  const page = document.body.dataset.page;
  const bookingUrl = (params) =>
    ui.root + 'pages/booking.html' + (params ? '?' + new URLSearchParams(params) : '');

  const serviceList = () => config.services.map((s) =>
    el('li', { class: 'price-row' },
      el('div', {}, el('h3', {}, s.name), el('p', { class: 'muted' }, s.description)),
      el('span', { class: 'price-row__time' }, `${s.minutes} min`),
      el('span', { class: 'price-row__price' }, ui.money(s.price)),
      el('a', { class: 'btn btn--ghost btn--small', href: bookingUrl({ servicio: s.id }),
                'aria-label': 'Reservar ' + s.name }, 'Reservar')));

  // Tablero de la portada: próximos horarios reales de cada barbero.
  async function board(container) {
    const service = config.services[0];
    const { appointments, blocks } = await data.getSnapshot();
    const today = A.now(config.business.timeZone).date;
    const rows = config.barbers.map((barber) => {
      for (let i = 0; i <= config.booking.daysAhead; i++) {
        const date = A.addDays(today, i);
        const free = A.barberSlots({ config, barber, date, minutes: service.minutes, appointments, blocks });
        if (free.length) return { barber, date, free: free.slice(0, 3) };
      }
      return { barber, date: null, free: [] };
    });
    container.replaceChildren(...rows.map(({ barber, date, free }) =>
      el('li', { class: 'board__row' },
        ui.avatar(barber),
        el('div', { class: 'board__who' },
          el('strong', {}, barber.name.split(' ')[0]),
          el('span', { class: 'muted' }, date ? ui.relativeDate(date) : 'Sin horarios')),
        el('div', { class: 'board__slots' }, free.map((start) =>
          el('a', { class: 'slot', href: bookingUrl({ servicio: service.id, barbero: barber.id, fecha: date, hora: start }),
                    'aria-label': `Reservar con ${barber.name}, ${ui.relativeDate(date)} a las ${A.toTime(start)}` },
            A.toTime(start)))))));
    const caption = document.querySelector('[data-board-caption]');
    if (caption) caption.textContent = `${service.name}, ${service.minutes} minutos`;
  }

  function home() {
    document.querySelector('[data-services]').append(...serviceList());
    document.querySelector('[data-barbers]').append(...config.barbers.map((b) =>
      el('li', { class: 'barber' },
        ui.picture(b.photo, b.name, 'picture--portrait'),
        el('div', {}, el('h3', {}, b.name), el('p', { class: 'muted' }, b.specialty)),
        el('a', { class: 'btn btn--ghost btn--small', href: bookingUrl({ barbero: b.id }) },
          'Reservar con ' + b.name.split(' ')[0]))));
    const { business } = config;
    if (business.heroImage) {
      document.querySelector('[data-hero-image]').src = ui.root + business.heroImage;
    }
    const now = ui.status();
    const statusCard = document.querySelector('[data-status]');
    statusCard.classList.toggle('is-open', now.open);
    statusCard.append(el('strong', {}, now.title), el('span', {}, now.detail));
    const cheapest = Math.min(...config.services.map((s) => s.price));
    document.querySelector('[data-facts]').append(...[
      [ui.money(cheapest), 'desde'], [config.barbers.length, 'barberos'],
      [`${config.services[0].minutes} min`, config.services[0].name.toLowerCase()], [`${config.booking.daysAhead} días`, 'de agenda abierta']
    ].map(([value, label]) => el('li', {}, el('b', {}, value), el('span', {}, label))));
    document.querySelector('[data-faq]').append(...config.faq.map((f) =>
      el('li', {}, el('h3', {}, f.title), el('p', {}, f.text))));
    document.querySelector('[data-styles]').append(...config.styles.map((s) =>
      el('li', { class: 'style-card' },
        ui.picture(s.image, s.name, 'picture--portrait'),
        el('div', { class: 'style-card__text' }, el('h3', {}, s.name), el('p', {}, s.description)))));
    document.querySelector('[data-gallery]').append(...config.gallery.map((g) =>
      el('li', {}, ui.picture(g.image, g.alt))));
    const place = encodeURIComponent(business.mapsQuery);
    document.querySelector('[data-map]').src = `https://www.google.com/maps?q=${place}&hl=es&output=embed`;
    document.querySelector('[data-directions]').href = `https://www.google.com/maps/search/?api=1&query=${place}`;
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    document.querySelector('[data-hours]').append(...[1, 2, 3, 4, 5, 6, 0].flatMap((d) => [
      el('dt', {}, days[d]),
      el('dd', {}, config.hours[d] ? config.hours[d].join(' a ') : 'Cerrado')]));
    const list = document.querySelector('[data-board]');
    board(list);
    data.subscribe(() => board(list));
  }

  async function confirmation() {
    const box = document.querySelector('[data-confirmation]');
    const id = new URLSearchParams(location.search).get('id');
    const a = id ? await data.getAppointment(id) : null;
    if (!a) {
      box.replaceChildren(
        el('h1', {}, 'No encontramos esa cita'),
        el('p', {}, 'El enlace no corresponde a una reservación guardada en este navegador.'),
        el('a', { class: 'btn', href: bookingUrl() }, 'Reservar una cita'));
      return;
    }
    const copy = {
      pendiente: ['Solicitud enviada', 'Tu horario queda apartado. El barbero debe confirmarlo y te avisará por WhatsApp.'],
      confirmada: ['Cita confirmada', 'Te esperamos. Llega cinco minutos antes.'],
      rechazada: ['Solicitud rechazada', 'El barbero no puede atenderte en ese horario. Elige otro.'],
      cancelada: ['Cita cancelada', 'El horario quedó libre.']
    }[a.status];
    const row = (term, value) => [el('dt', {}, term), el('dd', {}, value)];

    box.replaceChildren(
      ui.badge(a.status),
      el('h1', {}, copy[0]),
      el('p', {}, copy[1]),
      el('dl', { class: 'ticket' },
        row('Cuándo', `${ui.longDate(a.date)}, ${A.toTime(a.start)} a ${A.toTime(a.start + a.minutes)}`),
        row('Servicio', `${a.serviceName}, ${ui.money(a.price)}`),
        row('Barbero', ui.barber(a.barberId).name),
        row('A nombre de', a.customerName)),
      el('div', { class: 'actions' },
        A.ACTIVE.includes(a.status) && el('a', { class: 'btn', href: whatsapp.toBusiness(a), target: '_blank', rel: 'noopener' },
          'Avisar por WhatsApp'),
        A.ACTIVE.includes(a.status) && el('button', { class: 'btn btn--ghost', type: 'button', onclick: async () => {
          if (!window.confirm('¿Cancelar esta cita?')) return;
          await data.setStatus(a.id, 'cancelada');
          confirmation();
        } }, 'Cancelar cita'),
        !A.ACTIVE.includes(a.status) && el('a', { class: 'btn', href: bookingUrl() }, 'Elegir otro horario'),
        el('a', { class: 'btn btn--ghost', href: ui.root + 'index.html' }, 'Volver al inicio')));
  }

  if (page === 'home') home();
  if (page === 'services') document.querySelector('[data-services]').append(...serviceList());
  if (page === 'confirmation') { confirmation(); data.subscribe(confirmation); }
})();
