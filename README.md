# GMZ Barber Booking

Sistema de reservaciones para barberías. Esta entrega es una **demostración frontend**: HTML, CSS y JavaScript sin frameworks ni compilación.

> **No hay base de datos ni autenticación real.** Las citas se guardan en `localStorage`: cada navegador tiene su propia agenda, y una cita hecha en el celular del cliente no aparece en el del barbero. Sirve para mostrar el producto, no para operar una barbería.

## Cómo ejecutarlo

Abre `index.html` con doble clic, o levanta un servidor local (recomendado):

```bash
python3 -m http.server 8000
# http://localhost:8000
```

Panel del equipo: enlace «Acceso del equipo» en el pie de página.

| Usuario | PIN de demostración |
|---|---|
| Administrador | 0000 |
| Diego | 1111 |
| Marco | 2222 |
| Iván | 3333 |

## Guion para presentar (5 minutos)

Haz todo en el mismo navegador. Antes de empezar, entra como administrador y pulsa **Restaurar datos de ejemplo**.

1. En la portada, muestra los próximos horarios libres de cada barbero.
2. Reserva un «Corte y barba» con «Cualquier barbero». Usa **tu propio número** para que el WhatsApp llegue a ti.
3. Entra al panel: la solicitud aparece como pendiente.
4. Pulsa **Confirmar cita**: se abre WhatsApp con el mensaje listo.
5. En el calendario, muestra que cada cita ocupa su duración real y bloquea un horario.

## Personalizar para otra barbería

| Qué | Dónde |
|---|---|
| Nombre, textos, dirección, WhatsApp, zona horaria, moneda | `js/config.js` → `business` |
| Servicios, precios, duraciones | `js/config.js` → `services` |
| Barberos, descansos, comida | `js/config.js` → `barbers` |
| Horario de apertura y reglas de reserva | `js/config.js` → `hours`, `booking` |
| Colores | variables `:root` en `css/global.css` |
| Fotos, tipos de corte, galería y mapa | `js/config.js` (ver `assets/images/README.md`) |
| Logotipo e icono | `assets/logo/`, `assets/icons/` |

El nombre «Filo Norte», los barberos, los precios y la dirección son ficticios. Cambia `business.id` por cada cliente.

## Reglas de disponibilidad

- Cada barbero tiene su agenda; una cita no afecta a los demás.
- Una cita ocupa exactamente la duración del servicio.
- Las citas pendientes y confirmadas ocupan horario; las rechazadas y canceladas lo liberan.
- Se ofrecen inicios cada 20 minutos y también al terminar cada cita o bloqueo.
- «Cualquier barbero» asigna al que tenga menos tiempo ocupado ese día.
- Antes de guardar se vuelve a comprobar que el horario siga libre.

## Estructura

```
index.html, pages/      Sitio público y panel (pages/admin/)
css/                    global, home, services, booking, admin
js/config.js            Datos de cada barbería
js/availability.js      Reglas de horarios (sin DOM ni almacenamiento)
js/data.js              Única puerta al almacenamiento
js/booking.js           Flujo de reservación
js/calendar.js          Regla visual del día
js/admin.js             Panel
js/whatsapp.js          Enlaces wa.me y mensajes
js/ui.js, js/site.js    Piezas compartidas; inicio, servicios y confirmación
tests/                  node tests/availability.test.js
assets/                 Logo, icono, ilustraciones provisionales y tipografías Fraunces y DM Sans (licencias OFL incluidas)
```

## Siguiente etapa: Supabase

1. Tablas `businesses`, `barbers`, `services`, `appointments`, `blocks`, todas con `business_id`.
2. Impedir duplicados **en la base**: restricción de exclusión (`btree_gist`) por barbero y rango de tiempo para citas activas. La comprobación del navegador no basta con clientes simultáneos.
3. Supabase Auth y políticas RLS: cada barbero ve solo sus citas; el administrador, las de su barbería.
4. El público consulta horarios libres mediante una función que no exponga nombres ni teléfonos.
5. Reescribir `js/data.js` con la misma interfaz (`getSnapshot`, `createAppointment`, `setStatus`, `addBlock`, `removeBlock`) y separar la versión pública de la del panel.

## Pendiente antes de vender como producto en operación

- Todo lo de la sección anterior.
- Aviso de privacidad (se recaban nombre y teléfono).
- Límite de solicitudes para evitar reservas falsas.
- Número real de WhatsApp en `business.whatsapp`. Vacío, WhatsApp pide elegir el contacto.
