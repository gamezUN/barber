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

  function chrome() {
    const page = document.body.dataset.page;
    const header = document.querySelector('[data-header]');
    const footer = document.querySelector('[data-footer]');
    const navLink = (href, label, id) =>
      el('a', { href: root + href, 'aria-current': page === id ? 'page' : false }, label);

    if (header) {
      header.className = 'site-header';
      const links = el('div', { class: 'nav__links', id: 'menu' },
        navLink('pages/services.html', 'Servicios', 'services'),
        navLink('index.html#cortes', 'Cortes'),
        navLink('index.html#barberos', 'Barberos'),
        navLink('index.html#galeria', 'Galería'),
        navLink('index.html#ubicacion', 'Ubicación'));
      const toggle = el('button', { type: 'button', class: 'nav__toggle', 'aria-controls': 'menu',
        'aria-expanded': 'false' }, 'Menú');
      const setOpen = (open) => {
        links.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
      };
      toggle.addEventListener('click', () => setOpen(!links.classList.contains('is-open')));
      links.addEventListener('click', () => setOpen(false));
      header.append(el('div', { class: 'wrap site-header__inner' },
        brand(root + 'index.html'),
        el('nav', { 'aria-label': 'Principal' },
          links, toggle,
          el('a', { class: 'btn btn--small', href: root + 'pages/booking.html' }, 'Reservar'))));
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
            'Demostración con datos ficticios. Las citas se guardan solo en este navegador.'))));
    }
    document.title = document.title.replace('%s', config.business.name);
    document.querySelectorAll('[data-business]').forEach((n) => {
      n.textContent = config.business[n.dataset.business];
    });
  }

  chrome();
  return { el, root, longDate, shortDate, relativeDate, format, money, barber, service, avatar,
           badge, toast, brand, picture };
})();
