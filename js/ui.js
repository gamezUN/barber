/* Piezas de presentación compartidas: encabezado, pie, formatos y creación de elementos. */
window.GMZ = window.GMZ || {};

GMZ.ui = (function () {
  const config = GMZ.config;
  const A = GMZ.availability;
  const root = document.body.dataset.root || '';

  // el('p', {class: 'x', onclick: fn}, 'texto', otroNodo) — el texto nunca se interpreta como HTML.
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (value === false || value === null || value === undefined) return;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    });
    node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return node;
  }

  const format = (date, options) =>
    new Intl.DateTimeFormat(config.business.locale, { timeZone: 'UTC', ...options }).format(A.parseDate(date));
  const longDate = (date) => format(date, { weekday: 'long', day: 'numeric', month: 'long' });
  const shortDate = (date) => format(date, { weekday: 'short', day: 'numeric', month: 'short' });
  const relativeDate = (date) => {
    const today = A.now(config.business.timeZone).date;
    if (date === today) return 'Hoy';
    if (date === A.addDays(today, 1)) return 'Mañana';
    return shortDate(date);
  };
  const money = (value) => new Intl.NumberFormat(config.business.locale,
    { style: 'currency', currency: config.business.currency, maximumFractionDigits: 0 }).format(value);
  const barber = (id) => config.barbers.find((b) => b.id === id);
  const service = (id) => config.services.find((s) => s.id === id);
  const initials = (name) => name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  const avatar = (b) => el('span', { class: 'avatar', 'aria-hidden': 'true' }, initials(b.name));
  const badge = (status) => el('span', { class: 'badge badge--' + status },
    status[0].toUpperCase() + status.slice(1));

  function toast(message, action) {
    let box = document.querySelector('.toast');
    if (!box) {
      box = el('div', { class: 'toast', role: 'status' });
      document.body.append(box);
    }
    box.replaceChildren(el('span', {}, message), action || '');
    box.classList.add('is-visible');
    clearTimeout(box.timer);
    box.timer = setTimeout(() => box.classList.remove('is-visible'), action ? 9000 : 4000);
  }

  // Foto del cliente; si todavía no existe, un espacio reservado con su descripción.
  function picture(src, label, className) {
    const box = el('div', { class: 'picture ' + (className || '') });
    const empty = () => box.replaceChildren(
      el('span', { class: 'picture__empty', role: 'img', 'aria-label': 'Foto pendiente: ' + label }, label));
    if (src) box.append(el('img', { src: root + src, alt: label, loading: 'lazy', onerror: empty }));
    else empty();
    return box;
  }

  function brand(href) {
    return el('a', { class: 'brand', href },
      el('img', { src: root + 'assets/logo/mark.svg', alt: '', width: 28, height: 28 }),
      config.business.name);
  }

  function svgIcon(path) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(ns, 'path');
    line.setAttribute('d', path);
    svg.append(line);
    return svg;
  }

  // Abierto o cerrado según el horario y la hora de la barbería.
  function status() {
    const { date, minutes } = A.now(config.business.timeZone);
    for (let i = 0; i <= 7; i++) {
      const day = A.addDays(date, i);
      const hours = config.hours[A.weekday(day)];
      if (!hours) continue;
      if (i === 0 && minutes >= A.toMinutes(hours[1])) continue;
      if (i === 0 && minutes >= A.toMinutes(hours[0])) {
        return { open: true, title: 'Abierto ahora', detail: `Cerramos a las ${hours[1]}` };
      }
      const when = i === 0 ? 'hoy' : i === 1 ? 'mañana' : 'el ' + format(day, { weekday: 'long' });
      return { open: false, title: 'Cerrado ahora', detail: `Abrimos ${when} a las ${hours[0]}` };
    }
    return { open: false, title: 'Cerrado', detail: '' };
  }

  function openStatus() {
    const s = status();
    return el('span', { class: 'pill' + (s.open ? ' is-open' : ''), title: s.detail },
      s.open ? 'Abierto' : 'Cerrado');
  }

  function chrome() {
    const page = document.body.dataset.page;
    const header = document.querySelector('[data-header]');
    const footer = document.querySelector('[data-footer]');
    if (header) {
      header.className = 'site-header';
      header.append(el('div', { class: 'wrap site-header__inner' },
        brand(root + 'index.html'), openStatus()));
    }
    // En la reservación no hay barra flotante: el resumen ocupa la parte baja.
    if (header && page !== 'booking') {
      const tab = (href, label, icon, id) => el('a', {
        href: root + href, class: id === 'booking' ? 'tab tab--main' : 'tab',
        'aria-current': page === id ? 'page' : false
      }, svgIcon(icon), el('span', {}, label));
      document.body.classList.add('has-tabbar');
      document.body.append(el('nav', { class: 'tabbar', 'aria-label': 'Principal' },
        tab('index.html', 'Inicio', 'M3 11l9-8 9 8M5 10v10h14V10', 'home'),
        tab('pages/services.html', 'Precios', 'M6 3a3 3 0 100 6 3 3 0 000-6zM6 15a3 3 0 100 6 3 3 0 000-6zM8.5 8L20 19M8.5 16L20 5', 'services'),
        tab('pages/booking.html', 'Reservar', 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5', 'booking'),
        tab('index.html#galeria', 'Fotos', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', 'gallery'),
        tab('index.html#ubicacion', 'Mapa', 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 8v4', 'map')));
    }
    if (footer) {
      footer.className = 'site-footer';
      const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      footer.append(el('div', { class: 'wrap site-footer__inner' },
        el('div', {}, el('strong', {}, config.business.name), el('p', {}, config.business.address)),
        el('dl', { class: 'hours' }, [1, 2, 3, 4, 5, 6, 0].flatMap((d) => [
          el('dt', {}, days[d]),
          el('dd', {}, config.hours[d] ? config.hours[d].join(' a ') : 'Cerrado')])),
        el('div', {},
          el('a', { href: root + 'pages/admin/login.html' }, 'Acceso del equipo'),
          config.business.isDemo && el('p', { class: 'muted' },
            'Demostración con datos ficticios. Las citas se guardan solo en este navegador.'))),
        el('p', { class: 'wrap credit' }, 'Diseño y desarrollo ',
          el('a', { href: 'https://gamezun.github.io/Gamez.web/', target: '_blank', rel: 'noopener' },
            'GMZ Digital Solutions')));
    }
    document.title = document.title.replace('%s', config.business.name);
    document.querySelectorAll('[data-business]').forEach((n) => {
      n.textContent = config.business[n.dataset.business];
    });
  }

  chrome();
  return { el, root, longDate, shortDate, relativeDate, format, money, barber, service, avatar,
           badge, toast, brand, picture, status };
})();
