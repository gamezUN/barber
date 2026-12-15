/* Panel del equipo. El acceso es una simulación: con Supabase se usará autenticación real y
   políticas RLS, porque ocultar datos en el navegador no los protege. */
(function () {
  const { config, availability: A, data, ui, whatsapp, calendar } = GMZ;
  const { el } = ui;
  const $ = (s) => document.querySelector(s);
  const page = document.body.dataset.page;
  const SESSION = 'gmz-barber-session';

  const session = {
    get() { try { return sessionStorage.getItem(SESSION); } catch (e) { return null; } },
    set(v) { try { v ? sessionStorage.setItem(SESSION, v) : sessionStorage.removeItem(SESSION); } catch (e) { /* sin almacenamiento */ } }
  };

  if (page === 'login') return login();

  const user = session.get();
  if (!user || (user !== 'admin' && !ui.barber(user))) return location.replace('login.html');
  const isAdmin = user === 'admin';
  const myBarbers = isAdmin ? config.barbers : [ui.barber(user)];
  let snapshot = { appointments: [], blocks: [] };
  const mine = () => snapshot.appointments.filter((a) => isAdmin || a.barberId === user);
  const today = () => A.now(config.business.timeZone);
  const isUpcoming = (a) => {
    const t = today();
    return a.date > t.date || (a.date === t.date && a.start + a.minutes > t.minutes);
  };

  function login() {
    const form = $('[data-login]');
    const who = form.elements.who;
    who.append(el('option', { value: 'admin' }, 'Administrador de la barbería'),
      ...config.barbers.map((b) => el('option', { value: b.id }, b.name)));
    const hint = $('[data-pin-hint]');
    const showHint = () => { hint.textContent = `PIN de demostración: ${config.demoAccess[who.value]}`; };
    who.addEventListener('change', showHint);
    showHint();
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (form.elements.pin.value !== config.demoAccess[who.value]) {
        $('[data-error]').textContent = 'El PIN no coincide. Revisa el de demostración.';
        $('[data-error]').hidden = false;
        return;
      }
      session.set(who.value);
      location.href = 'dashboard.html';
    });
  }

  function shell() {
    const header = $('[data-admin-header]');
    const nav = [['dashboard', 'Resumen'], ['calendar', 'Calendario'], ['appointments', 'Citas']];
    header.className = 'admin-header';
    header.append(el('div', { class: 'wrap admin-header__inner' },
      ui.brand('dashboard.html'),
      el('span', { class: 'admin-header__user' }, isAdmin ? 'Administrador' : ui.barber(user).name),
      el('button', { type: 'button', class: 'btn btn--ghost btn--small', onclick: () => {
        session.set(null);
        location.href = 'login.html';
      } }, 'Salir'),
      el('nav', { 'aria-label': 'Panel' }, nav.map(([id, label]) =>
        el('a', { href: id + '.html', 'aria-current': page === id ? 'page' : false }, label)))));
  }

  async function refresh() {
    snapshot = await data.getSnapshot();
    pages[page]();
  }

  /* Cambia el estado y prepara el WhatsApp. La ventana se abre antes del guardado
     para que el navegador no la bloquee. */
  async function changeStatus(id, status, { notify } = {}) {
    const tab = notify ? window.open('', '_blank') : null;
    try {
      const updated = await data.setStatus(id, status);
      const url = whatsapp.toCustomer(updated);
      if (tab) { tab.opener = null; tab.location.href = url; }
      ui.toast(`Cita ${status}.`, el('a', { href: url, target: '_blank', rel: 'noopener' }, 'Abrir WhatsApp'));
    } catch (error) {
      if (tab) tab.close();
      ui.toast(error.message);
    }
    await refresh();
  }

  function actions(a) {
    const button = (label, style, status, notify, question) => el('button', {
      type: 'button', class: 'btn btn--small ' + style,
      onclick: () => {
        if (question && !window.confirm(question)) return;
        changeStatus(a.id, status, { notify });
      }
    }, label);
    const message = el('a', { class: 'btn btn--small btn--ghost', href: whatsapp.toCustomer(a), target: '_blank', rel: 'noopener' }, 'WhatsApp');
    if (a.status === 'pendiente') {
      return [button('Confirmar cita', '', 'confirmada', true),
        button('Rechazar', 'btn--danger', 'rechazada', false, `¿Rechazar la solicitud de ${a.customerName}?`)];
    }
    if (a.status === 'confirmada') {
      return [message, button('Cancelar', 'btn--danger', 'cancelada', false, `¿Cancelar la cita de ${a.customerName}?`)];
    }
    return [message];
  }

  function appointmentRow(a) {
    return el('li', { class: 'appointment appointment--' + a.status },
      el('div', { class: 'appointment__when' },
        el('strong', {}, A.toTime(a.start)), el('span', {}, ui.relativeDate(a.date))),
      el('div', { class: 'appointment__info' },
        el('strong', {}, a.customerName),
        el('span', {}, `${a.serviceName}, ${a.minutes} min` + (isAdmin ? `, con ${ui.barber(a.barberId).name.split(' ')[0]}` : '')),
        el('span', { class: 'muted' }, '+' + a.customerPhone)),
      ui.badge(a.status),
      el('div', { class: 'appointment__actions' }, actions(a)));
  }

  const fill = (selector, items, emptyText) => $(selector).replaceChildren(
    ...(items.length ? items.map(appointmentRow) : [el('li', { class: 'empty' }, emptyText)]));

  function dashboard() {
    const upcoming = mine().filter(isUpcoming);
    const pending = upcoming.filter((a) => a.status === 'pendiente');
    const confirmed = upcoming.filter((a) => a.status === 'confirmada');
    const todays = mine().filter((a) => a.date === today().date && A.ACTIVE.includes(a.status));
    const value = confirmed.filter((a) => a.date <= A.addDays(today().date, 6)).reduce((s, a) => s + a.price, 0);
    const stat = (number, label) => el('div', { class: 'stat' }, el('dt', {}, label), el('dd', {}, number));
    $('[data-stats]').replaceChildren(
      stat(pending.length, 'Por confirmar'),
      stat(todays.length, 'Citas de hoy'),
      stat(confirmed.length, 'Confirmadas próximas'),
      stat(ui.money(value), 'Confirmado en 7 días'));
    fill('[data-pending]', pending, 'No hay solicitudes por responder.');
    fill('[data-upcoming]', confirmed.slice(0, 8), 'No hay citas confirmadas próximas.');
  }

  function appointments() {
    const status = $('[data-filter-status]').value;
    const barberId = $('[data-filter-barber]').value;
    const date = $('[data-filter-date]').value;
    const when = $('[data-filter-when]').value;
    let list = mine()
      .filter((a) => !status || a.status === status)
      .filter((a) => !barberId || a.barberId === barberId)
      .filter((a) => !date || a.date === date)
      .filter((a) => date || when === 'all' || (when === 'upcoming') === isUpcoming(a));
    if (when === 'past' && !date) list = list.reverse();
    fill('[data-list]', list, 'No hay citas con estos filtros.');
    $('[data-count]').textContent = `${list.length} ${list.length === 1 ? 'cita' : 'citas'}`;
  }

  let calendarDate = null;
  function calendarPage() {
    if (!calendarDate) {
      // Abre en hoy, o en el siguiente día abierto si hoy ya cerró.
      const t = today();
      calendarDate = t.date;
      const hours = config.hours[A.weekday(t.date)];
      if (!hours || t.minutes >= A.toMinutes(hours[1])) calendarDate = A.addDays(t.date, 1);
      for (let i = 0; i < 7 && !config.hours[A.weekday(calendarDate)]; i++) calendarDate = A.addDays(calendarDate, 1);
    }
    $('[data-date]').value = calendarDate;
    $('[data-date-title]').textContent = ui.longDate(calendarDate);
    $('[data-calendar]').replaceChildren(calendar.day({
      date: calendarDate, barbers: myBarbers, ...snapshot, onSelect: showDetail
    }));
    $('[data-detail]').replaceChildren();
    showFree();
  }

  function showDetail(item) {
    const box = $('[data-detail]');
    if (item.type === 'cita') {
      box.replaceChildren(el('ul', { class: 'appointment-list' }, appointmentRow(item.ref)));
    } else {
      box.replaceChildren(el('div', { class: 'panel' },
        el('p', {}, `Bloqueo de ${A.toTime(item.start)} a ${A.toTime(item.end)}. ${item.ref.reason}`),
        el('button', { type: 'button', class: 'btn btn--small', onclick: async () => {
          await data.removeBlock(item.ref.id);
          ui.toast('Horario liberado.');
          refresh();
        } }, 'Liberar horario')));
    }
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function showFree() {
    const minutes = ui.service($('[data-free-service]').value).minutes;
    $('[data-free]').replaceChildren(...myBarbers.map((barber) => {
      const free = A.barberSlots({ config, barber, date: calendarDate, minutes, ...snapshot });
      return el('div', { class: 'free' },
        el('h3', {}, barber.name.split(' ')[0]),
        el('p', {}, free.length ? free.map(A.toTime).join('  ') : 'Sin horarios disponibles.'));
    }));
  }

  function setupCalendar() {
    const move = (date) => { calendarDate = date; calendarPage(); };
    $('[data-prev]').addEventListener('click', () => move(A.addDays(calendarDate, -1)));
    $('[data-next]').addEventListener('click', () => move(A.addDays(calendarDate, 1)));
    $('[data-date]').addEventListener('change', (e) => e.target.value && move(e.target.value));
    $('[data-free-service]').append(...config.services.map((s) =>
      el('option', { value: s.id }, `${s.name} (${s.minutes} min)`)));
    $('[data-free-service]').addEventListener('change', showFree);

    const form = $('[data-block-form]');
    form.elements.barberId.append(...myBarbers.map((b) => el('option', { value: b.id }, b.name)));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const { barberId, start, end, reason } = Object.fromEntries(new FormData(form));
      try {
        if (calendarDate < today().date) throw new Error('No se pueden bloquear fechas pasadas.');
        await data.addBlock({ barberId, date: calendarDate, reason,
          start: A.toMinutes(start), end: A.toMinutes(end) });
        form.reset();
        ui.toast('Horario bloqueado.');
        refresh();
      } catch (error) { ui.toast(error.message); }
    });
  }

  function setupAppointments() {
    const barberFilter = $('[data-filter-barber]');
    barberFilter.append(...config.barbers.map((b) => el('option', { value: b.id }, b.name)));
    barberFilter.closest('label').hidden = !isAdmin;
    document.querySelectorAll('[data-filters] select, [data-filters] input')
      .forEach((n) => n.addEventListener('change', appointments));
  }

  function setupDashboard() {
    const reset = $('[data-reset]');
    reset.hidden = !isAdmin;
    reset.addEventListener('click', async () => {
      if (!window.confirm('¿Borrar los cambios y volver a los datos de ejemplo?')) return;
      await data.reset();
      ui.toast('Datos de ejemplo restaurados.');
      refresh();
    });
  }

  const pages = { dashboard, appointments, calendar: calendarPage };
  shell();
  ({ dashboard: setupDashboard, appointments: setupAppointments, calendar: setupCalendar })[page]();
  refresh();
  data.subscribe(refresh);
})();
