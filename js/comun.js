/* ==========================================================
   Reservas · código compartido por los tres paneles
   ========================================================== */
const RV = {
  url: 'https://tdbnfxasuymihdxnwmbe.supabase.co',
  llave: 'sb_publishable_kDFQCqVMyiEhYq5FjprGgw_Jensk1Vd',
  pagoPro: 'https://buy.stripe.com/14A8wR4zadEYbGud0L18c08',
  precioPro: 249,
  limiteBasico: 50,
};

// Cada panel guarda su propia sesión (negocio, cliente y administrador no se mezclan)
function rvCliente(panel) {
  return window.supabase.createClient(RV.url, RV.llave, {
    auth: { storageKey: 'rv-sesion-' + panel, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
}

/* ---------- Iconos (dibujados a mano, trazo 1.8) ----------
   Todos salen de aquí: ICONOS.nombre. Para cambiarlos por otros,
   reemplaza el contenido de cada uno (viewBox 0 0 24 24). */
const ICONOS = {
  calendario: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  usuario: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  atras: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  adelante: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cerrar: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  mensaje: '<path d="M4.5 18.5 5.6 15A7.5 7.5 0 1 1 9 18.4Z"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
  enlace: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  copiar: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  compartir: '<path d="M12 15V4M8 7.5 12 3.8l4 3.7"/><path d="M7 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-1"/>',
  editar: '<path d="M14.5 5.5l4 4L9 19H5v-4z"/><path d="M12.5 7.5l4 4"/>',
  basura: '<path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7"/>',
  corona: '<path d="M4 8l4 3.5L12 5l4 6.5L20 8l-1.6 10H5.6z"/>',
  chispa: '<path d="M12 3.5 13.8 10 20.5 12l-6.7 2L12 20.5 10.2 14 3.5 12l6.7-2z"/>',
  enviar: '<path d="M4.5 12 20 4.5 15.5 20l-3.2-6.3z"/><path d="M12.3 13.7 20 4.5"/>',
  salir: '<path d="M14 4.5H7A1.5 1.5 0 0 0 5.5 6v12A1.5 1.5 0 0 0 7 19.5h7"/><path d="M11 12h9M16.5 8.5 20 12l-3.5 3.5"/>',
  bandeja: '<path d="M4 13.5 6.4 6A1.5 1.5 0 0 1 7.8 5h8.4a1.5 1.5 0 0 1 1.4 1l2.4 7.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  telefono: '<path d="M6.5 4h3l1.5 4-2 1.3a10 10 0 0 0 5.7 5.7L16 13l4 1.5v3a2 2 0 0 1-2.2 2A15.8 15.8 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4z"/>',
  negocio: '<path d="M4.5 9.5V19a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V9.5"/><path d="M3.5 9.5 5.5 4h13l2 5.5a2.6 2.6 0 0 1-5.1.6 2.6 2.6 0 0 1-5.1 0 2.6 2.6 0 0 1-5.1 0 2.6 2.6 0 0 1-1.7-.6z"/><path d="M10 20v-5h4v5"/>',
  grafica: '<path d="M4.5 19.5h15"/><rect x="6" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="6.5" width="3" height="10.5" rx="1"/><rect x="15" y="13" width="3" height="4" rx="1"/>',
  dinero: '<rect x="3.5" y="6.5" width="17" height="11" rx="2.5"/><circle cx="12" cy="12" r="2.4"/><path d="M7 9.5v5M17 9.5v5"/>',
  alerta: '<path d="M12 4.5 20.5 19h-17z"/><path d="M12 10v4M12 16.6v.1"/>',
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  persona_a: '<circle cx="9" cy="9" r="3"/><path d="M3.8 18.5c.7-2.8 2.8-4.3 5.2-4.3s4.5 1.5 5.2 4.3"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.5 14.4c2.3-.4 4.2.9 4.8 3.6"/>',
  // Giros
  tijeras: '<circle cx="6.5" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/><path d="M8.3 15.3 17 4.5M15.7 15.3 7 4.5"/>',
  unas: '<path d="M9 21v-8.5a3 3 0 0 1 6 0V21"/><path d="M10 12.5V8a2 2 0 0 1 4 0v4.5"/><path d="M10.5 6.5c.5-.8 2.5-.8 3 0"/>',
  diente: '<path d="M7.5 4.5c-2.5 0-3.5 2.3-3 4.8.4 2 1.3 3.2 1.7 5.7.4 2.6 1 5.5 2.3 5.5 1.4 0 1.5-3.8 3.5-3.8s2.1 3.8 3.5 3.8c1.3 0 1.9-2.9 2.3-5.5.4-2.5 1.3-3.7 1.7-5.7.5-2.5-.5-4.8-3-4.8-1.8 0-2.7 1-4.5 1s-2.7-1-4.5-1z"/>',
  salud: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  hoja: '<path d="M5 19c0-8 5-13.5 14-14 .2 9-5 14-12 14H5z"/><path d="M5 19 13 11"/>',
  pesa: '<path d="M3.5 9.5v5M6.5 7.5v9M17.5 7.5v9M20.5 9.5v5M6.5 12h11"/>',
  huella: '<ellipse cx="12" cy="16" rx="4" ry="3.5"/><circle cx="6" cy="10.5" r="1.8"/><circle cx="9.5" cy="6.5" r="1.8"/><circle cx="14.5" cy="6.5" r="1.8"/><circle cx="18" cy="10.5" r="1.8"/>',
  maquillaje: '<path d="M9 20v-6h6v6z"/><path d="M10 14V8.5L13.5 5v9"/>',
  camara: '<rect x="3.5" y="7" width="17" height="12.5" rx="2.5"/><path d="M8.5 7 10 4.5h4L15.5 7"/><circle cx="12" cy="13" r="3.4"/>',
};
function ico(nombre, tam = 22, grueso = 1.8) {
  return `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${grueso}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre] || ''}</svg>`;
}

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const correoValido = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s).trim());
const soloDigitos = (s) => String(s || '').replace(/\D/g, '');
function telWa(t) {
  let d = soloDigitos(t);
  if (d.length === 10) d = '52' + d;
  return d;
}
function linkWa(tel, texto) {
  const d = telWa(tel);
  return `https://wa.me/${d}?text=${encodeURIComponent(texto)}`;
}
const dinero = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

let toastT;
function aviso(texto, icono = 'check') {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.innerHTML = (icono ? ico(icono, 18, 2) : '') + `<span>${esc(texto)}</span>`;
  requestAnimationFrame(() => t.classList.add('ver'));
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('ver'), 2600);
}

