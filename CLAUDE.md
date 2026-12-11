# Notas para Claude (Reservas)

App de reservas de citas, **independiente de VendoPlus** (otro repositorio, otro Supabase).
No uses el Supabase de VendoPlus ni su repositorio para esta app.

## Páginas (sitio estático, sin compilar)
- `index.html` + `js/negocio.js` + `css/negocio.css`: **panel del negocio**. Bienvenida
  ("Hola, bienvenido…" + Comenzar), correo, contraseña (entra o crea la cuenta en el mismo paso,
  `entrarOCrear`), y preguntas: nombre, giro, duración de la cita, días y horario, citas a la vez,
  WhatsApp. Luego la app: tira de días arriba, barrita de ocupación y las reservas abajo.
  Barra de abajo: Agenda, Por aceptar, (+) agregar a mano, Plan, Ajustes.
- `reservar.html?n=<slug>` + `js/cliente.js` + `js/asistente.js` + `css/cliente.css`: **cliente**.
  Primera vez: nombre, WhatsApp, correo, contraseña. Después: "Hola de nuevo, <nombre>" y
  "Toca para agendar tu cita" → panel con días + horarios (estilo lista "10:00 – 10:30") y el
  asistente al lado (en celular, pestañas). Al guardar: "Enviar por WhatsApp para completar tu reserva" (manual, wa.me).
- `admin.html` + `js/admin.js` + `css/admin.css`: **panel del dueño de la app**: negocios, Pro,
  vencimientos, ingresos (tabla `pagos`), y cambiar plan a mano.
- `js/comun.js`: llaves de Supabase, iconos (`ICONOS`), fechas con zona `America/Mexico_City`,
  disponibilidad (`espaciosDelDia`), hojas, pantallas y avisos. `css/base.css`: sistema visual.
- Cada panel guarda su sesión aparte (`storageKey` `rv-sesion-negocio|cliente|admin`).

## Diseño
- Letra **VPInter** (copiada de VendoPlus, en `fuentes/`), mismos tamaños y pesos: títulos 25–34/800
  con letter-spacing negativo, botones 15/600, etiquetas 12.5/700. Blanco, grises y azul `#1A73E8`
  solo en lo principal. **Sin emojis ni dibujos**: iconos propios en `ICONOS` (37).
- Animaciones: `cubic-bezier(.22,1,.36,1)`, pantallas entran de lado, elementos suben uno tras otro
  (`.e` con `--i`), hojas suben desde abajo. Respeta "menos movimiento".

## Supabase (proyecto `tdbnfxasuymihdxnwmbe`)
- Tablas: `negocios`, `clientes`, `reservas`, `pagos`, `admins`, `config_privada` (sin acceso público).
- TODO lo que escribe reservas va por funciones que revisan horario, cupo (`capacidad`) y el límite
  del plan con candado (`pg_advisory_xact_lock`): `reservar`, `negocio_agregar`, `negocio_modificar`,
  `cliente_cancelar`… Así nunca se enciman horarios. El cliente solo ve horas ocupadas (`ocupados`), sin nombres.
- El dueño del negocio NO puede cambiarse el plan (permisos por columna). Estilos de IA ≠ clásico solo con Pro.
- Admin: agregar su usuario a `admins` (`insert into public.admins (usuario) select id from auth.users where email = '…'`).

## Planes y Stripe
- Básico gratis: 50 reservas al mes. Pro $249 MXN/mes: ilimitadas + estilos del asistente.
- Producto Stripe "Reservas Pro" (`prod_VnB6HAdBtS9tpO`), link de pago en `RV.pagoPro`
  (se le pasa `client_reference_id` = id del negocio). Es aparte del producto de VendoPlus.
- Webhook → función `stripe-reservas` (`supabase/functions/stripe-reservas`): solo procesa eventos
  de este producto (metadata `app=reservas`), activa/renueva Pro y guarda cada pago en `pagos`.
  El secreto del webhook está en `config_privada`, no en el código.

## Asistente (`js/asistente.js`)
- No usa un modelo externo: entiende fechas y horas en español ("mañana a las 5", "el viernes en la
  tarde", "lo antes posible") y responde SOLO con datos de la app. Si preguntan precios, dirección,
  etc. dice que no tiene ese dato y ofrece WhatsApp. Estilos: clásico, amigable, formal, breve.
