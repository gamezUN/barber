/* Flujo de reservación. Solo presentación y estado; las reglas viven en availability.js y data.js. */
(function () {
  const { config, availability: A, data, ui } = GMZ;
  const { el } = ui;
  const $ = (s) => document.querySelector(s);
  const form = $('[data-booking]');
  const params = new URLSearchParams(location.search);
  const state = {
    serviceId: ui.service(params.get('servicio')) ? params.get('servicio') : null,
    barberId: ui.barber(params.get('barbero')) ? params.get('barbero') : 'any',
    date: params.get('fecha'),
    start: params.has('hora') ? Number(params.get('hora')) : null
  };
  let snapshot = { appointments: [], blocks: [] };

  const slotsFor = (date) => A.slots({
    config, barberId: state.barberId, date,
    minutes: ui.service(state.serviceId).minutes,
    appointments: snapshot.appointments, blocks: snapshot.blocks
  });

  function option(name, value, checked, ...content) {
    return el('label', { class: 'option' },
      el('input', { type: 'radio', name, value, checked }),
      el('span', { class: 'option__body' }, ...content));
  }

  function renderChoices() {
    $('[data-service-options]').replaceChildren(...config.services.map((s) =>
      option('service', s.id, s.id === state.serviceId,
        el('strong', {}, s.name),
        el('span', { class: 'muted' }, `${s.minutes} min`),
        el('span', { class: 'option__end' }, ui.money(s.price)))));

    const anyone = { id: 'any', name: 'Cualquier barbero', specialty: 'El primero disponible' };
    $('[data-barber-options]').replaceChildren(...[anyone, ...config.barbers].map((b) =>
      option('barber', b.id, b.id === state.barberId,
        el('strong', {}, b.name),
        el('span', { class: 'muted' }, b.specialty))));
  }

  function renderDates() {
    const box = $('[data-dates]');
    if (!state.serviceId) {
      box.replaceChildren(el('p', { class: 'empty' }, 'Elige un servicio para ver fechas.'));
      return;
    }
    const today = A.now(config.business.timeZone).date;
    const days = Array.from({ length: config.booking.daysAhead + 1 }, (_, i) => A.addDays(today, i))
      .map((date) => ({ date, free: slotsFor(date).length }));
    if (!days.some((d) => d.date === state.date && d.free)) {
      const first = days.find((d) => d.free);
      state.date = first ? first.date : null;
    }
    box.replaceChildren(...days.map(({ date, free }) => {
      const node = option('date', date, date === state.date,
        el('span', {}, ui.format(date, { weekday: 'short' })),
        el('strong', {}, ui.format(date, { day: 'numeric' })),
        el('span', {}, ui.format(date, { month: 'short' })));
      node.classList.add('option--date');
      if (!free) {
        node.querySelector('input').disabled = true;
        node.title = 'Sin horarios';
      }
      return node;
    }));
    const selected = box.querySelector('input:checked');
    if (selected) box.scrollLeft = selected.parentElement.offsetLeft - box.offsetLeft - 8;
  }

  function renderSlots() {
    const box = $('[data-slots]');
    if (!state.serviceId || !state.date) {
      box.replaceChildren(el('p', { class: 'empty' }, state.serviceId
        ? 'No quedan horarios en las próximas semanas. Prueba con otro barbero.'
        : 'Los horarios aparecen según la duración del servicio.'));
      state.start = null;
      return;
    }
    const free = slotsFor(state.date);
    if (!free.some((s) => s.start === state.start)) state.start = null;
    const groups = [['Mañana', 0, 720], ['Tarde', 720, 1140], ['Noche', 1140, 1440]];
    box.replaceChildren(...groups.map(([label, from, to]) => {
      const inGroup = free.filter((s) => s.start >= from && s.start < to);
      return inGroup.length && el('div', { class: 'slot-group' },
        el('h3', {}, label),
        el('div', { class: 'slot-grid' }, inGroup.map((s) =>
          option('start', s.start, s.start === state.start, A.toTime(s.start)))));
    }).filter(Boolean));
  }

  function renderSummary() {
    const service = ui.service(state.serviceId);
    const ready = service && state.date && state.start !== null;
    $('[data-summary-main]').textContent = service
      ? `${service.name}, ${ui.money(service.price)}` : 'Elige un servicio';
    $('[data-summary-detail]').textContent = ready
      ? `${ui.relativeDate(state.date)} ${A.toTime(state.start)} a ${A.toTime(state.start + service.minutes)}, ${state.barberId === 'any' ? 'cualquier barbero' : ui.barber(state.barberId).name}`
      : service ? 'Falta elegir el horario' : '';
  }

  function render() {
    renderDates();
    renderSlots();
    renderSummary();
  }

  function showError(message) {
    const box = $('[data-error]');
    box.textContent = message;
    box.hidden = !message;
    if (message) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  form.addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (name === 'service') state.serviceId = value;
    else if (name === 'barber') state.barberId = value;
    else if (name === 'date') state.date = value;
    else if (name === 'start') state.start = Number(value);
    else return;
    showError('');
    if (name === 'start') renderSummary();
    else if (name === 'date') {
      state.start = null;
      renderSlots();
      renderSummary();
    } else render();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.serviceId) return showError('Elige un servicio.');
    if (state.start === null) return showError('Elige un horario.');
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try {
      const appointment = await data.createAppointment({
        ...state, name: form.elements.customerName.value, phone: form.elements.customerPhone.value
      });
      location.href = 'confirmation.html?id=' + encodeURIComponent(appointment.id);
    } catch (error) {
      await refresh();
      showError(error.message);
      button.disabled = false;
    }
  });

  async function refresh() {
    snapshot = await data.getSnapshot();
    render();
  }

  renderChoices();
  refresh();
  data.subscribe(refresh);
  // Al volver con el botón "atrás", la agenda pudo haber cambiado.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      form.querySelector('[type=submit]').disabled = false;
      refresh();
    }
  });
})();