// Mensajes de la base de datos en palabras normales
function errorTexto(e) {
  const m = String(e?.message || e || '');
  const mapa = {
    OCUPADO: 'Ese horario ya está ocupado. Elige otro.',
    CERRADO: 'Ese día el negocio está cerrado.',
    FUERA_DE_HORARIO: 'Esa hora está fuera del horario del negocio.',
    LIMITE_PLAN: 'Se llegó al límite de 50 reservas de este mes del plan Básico.',
    YA_PASO: 'Esa hora ya pasó. Elige otra.',
    MUY_LEJOS: 'Esa fecha está muy lejos. Elige una más cercana.',
    SIN_SESION: 'Tu sesión terminó. Vuelve a entrar.',
    SIN_PERMISO: 'Esta cuenta no tiene acceso.',
    SOLO_PRO: 'Esa opción es del plan Pro.',
    'Invalid login credentials': 'Correo o contraseña incorrectos.',
    'Email not confirmed': 'Primero confirma tu correo: te mandamos un enlace.',
    'Password should be at least': 'La contraseña debe tener al menos 6 caracteres.',
    'rate limit': 'Demasiados intentos. Espera un momento.',
    'Failed to fetch': 'Sin conexión. Revisa tu internet.',
  };
  for (const k in mapa) if (m.includes(k)) return mapa[k];
  return 'Algo salió mal. Intenta otra vez.';
}

