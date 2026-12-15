/* Regla del día: cada cita ocupa su duración real, a escala, una columna por barbero. */
window.GMZ = window.GMZ || {};

GMZ.calendar = (function () {
  const { config, availability: A, ui } = GMZ;
  const { el } = ui;
  const PX = 1.3;   // píxeles por minuto

  function day({ date, barbers, appointments, blocks, onSelect }) {
    const hours = config.hours[A.weekday(date)];
    if (!hours) return el('p', { class: 'empty' }, 'La barbería está cerrada este día.');
    const open = A.toMinutes(hours[0]);
    const close = A.toMinutes(hours[1]);
    const place = (start, end) => `top:${(start - open) * PX}px;height:${(end - start) * PX}px`;
    const ticks = [];
    for (let t = open; t <= close; t += 60) ticks.push(el('span', { style: `top:${(t - open) * PX}px` }, A.toTime(t)));

    const column = (barber) => {
      const work = A.shift(config, barber, date);
      const items = work ? A.busy(barber, date, appointments, blocks).map((b) => {
        const range = `${A.toTime(b.start)} a ${A.toTime(b.end)}`;
        if (b.type === 'comida') return el('div', { class: 'event event--break', style: place(b.start, b.end) }, 'Comida');
        const isAppointment = b.type === 'cita';
        const title = isAppointment ? b.ref.customerName : (b.ref.reason || 'Bloqueado');
        return el('button', {
          type: 'button', style: place(b.start, b.end),
          class: 'event ' + (isAppointment ? 'event--' + b.ref.status : 'event--block'),
          'aria-label': `${title}, ${range}${isAppointment ? ', ' + b.ref.status : ''}`,
          onclick: () => onSelect(b)
        }, el('strong', {}, title),
           el('span', {}, isAppointment ? `${range}, ${b.ref.serviceName}` : range));
      }) : [el('p', { class: 'calendar__off' }, 'Descansa')];

      return el('div', { class: 'calendar__col' },
        el('h3', {}, barber.name.split(' ')[0]),
        el('div', { class: 'calendar__track' + (work ? '' : ' is-off'), style: `height:${(close - open) * PX}px` }, items));
    };

    return el('div', { class: 'calendar', style: `--cols:${barbers.length};--hour:${60 * PX}px` },
      el('div', { class: 'calendar__axis', 'aria-hidden': 'true' },
        el('div', { class: 'calendar__ticks', style: `height:${(close - open) * PX}px` }, ticks)),
      barbers.map(column));
  }

  return { day };
})();
