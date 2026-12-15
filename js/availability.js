/* Lógica de negocio pura: fechas, horarios y disponibilidad. No toca el DOM ni el almacenamiento. */
window.GMZ = window.GMZ || {};

GMZ.availability = (function () {
  const ACTIVE = ['pendiente', 'confirmada'];   // Estados que ocupan agenda

  const toMinutes = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const toTime = (min) =>
    String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');

  // Las fechas son cadenas 'AAAA-MM-DD'; se operan en UTC para evitar saltos por zona horaria.
  const parseDate = (date) => new Date(date + 'T12:00:00Z');
  const addDays = (date, n) => {
    const d = parseDate(date);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const weekday = (date) => parseDate(date).getUTCDay();

  // Fecha y hora actuales en la zona de la barbería, no en la del visitante.
  function now(timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
  }

  // Turno del barbero en una fecha, o null si no trabaja.
  function shift(config, barber, date) {
    const hours = config.hours[weekday(date)];
    if (!hours || barber.daysOff.includes(weekday(date))) return null;
    return { start: toMinutes(hours[0]), end: toMinutes(hours[1]) };
  }

  // Intervalos ocupados de UN barbero: citas activas, bloqueos y su comida.
  function busy(barber, date, appointments, blocks) {
    const list = [];
    appointments
      .filter((a) => a.barberId === barber.id && a.date === date && ACTIVE.includes(a.status))
      .forEach((a) => list.push({ start: a.start, end: a.start + a.minutes, type: 'cita', ref: a }));
    blocks
      .filter((b) => b.barberId === barber.id && b.date === date)
      .forEach((b) => list.push({ start: b.start, end: b.end, type: 'bloqueo', ref: b }));
    if (barber.break) {
      list.push({ start: toMinutes(barber.break[0]), end: toMinutes(barber.break[1]), type: 'comida' });
    }
    return list.sort((x, y) => x.start - y.start);
  }

  const overlaps = (aStart, aEnd, list) => list.some((b) => aStart < b.end && aEnd > b.start);

  /* Horarios de inicio posibles para un barbero. Además de la rejilla fija, se ofrece el
     momento exacto en que termina cada ocupación para no dejar huecos muertos. */
  function barberSlots({ config, barber, date, minutes, appointments, blocks, at }) {
    const work = shift(config, barber, date);
    if (!work) return [];
    const today = at || now(config.business.timeZone);
    const last = addDays(today.date, config.booking.daysAhead);
    if (date < today.date || date > last) return [];

    const taken = busy(barber, date, appointments, blocks);
    const earliest = date === today.date ? today.minutes + config.booking.leadMinutes : 0;
    const starts = new Set(taken.map((b) => b.end));
    for (let t = work.start; t < work.end; t += config.booking.slotStepMinutes) starts.add(t);

    return [...starts]
      .filter((t) => t >= work.start && t >= earliest && t + minutes <= work.end &&
                     !overlaps(t, t + minutes, taken))
      .sort((a, b) => a - b);
  }

  /* Unión de horarios. barberId = 'any' considera a todos; cada horario indica quién está libre. */
  function slots({ config, barberId, ...query }) {
    const map = new Map();
    config.barbers
      .filter((b) => barberId === 'any' || b.id === barberId)
      .forEach((barber) => {
        barberSlots({ config, barber, ...query }).forEach((start) => {
          if (!map.has(start)) map.set(start, []);
          map.get(start).push(barber.id);
        });
      });
    return [...map.entries()].sort((a, b) => a[0] - b[0])
      .map(([start, barberIds]) => ({ start, barberIds }));
  }

  // Para "cualquier barbero": el que tenga menos minutos ocupados ese día.
  function leastBusy(barberIds, date, appointments) {
    const load = (id) => appointments
      .filter((a) => a.barberId === id && a.date === date && ACTIVE.includes(a.status))
      .reduce((sum, a) => sum + a.minutes, 0);
    return [...barberIds].sort((a, b) => load(a) - load(b))[0];
  }

  return { ACTIVE, toMinutes, toTime, parseDate, addDays, weekday, now, shift, busy, overlaps,
           barberSlots, slots, leastBusy };
})();
