// Ejecutar: node tests/availability.test.js  (sin dependencias)
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

global.window = global;
let store = {};
window.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
window.addEventListener = () => {};
for (const file of ['config', 'availability', 'data', 'whatsapp']) {
  (0, eval)(fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8'));
}
const { config, availability: A, data, whatsapp } = GMZ;
GMZ.ui = { longDate: (d) => d };

const at = { date: '2030-01-07', minutes: 0 };   // lunes
const [diego, marco] = config.barbers;
const date = '2030-01-07';
const query = (barber, appointments = [], blocks = [], minutes = 40) =>
  A.barberSlots({ config, barber, date, minutes, appointments, blocks, at }).map(A.toTime);
const appt = (barberId, start, minutes, status = 'confirmada') =>
  ({ barberId, date, start: A.toMinutes(start), minutes, status });

let count = 0;
const test = async (name, fn) => { await fn(); count++; console.log('ok', name); };

(async () => {
  await test('una cita de 40 min libera el horario a los 40 min, no a la hora', () => {
    const slots = query(diego, [appt('diego', '10:00', 40)]);
    assert.ok(slots.includes('10:40'));
    assert.ok(!slots.includes('10:00') && !slots.includes('10:20'));
  });
  await test('la cita de un barbero no bloquea a otro', () => {
    assert.ok(query(marco, [appt('diego', '10:00', 60)]).includes('10:00'));
  });
  await test('pendiente ocupa; rechazada y cancelada liberan', () => {
    assert.ok(!query(diego, [appt('diego', '10:00', 40, 'pendiente')]).includes('10:00'));
    for (const s of ['rechazada', 'cancelada']) {
      assert.ok(query(diego, [appt('diego', '10:00', 40, s)]).includes('10:00'));
    }
  });
  await test('respeta comida, cierre, descanso y bloqueos', () => {
    assert.ok(!query(diego).includes('14:00'));
    assert.ok(!query(diego, [], [], 60).includes('13:20'));
    assert.strictEqual(query(diego, [], [], 60).at(-1), '19:00');
    assert.deepStrictEqual(A.barberSlots({ config, barber: marco, date: '2030-01-08', minutes: 40,
      appointments: [], blocks: [], at }), []);
    const blocks = [{ barberId: 'diego', date, start: 600, end: 720 }];
    assert.strictEqual(query(diego, [], blocks)[0], '12:00');
  });
  await test('respeta anticipación mínima y horizonte', () => {
    const slots = A.barberSlots({ config, barber: diego, date, minutes: 40, appointments: [], blocks: [],
      at: { date, minutes: 700 } });
    assert.ok(slots[0] >= 730);
    assert.deepStrictEqual(A.barberSlots({ config, barber: diego, date: '2030-03-04', minutes: 40,
      appointments: [], blocks: [], at }), []);
  });
  await test('normaliza teléfonos', () => {
    assert.strictEqual(whatsapp.normalizePhone('55 1234 5678'), '525512345678');
    assert.strictEqual(whatsapp.normalizePhone('+52 55 1234 5678'), '525512345678');
    assert.strictEqual(whatsapp.normalizePhone('123'), '');
  });
  await test('los datos de ejemplo no se traslapan', async () => {
    const { appointments } = await data.getSnapshot();
    assert.ok(appointments.length > 10);
    for (const a of appointments) {
      for (const b of appointments) {
        if (a === b || a.barberId !== b.barberId || a.date !== b.date) continue;
        assert.ok(a.start + a.minutes <= b.start || b.start + b.minutes <= a.start);
      }
    }
  });
  await test('impide duplicados y reparte "cualquier barbero"', async () => {
    const day = A.addDays(A.now(config.business.timeZone).date, 14);
    const free = A.slots({ config, barberId: 'any', date: day, minutes: 40, ...(await data.getSnapshot()) });
    const slot = free.find((s) => s.barberIds.length > 1);
    const request = { serviceId: 'corte', date: day, start: slot.start, name: 'Prueba', phone: '5512345678' };
    const taken = new Set();
    for (let i = 0; i < slot.barberIds.length; i++) {
      taken.add((await data.createAppointment({ ...request, barberId: 'any' })).barberId);
    }
    assert.strictEqual(taken.size, slot.barberIds.length);
    await assert.rejects(data.createAppointment({ ...request, barberId: 'any' }), /ocupar/);
  });
  await test('valida transiciones y bloqueos encima de citas', async () => {
    const a = (await data.getSnapshot()).appointments.find((x) => x.status === 'pendiente');
    await data.setStatus(a.id, 'rechazada');
    await assert.rejects(data.setStatus(a.id, 'confirmada'));
    const b = (await data.getSnapshot()).appointments.find((x) => x.status === 'confirmada');
    await assert.rejects(data.addBlock({ barberId: b.barberId, date: b.date, start: b.start, end: b.start + 20 }), /Ya hay/);
  });
  console.log(`${count} pruebas correctas`);
})().catch((e) => { console.error(e); process.exit(1); });