// Botón con "cargando"
async function conCarga(btn, fn) {
  if (!btn || btn.dataset.ocupado) return;
  btn.dataset.ocupado = '1';
  const antes = btn.innerHTML;
  btn.style.minWidth = btn.offsetWidth + 'px';
  btn.innerHTML = '<i class="gira"></i>';
  try { return await fn(); }
  finally { btn.innerHTML = antes; delete btn.dataset.ocupado; btn.style.minWidth = ''; }
}

/* ---------- Pantallas con transición ---------- */
function Navegador(raiz) {
  let actual = null;
  return {
    get actual() { return actual; },
    ir(id, { atras = false, sube = false } = {}) {
      const nueva = document.getElementById(id);
      if (!nueva || nueva === actual) return;
      const vieja = actual;
      if (vieja) {
        vieja.classList.remove('activa', 'entra', 'entra-atras', 'sube');
        vieja.classList.add(atras ? 'sale-atras' : 'sale');
        setTimeout(() => vieja.classList.remove('sale', 'sale-atras'), 320);
      }
      nueva.classList.remove('sale', 'sale-atras', 'entra', 'entra-atras', 'sube');
      void nueva.offsetWidth;
      nueva.classList.add('activa', sube ? 'sube' : atras ? 'entra-atras' : 'entra');
      nueva.scrollTop = 0;
      actual = nueva;
      const f = nueva.querySelector('[autofocus]');
      if (f && matchMedia('(pointer:fine)').matches) setTimeout(() => f.focus({ preventScroll: true }), 380);
      else if (f) setTimeout(() => f.focus({ preventScroll: true }), 420);
    },
  };
}

/* ---------- Hojas ---------- */
function abrirHoja({ titulo = '', cuerpo = '', pie = '', clase = '', alCerrar } = {}) {
  const capa = document.createElement('div');
  capa.className = 'capa';
  capa.innerHTML = `<div class="fondo"></div><div class="hoja ${clase}" role="dialog" aria-modal="true">
    <div class="hoja-asa"></div>
    <div class="hoja-top"><h2 class="t-md">${titulo}</h2><button class="ico-btn" data-cerrar aria-label="Cerrar">${ico('cerrar')}</button></div>
    <div class="hoja-cuerpo">${cuerpo}</div>${pie ? `<div class="hoja-pie">${pie}</div>` : ''}</div>`;
  document.body.appendChild(capa);
  document.body.style.overflow = 'hidden';
  const hoja = capa.querySelector('.hoja');
  let cerrada = false;
  const cerrar = () => {
    if (cerrada) return; cerrada = true;
    capa.classList.add('cerrando');
    capa.classList.remove('abierta');
    setTimeout(() => { capa.remove(); if (!$('.capa')) document.body.style.overflow = ''; alCerrar && alCerrar(); }, 300);
    document.removeEventListener('keydown', tecla);
  };
  const tecla = (e) => { if (e.key === 'Escape' && capa === $$('.capa').pop()) cerrar(); };
  document.addEventListener('keydown', tecla);
  capa.querySelector('.fondo').onclick = cerrar;
  capa.querySelector('[data-cerrar]').onclick = cerrar;
  // Deslizar hacia abajo desde el asa o el título cierra
  let y0 = null, dy = 0;
  const top = capa.querySelector('.hoja-top'), asa = capa.querySelector('.hoja-asa');
  [top, asa].forEach((el) => {
    el.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dy = 0; hoja.style.transition = 'none'; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); hoja.style.transform = `translateY(${dy}px)`; }, { passive: true });
    el.addEventListener('touchend', () => { hoja.style.transition = ''; hoja.style.transform = ''; if (dy > 90) cerrar(); y0 = null; }, { passive: true });
  });
  requestAnimationFrame(() => requestAnimationFrame(() => capa.classList.add('abierta')));
  return { capa, hoja, cuerpo: capa.querySelector('.hoja-cuerpo'), pie: capa.querySelector('.hoja-pie'), cerrar };
}

