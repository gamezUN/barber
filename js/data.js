/* Capa de datos. Las páginas SOLO usan GMZ.data (todo devuelve promesas).
   Hoy guarda en localStorage (demostración, un solo navegador). Para Supabase se
   reescribe este archivo conservando la misma interfaz. */
window.GMZ = window.GMZ || {};

GMZ.data = (function () {
  const config = GMZ.config;
  const A = GMZ.availability;
  const KEY = 'gmz-barber:' + config.business.id;
  const TRANSITIONS = {
    pendiente: ['confirmada', 'rechazada', 'cancelada'],
    confirmada: ['cancelada'],
    rechazada: [],
    cancelada: []
  };
  let memory = null;       // Respaldo si el navegador no permite almacenamiento
  let persistent = true;

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const serviceById = (id) => config.services.find((s) => s.id === id);
  const barberById = (id) => config.barbers.find((b) => b.id === id);
  const fail = (message) => { throw new Error(message); };

  function load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { persistent = false; }
    if (memory) return memory;
    const db = seed();
    save(db);
    return db;
  }

  function save(db) {
    memory = db;
    try { window.localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { persistent = false; }
  }

  // Citas ficticias en los próximos días abiertos, acomodadas sin traslapes.
  function seed() {
    const db = { appointments: [], blocks: [] };
    const names = ['Luis (demo)', 'Andrés (demo)', 'Sofía (demo)', 'Raúl (demo)',
      'Emilio (demo)', 'Tomás (demo)', 'Bruno (demo)', 'Héctor (demo)'];
    const today = A.now(config.business.timeZone);
    let date = today.date, openDays = 0, n = 0;
    for (let i = 0; i < 10 && openDays < 4; i++, date = A.addDays(date, 1)) {
      if (!config.hours[A.weekday(date)]) continue;
      openDays++;
      config.barbers.forEach((barber, bi) => {
        const work = A.shift(config, barber, date);
        if (!work) return;
        [30, 130, 240, 400, 470].forEach((offset, k) => {
          if ((k + bi + openDays) % 4 === 0) return;
          const service = config.services[n % config.services.length];
          const start = work.start + offset + bi * 20;
          const end = start + service.minutes;
          if (end > work.end || A.overlaps(start, end, A.busy(barber, date, db.appointments, []))) return;
          db.appointments.push(record({
            barberId: barber.id, service, date, start,
            name: names[n % names.length], phone: config.business.countryCode + '55000000' + String(10 + (n % 80)),
            status: (n % 4 === 1) ? 'pendiente' : 'confirmada'
          }));
          n++;
        });
      });
    }
    return db;
  }

  function record({ barberId, service, date, start, name, phone, status }) {
    return {
      id: uid(), barberId, serviceId: service.id, serviceName: service.name,
      price: service.price, minutes: service.minutes, date, start,
      customerName: name, customerPhone: phone, status, createdAt: new Date().toISOString()
    };
  }

  const byTime = (a, b) => a.date.localeCompare(b.date) || a.start - b.start;

  return {
    isPersistent: () => { load(); return persistent; },

    async getSnapshot() {
      const db = load();
      return { appointments: [...db.appointments].sort(byTime), blocks: [...db.blocks] };
    },

    async getAppointment(id) {
      return load().appointments.find((a) => a.id === id) || null;
    },

    async createAppointment({ serviceId, barberId, date, start, name, phone }) {
      const db = load();   // Se relee justo antes de guardar para evitar duplicados
      const service = serviceById(serviceId) || fail('Elige un servicio.');
      const cleanName = String(name || '').trim().slice(0, 60);
      const cleanPhone = GMZ.whatsapp.normalizePhone(phone);
      if (cleanName.length < 2) fail('Escribe tu nombre.');
      if (!cleanPhone) fail('Escribe tu WhatsApp a 10 dígitos.');

      const slot = A.slots({ config, barberId, date, minutes: service.minutes,
                             appointments: db.appointments, blocks: db.blocks })
        .find((s) => s.start === start);
      if (!slot) fail('Ese horario se acaba de ocupar. Elige otro.');

      const appointment = record({
        barberId: barberId === 'any' ? A.leastBusy(slot.barberIds, date, db.appointments) : barberId,
        service, date, start, name: cleanName, phone: cleanPhone, status: 'pendiente'
      });
      db.appointments.push(appointment);
      save(db);
      return appointment;
    },

    async setStatus(id, status) {
      const db = load();
      const item = db.appointments.find((a) => a.id === id) || fail('La cita ya no existe.');
      if (!TRANSITIONS[item.status].includes(status)) {
        fail(`Una cita ${item.status} no puede pasar a ${status}.`);
      }
      item.status = status;
      save(db);
      return item;
    },

    async addBlock({ barberId, date, start, end, reason }) {
      const db = load();
      const barber = barberById(barberId) || fail('Elige un barbero.');
      if (!date) fail('Elige una fecha.');
      if (!(end > start)) fail('La hora final debe ser posterior a la inicial.');
      const work = A.shift(config, barber, date) || fail('Ese barbero no trabaja ese día.');
      if (start < work.start || end > work.end) fail('El bloqueo debe quedar dentro del horario de apertura.');
      const taken = A.busy(barber, date, db.appointments, db.blocks).filter((b) => b.type !== 'comida');
      if (A.overlaps(start, end, taken)) fail('Ya hay una cita o un bloqueo en ese horario.');
      const block = { id: uid(), barberId, date, start, end, reason: String(reason || '').trim().slice(0, 60) };
      db.blocks.push(block);
      save(db);
      return block;
    },

    async removeBlock(id) {
      const db = load();
      db.blocks = db.blocks.filter((b) => b.id !== id);
      save(db);
    },

    async reset() { save(seed()); },

    // Avisa cuando otra pestaña cambia la agenda.
    subscribe(callback) {
      window.addEventListener('storage', (e) => { if (e.key === KEY) callback(); });
    }
  };
})();