function confirmar(texto, { si = 'Sí', no = 'No', peligro = false, detalle = '' } = {}) {
  return new Promise((res) => {
    let r = false;
    const h = abrirHoja({
      titulo: esc(texto),
      cuerpo: detalle ? `<p class="t-sub">${esc(detalle)}</p>` : '',
      pie: `<button class="btn blanco" data-no>${esc(no)}</button><button class="btn ${peligro ? 'tinta' : 'azul'}" data-si>${esc(si)}</button>`,
      alCerrar: () => res(r),
    });
    h.pie.querySelector('[data-no]').onclick = () => h.cerrar();
    h.pie.querySelector('[data-si]').onclick = () => { r = true; h.cerrar(); };
  });
}

/* ---------- Fechas y zona horaria ---------- */
const ZONA = 'America/Mexico_City';
const DIAS_CORTOS = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SÁ'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Partes de una fecha en la zona del negocio
function partes(fecha, zona = ZONA) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' });
  const o = {};
  for (const p of f.formatToParts(fecha)) o[p.type] = p.value;
  const dow = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday];
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, dow, ymd: `${o.year}-${o.month}-${o.day}` };
}
// Hora de pared en la zona -> Date real
function enZona(ymd, hhmm, zona = ZONA) {
  const [y, m, d] = ymd.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  let t = Date.UTC(y, m - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const p = partes(new Date(t), zona);
    const visto = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi);
    t += Date.UTC(y, m - 1, d, h, mi) - visto;
  }
  return new Date(t);
}
function sumarDias(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d + n));
  return f.toISOString().slice(0, 10);
}
function dowDe(ymd) { const [y, m, d] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
function hoyYmd(zona = ZONA) { return partes(new Date(), zona).ymd; }
function hora(fecha, zona = ZONA) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(fecha));
}
function hora12(fecha, zona = ZONA) {
  const p = partes(new Date(fecha), zona);
  const h = p.h % 12 || 12;
  return `${h}:${String(p.mi).padStart(2, '0')} ${p.h < 12 ? 'a. m.' : 'p. m.'}`;
}
function fechaLarga(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${DIAS[dowDe(ymd)]} ${d} de ${MESES[m - 1]}`;
}
function fechaCorta(ymd) {
  const [, m, d] = ymd.split('-').map(Number);
  return `${d} ${MESES[m - 1].slice(0, 3)}`;
}
function nombreDia(ymd, zona = ZONA) {
  const hoy = hoyYmd(zona);
  if (ymd === hoy) return 'Hoy';
  if (ymd === sumarDias(hoy, 1)) return 'Mañana';
  if (ymd === sumarDias(hoy, -1)) return 'Ayer';
  const f = fechaLarga(ymd);
  return f.charAt(0).toUpperCase() + f.slice(1);
}
const aMin = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };
const deMin = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

/* ---------- Disponibilidad ----------
   neg: { duracion, capacidad, horario, zona }
   ocupados: [{inicio, fin}] (fechas ISO)
   Devuelve los espacios de un día con cuántos lugares quedan. */
function espaciosDelDia(neg, ymd, ocupados = [], { incluirLlenos = false } = {}) {
  const zona = neg.zona || ZONA;
  const dia = neg.horario?.[dowDe(ymd)];
  if (!dia || !dia.on) return [];
  const a = aMin(dia.a), b = aMin(dia.b), dur = neg.duracion;
  const ahora = Date.now();
  const occ = ocupados.map((o) => [new Date(o.inicio).getTime(), new Date(o.fin).getTime()]);
  const lista = [];
  for (let t = a; t + dur <= b; t += dur) {
    const ini = enZona(ymd, deMin(t), zona).getTime();
    const fin = ini + dur * 60000;
    if (ini < ahora + 5 * 60000) continue;
    const usados = occ.filter(([i, f]) => i < fin && f > ini).length;
    const libres = neg.capacidad - usados;
    if (libres > 0 || incluirLlenos) lista.push({ ymd, ini: new Date(ini), fin: new Date(fin), libres, desde: deMin(t), hasta: deMin(t + dur) });
  }
  return lista;
}

const GIROS = [
  { id: 'Barbería', ico: 'tijeras', dur: 30 },
  { id: 'Uñas', ico: 'unas', dur: 90 },
  { id: 'Salón de belleza', ico: 'maquillaje', dur: 60 },
  { id: 'Consultorio', ico: 'salud', dur: 30 },
  { id: 'Dentista', ico: 'diente', dur: 45 },
  { id: 'Spa y masajes', ico: 'hoja', dur: 60 },
  { id: 'Entrenador', ico: 'pesa', dur: 60 },
  { id: 'Veterinaria', ico: 'huella', dur: 30 },
  { id: 'Fotografía', ico: 'camara', dur: 60 },
];
function giroIcono(giro) { return (GIROS.find((g) => g.id === giro) || { ico: 'negocio' }).ico; }
function duracionTexto(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : h === 1 ? '1 hora' : `${h} horas`;
}

// Registro / entrada con un solo flujo: entra, y si no existe, crea la cuenta
async function entrarOCrear(sb, correo, clave, datos = {}) {
  const r1 = await sb.auth.signInWithPassword({ email: correo, password: clave });
  if (!r1.error) return { sesion: r1.data.session, nuevo: false };
  if (/Email not confirmed/i.test(r1.error.message)) return { sesion: null, confirmar: true, nuevo: false };
  if (!/Invalid login credentials/i.test(r1.error.message)) throw r1.error;
  const r2 = await sb.auth.signUp({ email: correo, password: clave, options: { data: datos, emailRedirectTo: location.href.split('#')[0].split('?')[0] + location.search } });
  if (r2.error) throw r2.error;
  if (r2.data.user && (r2.data.user.identities || []).length === 0) throw new Error('Invalid login credentials');
  if (!r2.data.session) return { sesion: null, confirmar: true, nuevo: true };
  return { sesion: r2.data.session, nuevo: true };
}

// Pone los iconos en los elementos con data-ico (data-t = tamaño, data-g = grosor)
function pintarIconos(raiz = document) {
  $$('[data-ico]', raiz).forEach((el) => {
    if (el.dataset.icoListo) return;
    el.insertAdjacentHTML('afterbegin', ico(el.dataset.ico, +(el.dataset.t || 22), +(el.dataset.g || 1.8)));
    el.dataset.icoListo = '1';
  });
}

// Pantalla "Revisa tu correo": volver a intentar entrar (por si el enlace del correo no abre) y reenviar
function pantallaConfirmar(sb, { correo, clave, alEntrar }) {
  const reintentar = $('#b-ya-confirme'), reenviar = $('#b-reenviar'), err = $('#err-confirma');
  reintentar.onclick = () => conCarga(reintentar, async () => {
    const r = await sb.auth.signInWithPassword({ email: correo(), password: clave() });
    if (r.error) { err.textContent = /not confirmed/i.test(r.error.message) ? 'Todavía no se confirma. Abre el enlace del correo.' : errorTexto(r.error); return; }
    err.textContent = '';
    await alEntrar(r.data.session);
  });
  reenviar.onclick = () => conCarga(reenviar, async () => {
    const r = await sb.auth.resend({ type: 'signup', email: correo(), options: { emailRedirectTo: location.href.split('#')[0] } });
    err.textContent = r.error ? errorTexto(r.error) : '';
    if (!r.error) aviso('Te mandamos otro correo', 'mensaje');
  });
  // Al regresar de abrir el correo, intenta entrar solo
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && document.getElementById('p-confirma')?.classList.contains('activa') && clave()) reintentar.click();
  });
}
