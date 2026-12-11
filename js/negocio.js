/* ==========================================================
   Panel del negocio
   ========================================================== */
const sb = rvCliente('negocio');
const nav = Navegador($('#pantallas'));
const S = {
  sesion: null, neg: null, reservas: [], dia: null, vista: 'agenda', uso: null, canal: null,
  cfg: { nombre: '', giro: '', duracion: 30, dias: [1, 2, 3, 4, 5, 6], abre: '09:00', cierra: '19:00', capacidad: 1, whatsapp: '' },
};
const zona = () => S.neg?.zona || ZONA;
const ORIGEN = { app: 'App', ia: 'Asistente', whatsapp: 'WhatsApp', presencial: 'En persona', telefono: 'Teléfono' };
const ORIGEN_ICO = { app: 'calendario', ia: 'chispa', whatsapp: 'mensaje', presencial: 'usuario', telefono: 'telefono' };
const ESTADO = { pendiente: ['Por aceptar', 'warn'], confirmada: ['Confirmada', 'ok'], cancelada: ['Cancelada', 'bad'], completada: ['Atendida', ''] };

pintarIconos();

/* ---------------- Arranque ---------------- */
(async function inicio() {
  const { data } = await sb.auth.getSession();
  S.sesion = data.session;
  if (S.sesion) {
    await cargarNegocio();
    if (S.neg) await abrirApp(true);
    else nav.ir('p-nombre', { sube: true });
  } else {
    mostrarHola();
  }
  $('#carga').classList.add('fuera');
})();

sb.auth.onAuthStateChange((ev, sesion) => {
  S.sesion = sesion;
  if (ev === 'SIGNED_OUT') { S.neg = null; mostrarHola(); }
});

function mostrarHola() {
  nav.ir('p-hola', { sube: true });
  const h = $('#hola');
  h.classList.remove('lista'); void h.offsetWidth;
  setTimeout(() => h.classList.add('lista'), 60);
}

async function cargarNegocio() {
  const { data } = await sb.from('negocios').select('*').eq('dueno', S.sesion.user.id).maybeSingle();
  S.neg = data;
}

/* ---------------- Navegación de pasos ---------------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b) nav.ir(b.dataset.ir, { atras: b.hasAttribute('data-atras') });
});
$('#b-comenzar').onclick = () => nav.ir('p-correo');

const pasos = {
  'p-correo': async () => {
    const c = $('#i-correo').value.trim();
    if (!correoValido(c)) return error('correo', 'Escribe un correo válido.');
    error('correo', '');
    nav.ir('p-clave');
  },
  'p-clave': async (btn) => {
    const c = $('#i-correo').value.trim(), k = $('#i-clave').value;
    if (k.length < 6) return error('clave', 'Mínimo 6 caracteres.');
    error('clave', '');
    await conCarga(btn, async () => {
      try {
        const r = await entrarOCrear(sb, c, k, { panel: 'negocio' });
        if (r.confirmar) return nav.ir('p-confirma');
        S.sesion = r.sesion;
        await cargarNegocio();
        if (S.neg) await abrirApp();
        else nav.ir('p-nombre');
      } catch (e) { error('clave', errorTexto(e)); }
    });
  },
  'p-nombre': async () => {
    const n = $('#i-nombre').value.trim();
    if (!n) return error('nombre', 'Escribe el nombre de tu negocio.');
    error('nombre', '');
    S.cfg.nombre = n;
    nav.ir('p-giro');
  },
  'p-giro': async () => {
    const otro = $('#giros .opcion.otro.on');
    const g = otro ? $('#i-giro').value.trim() : S.cfg.giro;
    if (!g) return error('giro', otro ? 'Escribe tu giro.' : 'Elige una opción.');
    error('giro', '');
    S.cfg.giro = g;
    pintarDuraciones();
    nav.ir('p-duracion');
  },
  'p-duracion': async () => nav.ir('p-horario'),
  'p-horario': async () => {
    if (!S.cfg.dias.length) return error('horario', 'Elige al menos un día.');
    S.cfg.abre = $('#i-abre').value; S.cfg.cierra = $('#i-cierra').value;
    if (aMin(S.cfg.cierra) - aMin(S.cfg.abre) < S.cfg.duracion) return error('horario', 'La hora de cierre debe ser después de la de apertura.');
    error('horario', '');
    nav.ir('p-capacidad');
  },
  'p-capacidad': async () => nav.ir('p-whats'),
  'p-whats': async (btn) => {
    const w = soloDigitos($('#i-whats').value);
    if (w.length < 10) return error('whats', 'Escribe tu número a 10 dígitos.');
    error('whats', '');
    S.cfg.whatsapp = w;
    await conCarga(btn, crearNegocio);
  },
};
$$('form[data-paso]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = f.closest('.pantalla').id;
  pasos[id] && pasos[id](f.querySelector('.paso-pie .btn'));
}));
pantallaConfirmar(sb, {
  correo: () => $('#i-correo').value.trim(), clave: () => $('#i-clave').value,
  alEntrar: async (sesion) => { S.sesion = sesion; await cargarNegocio(); if (S.neg) await abrirApp(); else nav.ir('p-nombre'); },
});
function error(c, t) {
  const el = $('#err-' + c); if (el) el.textContent = t;
  const i = $('#i-' + c); if (i) i.classList.toggle('error', !!t);
}

/* Giros */
$('#giros').innerHTML = GIROS.map((g) => `<button type="button" class="opcion" data-giro="${esc(g.id)}"><span class="oi">${ico(g.ico)}</span>${esc(g.id)}</button>`).join('')
  + `<button type="button" class="opcion otro" data-giro=""><span class="oi">${ico('editar')}</span>Otro, lo escribo</button>`;
$('#giros').onclick = (e) => {
  const b = e.target.closest('.opcion'); if (!b) return;
  $$('#giros .opcion').forEach((x) => x.classList.toggle('on', x === b));
  const otro = b.classList.contains('otro');
  $('#otro-giro').hidden = !otro;
  if (otro) setTimeout(() => $('#i-giro').focus(), 50);
  else { S.cfg.giro = b.dataset.giro; S.cfg.duracion = (GIROS.find((g) => g.id === b.dataset.giro) || {}).dur || 30; }
  error('giro', '');
};

/* Duraciones */
const DURACIONES = [15, 20, 30, 45, 60, 90, 120, 180];
function pintarDuraciones() {
  const sug = (GIROS.find((g) => g.id === S.cfg.giro) || {}).dur;
  $('#duraciones').innerHTML = DURACIONES.map((d) =>
    `<button type="button" class="chip ${d === S.cfg.duracion ? 'on' : ''}" data-d="${d}">${duracionTexto(d)}${d === sug ? '<span class="sugerida">· sugerida</span>' : ''}</button>`).join('');
}
$('#duraciones').onclick = (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  S.cfg.duracion = +b.dataset.d;
  $$('#duraciones .chip').forEach((x) => x.classList.toggle('on', x === b));
};

/* Horario */
const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0];
function opcionesHora(sel, valor) {
  let h = '';
  for (let m = 0; m <= 24 * 60; m += 30) {
    const v = m === 24 * 60 ? '23:59' : deMin(m);
    h += `<option value="${v}" ${v === valor ? 'selected' : ''}>${v === '23:59' ? '24:00' : v}</option>`;
  }
  sel.innerHTML = h;
}
function pintarSemana() {
  $('#semana').innerHTML = ORDEN_SEMANA.map((d) => `<button type="button" class="${S.cfg.dias.includes(d) ? 'on' : ''}" data-d="${d}">${DIAS_CORTOS[d]}</button>`).join('');
}
pintarSemana();
opcionesHora($('#i-abre'), S.cfg.abre);
opcionesHora($('#i-cierra'), S.cfg.cierra);
$('#semana').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = +b.dataset.d;
  S.cfg.dias = S.cfg.dias.includes(d) ? S.cfg.dias.filter((x) => x !== d) : [...S.cfg.dias, d];
  b.classList.toggle('on');
};

/* Capacidad */
$$('[data-cap]').forEach((b) => b.onclick = () => {
  S.cfg.capacidad = Math.max(1, Math.min(20, S.cfg.capacidad + +b.dataset.cap));
  const el = $('#cap'); el.textContent = S.cfg.capacidad;
  el.animate([{ transform: 'scale(.8)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
});

function slugDe(nombre) {
  const base = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'negocio';
  return `${base}-${Math.random().toString(36).slice(2, 6)}`.replace(/^-/, '');
}

async function crearNegocio() {
  const horario = {};
  for (let d = 0; d < 7; d++) horario[d] = { on: S.cfg.dias.includes(d), a: S.cfg.abre, b: S.cfg.cierra };
  for (let intento = 0; intento < 3; intento++) {
    const { data, error: e } = await sb.from('negocios').insert({
      dueno: S.sesion.user.id, nombre: S.cfg.nombre, slug: slugDe(S.cfg.nombre), giro: S.cfg.giro,
      duracion: S.cfg.duracion, capacidad: S.cfg.capacidad, horario, whatsapp: S.cfg.whatsapp,
    }).select().single();
    if (!e) { S.neg = data; return abrirApp(); }
    if (!/slug|duplicate/i.test(e.message)) { error('whats', errorTexto(e)); return; }
  }
  error('whats', 'No se pudo crear. Intenta otra vez.');
}

/* ---------------- App principal ---------------- */
async function abrirApp(inicial) {
  S.dia = hoyYmd(zona());
  await Promise.all([cargarReservas(), cargarUso()]);
  pintarDias();
  pintarTodo();
  nav.ir('p-app', { sube: true });
  escucharCambios();
  setTimeout(() => centrarDia(false), 30);
}

async function cargarReservas() {
  const desde = enZona(sumarDias(hoyYmd(zona()), -14), '00:00', zona()).toISOString();
  const hasta = enZona(sumarDias(hoyYmd(zona()), 120), '00:00', zona()).toISOString();
  const { data } = await sb.from('reservas').select('*').eq('negocio', S.neg.id).gte('inicio', desde).lt('inicio', hasta).order('inicio');
  S.reservas = data || [];
}
async function cargarUso() {
  const { data } = await sb.rpc('mi_uso');
  S.uso = data;
}

function escucharCambios() {
  if (S.canal) sb.removeChannel(S.canal);
  S.canal = sb.channel('neg-' + S.neg.id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reservas', filter: `negocio=eq.${S.neg.id}` }, async (p) => {
      if (p.eventType === 'INSERT' && p.new.origen !== 'whatsapp' && p.new.origen !== 'presencial' && p.new.origen !== 'telefono') {
        aviso(`Nueva reserva de ${p.new.nombre}`, 'calendario');
      }
      await Promise.all([cargarReservas(), cargarUso()]);
      pintarDias(); pintarTodo();
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'negocios', filter: `id=eq.${S.neg.id}` }, async (p) => {
      const eraPro = S.uso?.pro;
      S.neg = p.new; await cargarUso();
      if (!eraPro && S.uso?.pro) aviso('Plan Pro activado', 'corona');
      pintarTodo();
    })
    .subscribe();
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && S.neg) {
    await Promise.all([cargarReservas(), cargarUso()]); pintarDias(); pintarTodo();
  }
});

const activas = (r) => r.estado === 'pendiente' || r.estado === 'confirmada';
const delDia = (ymd) => S.reservas.filter((r) => partes(new Date(r.inicio), zona()).ymd === ymd);

/* Tira de días */
function pintarDias(cont = $('#dias'), sel = S.dia, { desde = -7, hasta = 90, soloFuturo = false } = {}) {
  const hoy = hoyYmd(zona());
  let h = '';
  for (let i = soloFuturo ? 0 : desde; i <= hasta; i++) {
    const ymd = sumarDias(hoy, i), dow = dowDe(ymd), d = +ymd.slice(8);
    const cerrado = !S.neg.horario?.[dow]?.on;
    const tiene = cont.id === 'dias' && delDia(ymd).some(activas);
    h += `<button class="dia ${ymd === sel ? 'on' : ''} ${ymd === hoy ? 'hoy' : ''} ${cerrado ? 'cerrado' : ''}" data-ymd="${ymd}">
      <small>${DIAS_CORTOS[dow]}</small><b class="num">${d}</b>${tiene ? '<i class="pto"></i>' : ''}</button>`;
  }
  cont.innerHTML = h;
}
function centrarDia(suave = true, cont = $('#dias')) {
  const b = cont.querySelector('.dia.on'); if (!b) return;
  cont.scrollTo({ left: b.offsetLeft - cont.clientWidth / 2 + b.offsetWidth / 2, behavior: suave ? 'smooth' : 'auto' });
}
$('#dias').onclick = (e) => {
  const b = e.target.closest('.dia'); if (!b) return;
  elegirDia(b.dataset.ymd);
};
function elegirDia(ymd) {
  S.dia = ymd;
  $$('#dias .dia').forEach((x) => x.classList.toggle('on', x.dataset.ymd === ymd));
  centrarDia();
  if (S.vista !== 'agenda') cambiarVista('agenda');
  else pintarAgenda(true);
}
$('#b-hoy').onclick = () => elegirDia(hoyYmd(zona()));

/* Vistas */
$$('.nav-b').forEach((b) => b.onclick = () => cambiarVista(b.dataset.vista));
function cambiarVista(v) {
  S.vista = v;
  $$('.nav-b').forEach((b) => b.classList.toggle('on', b.dataset.vista === v));
  $$('.vista').forEach((x) => { x.hidden = x.id !== 'v-' + v; });
  const vista = $('#v-' + v);
  vista.style.animation = 'none'; void vista.offsetWidth; vista.style.animation = '';
  $('#dias').style.display = v === 'agenda' ? '' : 'none';
  pintarTodo();
  $('#p-app').scrollTo({ top: 0 });
}

function pintarTodo() {
  const pend = S.reservas.filter((r) => r.estado === 'pendiente' && new Date(r.fin) > new Date());
  const bd = $('#badge'); bd.hidden = !pend.length; bd.textContent = pend.length;
  const titulos = { agenda: nombreDia(S.dia, zona()), pendientes: 'Por aceptar', plan: 'Tu plan', ajustes: 'Ajustes' };
  $('#titulo').textContent = titulos[S.vista];
  const relativo = ['Hoy', 'Mañana', 'Ayer'].includes(nombreDia(S.dia, zona()));
  $('#subtitulo').textContent = S.vista === 'agenda' ? (relativo ? fechaLarga(S.dia) : S.neg.nombre) : S.neg.nombre;
  if (S.vista === 'agenda') pintarAgenda();
  if (S.vista === 'pendientes') pintarPendientes(pend);
  if (S.vista === 'plan') pintarPlan();
  if (S.vista === 'ajustes') pintarAjustes();
}

function tarjetaReserva(r, i, { conFecha = false, acciones = false } = {}) {
  const [txt, cls] = ESTADO[r.estado];
  const dur = Math.round((new Date(r.fin) - new Date(r.inicio)) / 60000);
  return `<div><button class="res ${r.estado}" data-id="${r.id}" style="--i:${i}">
    <div class="res-hora"><b class="num">${hora(r.inicio, zona())}</b><small class="num">${conFecha ? fechaCorta(partes(new Date(r.inicio), zona()).ymd) : duracionTexto(dur)}</small></div>
    <div class="res-info"><div class="res-nombre">${esc(r.nombre)}</div>
      <div class="res-meta">${ico(ORIGEN_ICO[r.origen], 14, 2)}${ORIGEN[r.origen]}<span class="pill ${cls}">${txt}</span>${r.cambiada ? '<span class="pill">Cambiada</span>' : ''}</div></div>
    <div class="res-lado">${ico('adelante', 18)}</div></button>
    ${acciones ? `<div class="res-acc"><button class="btn azul chico" data-aceptar="${r.id}" style="flex:1">${ico('check', 18, 2)}Aceptar</button><button class="btn blanco chico" data-cambiar="${r.id}" style="flex:1">Cambiar horario</button></div>` : ''}</div>`;
}

function pintarAgenda() {
  const lista = delDia(S.dia).sort((a, b) => (a.estado === 'cancelada') - (b.estado === 'cancelada') || new Date(a.inicio) - new Date(b.inicio));
  const act = lista.filter(activas);
  const pend = act.filter((r) => r.estado === 'pendiente').length;
  const dia = S.neg.horario?.[dowDe(S.dia)];
  const total = dia?.on ? Math.max(0, Math.floor((aMin(dia.b) - aMin(dia.a)) / S.neg.duracion)) * S.neg.capacidad : 0;
  const usado = act.reduce((s, r) => s + Math.max(1, Math.round((new Date(r.fin) - new Date(r.inicio)) / 60000 / S.neg.duracion)), 0);
  const pct = total ? Math.min(100, Math.round(usado / total * 100)) : 0;
  let limite = '';
  if (S.uso && !S.uso.pro && S.uso.usadas >= RV.limiteBasico - 5) {
    limite = `<div class="aviso-limite">${ico('alerta', 18)}<span>${S.uso.usadas >= RV.limiteBasico ? 'Llegaste a' : 'Vas en'} ${S.uso.usadas} de ${RV.limiteBasico} reservas este mes.</span><button data-ver-plan>Ver Pro</button></div>`;
  }
  $('#resumen').innerHTML = limite + `<div class="res-fila"><b>${dia?.on ? `${act.length} ${act.length === 1 ? 'cita' : 'citas'}${pend ? ` · ${pend} por aceptar` : ''}` : 'Cerrado'}</b>
    <span>${dia?.on ? `${dia.a} – ${dia.b === '23:59' ? '24:00' : dia.b}` : ''}</span></div>
    <div class="barrita" title="Ocupación del día"><i style="width:0"></i></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => { const i = $('#resumen .barrita i'); if (i) i.style.width = pct + '%'; }));
  $('#lista').innerHTML = lista.length ? lista.map((r, i) => tarjetaReserva(r, i)).join('')
    : `<div class="vacio"><div class="vi">${ico('calendario', 26)}</div><b>Sin reservas</b><span>${dia?.on ? 'Toca + para agregar una que te pidieron por WhatsApp o en persona.' : 'Este día no abres.'}</span></div>`;
}

function pintarPendientes(pend) {
  $('#lista-pend').innerHTML = pend.length ? pend.map((r, i) => tarjetaReserva(r, i, { conFecha: true, acciones: true })).join('')
    : `<div class="vacio"><div class="vi">${ico('bandeja', 26)}</div><b>Todo al día</b><span>Aquí salen las reservas nuevas que tus clientes hacen.</span></div>`;
}

document.addEventListener('click', async (e) => {
  const r = e.target.closest('.res[data-id]'); if (r) return abrirDetalle(r.dataset.id);
  const a = e.target.closest('[data-aceptar]'); if (a) return conCarga(a, () => cambiarEstado(a.dataset.aceptar, 'confirmada'));
  const c = e.target.closest('[data-cambiar]'); if (c) return abrirCambio(S.reservas.find((x) => x.id === c.dataset.cambiar));
  if (e.target.closest('[data-ver-plan]')) cambiarVista('plan');
});

/* ---------------- Detalle de una reserva ---------------- */
function abrirDetalle(id) {
  const r = S.reservas.find((x) => x.id === id); if (!r) return;
  const ymd = partes(new Date(r.inicio), zona()).ymd;
  const [txt, cls] = ESTADO[r.estado];
  const pasado = new Date(r.fin) < new Date();
  let acc = '';
  if (r.estado === 'pendiente') acc = `<button class="btn azul ancho" data-a="aceptar">${ico('check', 20, 2)}Aceptar reserva</button><button class="btn blanco" data-a="cambiar">Cambiar horario</button><button class="btn rojo" data-a="cancelar">Cancelar</button>`;
  else if (r.estado === 'confirmada') acc = (pasado ? `<button class="btn azul ancho" data-a="atendida">${ico('check', 20, 2)}Marcar como atendida</button>` : '')
    + `<button class="btn blanco" data-a="cambiar">Cambiar horario</button><button class="btn rojo" data-a="cancelar">Cancelar</button>`;
  else acc = `<button class="btn blanco" data-a="reactivar">Volver a activar</button><button class="btn rojo" data-a="borrar">${ico('basura', 18)}Borrar</button>`;
  const h = abrirHoja({
    titulo: esc(r.nombre),
    cuerpo: `<div class="det-hora num">${hora(r.inicio, zona())} – ${hora(r.fin, zona())}</div>
      <div class="det-fecha">${fechaLarga(ymd)}</div>
      ${r.cambiada && r.inicio_anterior ? `<div class="cambio-prev">Antes: ${fechaCorta(partes(new Date(r.inicio_anterior), zona()).ymd)} a las ${hora(r.inicio_anterior, zona())}</div>` : ''}
      <div class="renglones">
        <div class="renglon"><span class="ri">${ico('check', 18)}</span><span>Estado</span><b><span class="pill ${cls}">${txt}</span></b></div>
        <div class="renglon"><span class="ri">${ico(ORIGEN_ICO[r.origen], 18)}</span><span>Llegó por</span><b>${ORIGEN[r.origen]}</b></div>
        ${r.telefono ? `<div class="renglon"><span class="ri">${ico('telefono', 18)}</span><span>Teléfono</span><b class="num">${esc(r.telefono)}</b></div>` : ''}
        ${r.correo ? `<div class="renglon"><span class="ri">${ico('mensaje', 18)}</span><span>Correo</span><b>${esc(r.correo)}</b></div>` : ''}
        ${r.nota ? `<div class="renglon"><span class="ri">${ico('editar', 18)}</span><span>Nota</span><b>${esc(r.nota)}</b></div>` : ''}
      </div>
      <div class="acciones">${acc}${r.telefono ? `<button class="btn blanco ancho" data-a="whats">${ico('mensaje', 18)}Escribirle por WhatsApp</button>` : ''}</div>`,
  });
  h.cuerpo.onclick = async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'aceptar') await conCarga(b, () => cambiarEstado(r.id, 'confirmada')), h.cerrar();
    if (a === 'atendida') await conCarga(b, () => cambiarEstado(r.id, 'completada', false)), h.cerrar();
    if (a === 'reactivar') await conCarga(b, () => cambiarEstado(r.id, 'confirmada')), h.cerrar();
    if (a === 'cambiar') { h.cerrar(); setTimeout(() => abrirCambio(r), 200); }
    if (a === 'cancelar') {
      if (await confirmar('¿Cancelar esta reserva?', { si: 'Cancelar reserva', no: 'No', peligro: true, detalle: 'El horario quedará libre para otros clientes.' })) {
        h.cerrar(); await cambiarEstado(r.id, 'cancelada');
      }
    }
    if (a === 'borrar') {
      if (await confirmar('¿Borrar esta reserva?', { si: 'Borrar', peligro: true })) {
        await sb.rpc('negocio_borrar', { p_id: r.id }); h.cerrar(); await refrescar(); aviso('Reserva borrada', 'basura');
      }
    }
    if (a === 'whats') window.open(linkWa(r.telefono, `Hola ${r.nombre}, te escribo de ${S.neg.nombre} sobre tu cita del ${fechaLarga(ymd)} a las ${hora(r.inicio, zona())}.`), '_blank');
  };
}

async function refrescar() {
  await Promise.all([cargarReservas(), cargarUso()]); pintarDias(); pintarTodo();
}

async function cambiarEstado(id, estado, avisar = true) {
  const { data, error: e } = await sb.rpc('negocio_modificar', { p_id: id, p_estado: estado });
  if (e) return aviso(errorTexto(e), 'alerta');
  await refrescar();
  const txt = { confirmada: 'Reserva aceptada', cancelada: 'Reserva cancelada', completada: 'Marcada como atendida' }[estado];
  aviso(txt, estado === 'cancelada' ? 'cerrar' : 'check');
  if (avisar && data?.telefono && (estado === 'confirmada' || estado === 'cancelada')) avisarCliente(data, estado);
}

// Mensaje listo para el cliente por WhatsApp (se envía a mano)
function avisarCliente(r, tipo) {
  const ymd = partes(new Date(r.inicio), zona()).ymd;
  const cuando = `${fechaLarga(ymd)} a las ${hora(r.inicio, zona())}`;
  const textos = {
    confirmada: `Hola ${r.nombre}, tu cita en ${S.neg.nombre} quedó confirmada para el ${cuando}. ¡Te esperamos!`,
    cancelada: `Hola ${r.nombre}, tu cita en ${S.neg.nombre} del ${cuando} fue cancelada. Si quieres, agenda otra aquí: ${enlaceCliente()}`,
    cambiada: `Hola ${r.nombre}, cambiamos tu cita en ${S.neg.nombre}. Tu nuevo horario es el ${cuando}. Si no te queda, avísanos por aquí.`,
  };
  const titulos = { confirmada: '¿Le avisas que la aceptaste?', cancelada: '¿Le avisas que se canceló?', cambiada: '¿Le avisas del cambio?' };
  const h = abrirHoja({
    titulo: titulos[tipo],
    cuerpo: `<p class="t-sub" style="margin-bottom:14px">Se abre WhatsApp con el mensaje listo para ${esc(r.nombre)}.</p>
      <div class="enlace-caja" style="word-break:normal">${esc(textos[tipo])}</div>`,
    pie: `<button class="btn blanco" data-no>Ahora no</button><button class="btn azul" data-si>${ico('mensaje', 18)}Enviar por WhatsApp</button>`,
  });
  h.pie.querySelector('[data-no]').onclick = h.cerrar;
  h.pie.querySelector('[data-si]').onclick = () => { window.open(linkWa(r.telefono, textos[tipo]), '_blank'); h.cerrar(); };
}

/* ---------------- Selector de día y hora (cambiar / agregar) ---------------- */
function selectorHorario(raiz, { excluir = null, inicial = null, onElegir }) {
  let dia = inicial && inicial >= hoyYmd(zona()) ? inicial : hoyYmd(zona());
  raiz.innerHTML = `<div class="sub-tit">Día</div><div class="dias" data-sel-dias></div><div class="sub-tit" data-sel-tit></div><div class="horas" data-sel-horas></div>`;
  const cd = raiz.querySelector('[data-sel-dias]'), ch = raiz.querySelector('[data-sel-horas]');
  const pintar = () => {
    pintarDias(cd, dia, { soloFuturo: true, hasta: S.neg.dias_max });
    const occ = S.reservas.filter((r) => activas(r) && r.id !== excluir);
    const lista = espaciosDelDia(S.neg, dia, occ);
    raiz.querySelector('[data-sel-tit]').textContent = lista.length ? 'Estos son los horarios disponibles' : '';
    ch.innerHTML = lista.length ? lista.map((s, i) => `<button type="button" class="hora entra" style="--i:${i}" data-ini="${s.ini.toISOString()}">
        <span class="num">${s.desde} – ${s.hasta}</span>${S.neg.capacidad > 1 ? `<span class="mini">${s.libres} ${s.libres === 1 ? 'lugar' : 'lugares'}</span>` : ''}</button>`).join('')
      : `<div class="vacio" style="grid-column:1/-1;padding:24px 8px"><b>Sin horarios libres</b><span>${S.neg.horario?.[dowDe(dia)]?.on ? 'Ese día ya está lleno.' : 'Ese día no abres.'}</span></div>`;
    onElegir(null);
  };
  cd.onclick = (e) => { const b = e.target.closest('.dia'); if (!b) return; dia = b.dataset.ymd; pintar(); centrarDia(true, cd); };
  ch.onclick = (e) => {
    const b = e.target.closest('.hora'); if (!b) return;
    $$('.hora', ch).forEach((x) => x.classList.toggle('on', x === b));
    onElegir(b.dataset.ini);
  };
  pintar();
  setTimeout(() => centrarDia(false, cd), 30);
  return { get dia() { return dia; } };
}

function abrirCambio(r) {
  if (!r) return;
  let elegido = null;
  const h = abrirHoja({
    titulo: `Cambiar horario de ${esc(r.nombre)}`, clase: 'alta',
    cuerpo: `<p class="t-sub">Ahora: ${fechaLarga(partes(new Date(r.inicio), zona()).ymd)} a las ${hora(r.inicio, zona())}</p><div data-sel></div>`,
    pie: `<button class="btn azul" data-g disabled>Guardar cambio</button>`,
  });
  const g = h.pie.querySelector('[data-g]');
  selectorHorario(h.cuerpo.querySelector('[data-sel]'), {
    excluir: r.id, inicial: partes(new Date(r.inicio), zona()).ymd,
    onElegir: (v) => { elegido = v; g.disabled = !v; },
  });
  g.onclick = () => conCarga(g, async () => {
    const { data, error: e } = await sb.rpc('negocio_modificar', { p_id: r.id, p_inicio: elegido, p_estado: r.estado === 'pendiente' ? 'confirmada' : null });
    if (e) return aviso(errorTexto(e), 'alerta');
    h.cerrar(); await refrescar(); aviso('Horario cambiado');
    if (data?.telefono) setTimeout(() => avisarCliente(data, 'cambiada'), 250);
  });
}

/* ---------------- Agregar reserva a mano ---------------- */
$('#b-agregar').onclick = () => {
  let elegido = null, origen = 'whatsapp', otraHora = false;
  const h = abrirHoja({
    titulo: 'Agregar reserva', clase: 'alta',
    cuerpo: `<p class="t-sub" style="margin-bottom:16px">Para las que te piden por WhatsApp o en persona. Así ese horario ya no se le ofrece a nadie más.</p>
      <label class="campo"><span>Nombre del cliente</span><input class="input" data-n maxlength="80" autocomplete="off" placeholder="Nombre"></label>
      <label class="campo"><span>WhatsApp (opcional)</span><input class="input" data-t type="tel" inputmode="tel" maxlength="16" placeholder="Número a 10 dígitos"></label>
      <div class="sub-tit">¿Por dónde te la pidió?</div>
      <div class="chips" data-o>
        <button type="button" class="chip on" data-v="whatsapp">WhatsApp</button><button type="button" class="chip" data-v="presencial">En persona</button><button type="button" class="chip" data-v="telefono">Teléfono</button>
      </div>
      <div data-sel></div>
      <button type="button" class="btn blanco chico" data-otra style="margin-top:12px">${ico('reloj', 18)}Otra hora</button>
      <div data-otra-caja hidden style="margin-top:12px"><div class="horas-ab" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <label class="campo"><span>Día</span><input class="input" type="date" data-od></label><label class="campo"><span>Hora</span><input class="input" type="time" data-oh step="300"></label></div></div>
      <label class="campo" style="margin-top:14px"><span>Nota (opcional)</span><input class="input" data-nota maxlength="300" placeholder="Nota"></label>
      <div class="aviso-error" data-err></div>`,
    pie: `<button class="btn azul" data-g>Guardar reserva</button>`,
  });
  const c = h.cuerpo;
  c.querySelector('[data-o]').onclick = (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    origen = b.dataset.v; $$('[data-o] .chip', c).forEach((x) => x.classList.toggle('on', x === b));
  };
  const sel = selectorHorario(c.querySelector('[data-sel]'), { inicial: S.dia, onElegir: (v) => { elegido = v; } });
  c.querySelector('[data-otra]').onclick = (e) => {
    otraHora = !otraHora;
    c.querySelector('[data-otra-caja]').hidden = !otraHora;
    c.querySelector('[data-sel]').style.display = otraHora ? 'none' : '';
    e.currentTarget.innerHTML = otraHora ? `${ico('calendario', 18)}Elegir de los horarios` : `${ico('reloj', 18)}Otra hora`;
    if (otraHora) { c.querySelector('[data-od]').value = sel.dia; }
  };
  const g = h.pie.querySelector('[data-g]');
  g.onclick = () => conCarga(g, async () => {
    const err = c.querySelector('[data-err]');
    const nombre = c.querySelector('[data-n]').value.trim();
    if (!nombre) { err.textContent = 'Escribe el nombre del cliente.'; return; }
    let ini = elegido;
    if (otraHora) {
      const d = c.querySelector('[data-od]').value, t = c.querySelector('[data-oh]').value;
      if (!d || !t) { err.textContent = 'Elige el día y la hora.'; return; }
      ini = enZona(d, t, zona()).toISOString();
    }
    if (!ini) { err.textContent = 'Elige un horario.'; return; }
    const tel = soloDigitos(c.querySelector('[data-t]').value);
    const { error: e } = await sb.rpc('negocio_agregar', { p_inicio: ini, p_nombre: nombre, p_telefono: tel, p_origen: origen, p_nota: c.querySelector('[data-nota]').value.trim() });
    if (e) { err.textContent = errorTexto(e); return; }
    h.cerrar();
    S.dia = partes(new Date(ini), zona()).ymd;
    await refrescar(); centrarDia();
    aviso('Reserva agregada');
  });
};

/* ---------------- Plan ---------------- */
function pintarPlan() {
  const u = S.uso || { usadas: 0, limite: 50, pro: false };
  const pct = u.pro ? 0 : Math.min(100, Math.round(u.usadas / RV.limiteBasico * 100));
  const vence = u.vence ? new Date(u.vence).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const linkPago = `${RV.pagoPro}?client_reference_id=${S.neg.id}&prefilled_email=${encodeURIComponent(S.sesion.user.email || '')}`;
  $('#v-plan').innerHTML = `<div class="plan-uso"><div class="res-fila" style="margin:0"><b>${u.pro ? 'Pro activo' : 'Plan Básico'}</b>
      <span class="num">${u.pro ? `Vence el ${vence}` : `${u.usadas} de ${RV.limiteBasico} reservas este mes`}</span></div>
      ${u.pro ? `<p class="t-sub" style="margin-top:8px;font-size:14px">Reservas ilimitadas. ${u.usadas} este mes.</p>` : `<div class="barrita"><i style="width:${pct}%"></i></div>`}</div>
    <div class="planes">
      <div class="plan"><div><div class="t-cap">BÁSICO</div><div class="plan-precio">Gratis</div></div>
        <ul><li>${ico('check', 18, 2)}50 reservas al mes</li><li>${ico('check', 18, 2)}Tu enlace para reservar</li><li>${ico('check', 18, 2)}Asistente clásico</li><li>${ico('check', 18, 2)}Reservas a mano sin límite de horario</li></ul>
        ${u.pro ? '' : '<button class="btn blanco bloque" disabled>Tu plan actual</button>'}</div>
      <div class="plan pro"><div><div class="t-cap" style="color:var(--blue)">PRO</div><div class="plan-precio num">${dinero(RV.precioPro)}<small> / mes</small></div></div>
        <ul><li>${ico('check', 18, 2)}Reservas ilimitadas</li><li>${ico('check', 18, 2)}Estilos del asistente: amigable, formal y breve</li><li>${ico('check', 18, 2)}Más diseños muy pronto</li><li>${ico('check', 18, 2)}Se renueva solo cada mes</li></ul>
        ${u.pro ? '<button class="btn suave bloque" disabled>Ya tienes Pro</button>' : `<a class="btn azul bloque" href="${linkPago}" target="_blank" rel="noopener">${ico('corona', 18)}Mejorar a Pro</a>`}</div>
    </div>
    <p class="t-mini" style="margin:14px 4px;text-align:center">El pago es con tarjeta por Stripe. Tu plan se activa solo en cuanto se confirma.</p>`;
}

/* ---------------- Ajustes ---------------- */
function enlaceCliente() {
  return new URL('reservar.html?n=' + S.neg.slug, location.href).href;
}
function horarioTexto() {
  const on = ORDEN_SEMANA.filter((d) => S.neg.horario?.[d]?.on);
  if (!on.length) return 'Cerrado';
  return on.map((d) => DIAS_CORTOS[d].charAt(0) + DIAS_CORTOS[d].slice(1).toLowerCase()).join(', ');
}
function pintarAjustes() {
  const n = S.neg, pro = S.uso?.pro;
  const ESTILOS = [['clasico', 'Clásico', 'Claro y directo'], ['amigable', 'Amigable', 'Cálido y cercano'], ['formal', 'Formal', 'De usted, profesional'], ['breve', 'Breve', 'Pocas palabras']];
  $('#v-ajustes').innerHTML = `<div class="grupo"><div class="grupo-tit">Tu enlace para reservar</div>
      <div class="enlace-caja">${ico('enlace', 18)}<span>${esc(enlaceCliente())}</span></div>
      <div class="acciones"><button class="btn blanco" data-aj="copiar">${ico('copiar', 18)}Copiar</button><button class="btn azul" data-aj="compartir">${ico('compartir', 18)}Compartir</button></div></div>
    <div class="grupo"><div class="grupo-tit">Negocio</div><div class="tarjeta">
      <button class="fila" data-aj="nombre"><span class="fi">${ico('negocio', 18)}</span><span class="fl">Nombre</span><span class="fv">${esc(n.nombre)}</span><span class="fc">${ico('adelante', 18)}</span></button>
      <button class="fila" data-aj="giro"><span class="fi">${ico(giroIcono(n.giro), 18)}</span><span class="fl">Giro</span><span class="fv">${esc(n.giro || '—')}</span><span class="fc">${ico('adelante', 18)}</span></button>
      <button class="fila" data-aj="whats"><span class="fi">${ico('mensaje', 18)}</span><span class="fl">WhatsApp</span><span class="fv num">${esc(n.whatsapp)}</span><span class="fc">${ico('adelante', 18)}</span></button>
    </div></div>
    <div class="grupo"><div class="grupo-tit">Citas</div><div class="tarjeta">
      <button class="fila" data-aj="horario"><span class="fi">${ico('calendario', 18)}</span><span class="fl">Horario</span><span class="fv">${horarioTexto()}</span><span class="fc">${ico('adelante', 18)}</span></button>
      <button class="fila" data-aj="duracion"><span class="fi">${ico('reloj', 18)}</span><span class="fl">Duración de cada cita</span><span class="fv">${duracionTexto(n.duracion)}</span><span class="fc">${ico('adelante', 18)}</span></button>
      <button class="fila" data-aj="capacidad"><span class="fi">${ico('persona_a', 18)}</span><span class="fl">Citas a la vez</span><span class="fv num">${n.capacidad}</span><span class="fc">${ico('adelante', 18)}</span></button>
      <button class="fila" data-aj="diasmax"><span class="fi">${ico('calendario', 18)}</span><span class="fl">Reservar con anticipación</span><span class="fv">Hasta ${n.dias_max} días</span><span class="fc">${ico('adelante', 18)}</span></button>
      <label class="fila"><span class="fi">${ico('check', 18)}</span><span class="fl">Aceptar solas<small>Las reservas de clientes entran ya confirmadas</small></span>
        <span class="sw"><input type="checkbox" data-aj-auto ${n.auto_confirmar ? 'checked' : ''}><i></i></span></label>
    </div></div>
    <div class="grupo"><div class="grupo-tit">Asistente de tus clientes ${pro ? '' : '<span class="pill azul" style="margin-left:6px">Pro</span>'}</div>
      <div class="estilos">${ESTILOS.map(([v, t, s]) => `<button class="estilo ${n.estilo_ia === v ? 'on' : ''} ${!pro && v !== 'clasico' ? 'bloq' : ''}" data-estilo="${v}">${t}<small>${s}</small></button>`).join('')}</div></div>
    <div class="grupo"><div class="grupo-tit">Cuenta</div><div class="tarjeta">
      <div class="fila"><span class="fi">${ico('usuario', 18)}</span><span class="fl">${esc(S.sesion.user.email)}</span></div>
      <button class="fila" data-aj="salir" style="color:var(--bad)"><span class="fi" style="color:var(--bad)">${ico('salir', 18)}</span><span class="fl">Cerrar sesión</span></button>
    </div></div>`;
}

async function guardarNeg(cambios, texto = 'Guardado') {
  const { data, error: e } = await sb.from('negocios').update(cambios).eq('id', S.neg.id).select().single();
  if (e) { aviso(errorTexto(e), 'alerta'); return false; }
  S.neg = data; pintarDias(); pintarTodo(); aviso(texto);
  return true;
}

function hojaTexto(titulo, valor, { tipo = 'text', max = 80, campo, limpiar = (v) => v.trim(), validar = (v) => !!v }) {
  const h = abrirHoja({
    titulo, cuerpo: `<input class="input" value="${esc(valor)}" type="${tipo}" maxlength="${max}" ${tipo === 'tel' ? 'inputmode="tel"' : ''}><div class="aviso-error"></div>`,
    pie: `<button class="btn azul">Guardar</button>`,
  });
  const i = h.cuerpo.querySelector('input'); setTimeout(() => i.focus(), 350);
  const g = h.pie.querySelector('.btn');
  g.onclick = () => conCarga(g, async () => {
    const v = limpiar(i.value);
    if (!validar(v)) { h.cuerpo.querySelector('.aviso-error').textContent = 'Revisa este dato.'; return; }
    if (await guardarNeg({ [campo]: v })) h.cerrar();
  });
}

$('#v-ajustes').addEventListener('change', async (e) => {
  if (e.target.matches('[data-aj-auto]')) await guardarNeg({ auto_confirmar: e.target.checked }, e.target.checked ? 'Se aceptarán solas' : 'Las aceptarás tú');
});
$('#v-ajustes').addEventListener('click', async (e) => {
  const es = e.target.closest('[data-estilo]');
  if (es) {
    if (!S.uso?.pro && es.dataset.estilo !== 'clasico') { aviso('Ese estilo es del plan Pro', 'corona'); return; }
    return guardarNeg({ estilo_ia: es.dataset.estilo }, 'Estilo del asistente guardado');
  }
  const b = e.target.closest('[data-aj]'); if (!b) return;
  const n = S.neg;
  switch (b.dataset.aj) {
    case 'copiar':
      try { await navigator.clipboard.writeText(enlaceCliente()); aviso('Enlace copiado', 'copiar'); } catch { aviso('No se pudo copiar', 'alerta'); }
      break;
    case 'compartir':
      if (navigator.share) navigator.share({ title: n.nombre, text: `Reserva tu cita en ${n.nombre}`, url: enlaceCliente() }).catch(() => {});
      else window.open(`https://wa.me/?text=${encodeURIComponent(`Reserva tu cita en ${n.nombre}: ${enlaceCliente()}`)}`, '_blank');
      break;
    case 'nombre': hojaTexto('Nombre del negocio', n.nombre, { campo: 'nombre' }); break;
    case 'giro': hojaTexto('Giro', n.giro, { campo: 'giro', max: 60 }); break;
    case 'whats': hojaTexto('WhatsApp del negocio', n.whatsapp, { campo: 'whatsapp', tipo: 'tel', max: 16, limpiar: soloDigitos, validar: (v) => v.length >= 10 }); break;
    case 'horario': hojaHorario(); break;
    case 'duracion': {
      let d = n.duracion;
      const h = abrirHoja({ titulo: 'Duración de cada cita', cuerpo: `<div class="chips chips-grandes">${DURACIONES.map((x) => `<button class="chip ${x === d ? 'on' : ''}" data-d="${x}">${duracionTexto(x)}</button>`).join('')}</div>`, pie: '<button class="btn azul">Guardar</button>' });
      h.cuerpo.onclick = (ev) => { const c = ev.target.closest('.chip'); if (!c) return; d = +c.dataset.d; $$('.chip', h.cuerpo).forEach((x) => x.classList.toggle('on', x === c)); };
      h.pie.querySelector('.btn').onclick = async () => { if (await guardarNeg({ duracion: d })) h.cerrar(); };
      break;
    }
    case 'capacidad': {
      let c = n.capacidad;
      const h = abrirHoja({ titulo: 'Citas a la vez', cuerpo: `<p class="t-sub">Cuántas personas atiendes al mismo tiempo.</p><div class="contador"><button data-c="-1">${ico('menos')}</button><b class="num">${c}</b><button data-c="1">${ico('mas')}</button></div>`, pie: '<button class="btn azul">Guardar</button>' });
      h.cuerpo.onclick = (ev) => { const x = ev.target.closest('[data-c]'); if (!x) return; c = Math.max(1, Math.min(20, c + +x.dataset.c)); h.cuerpo.querySelector('b').textContent = c; };
      h.pie.querySelector('.btn').onclick = async () => { if (await guardarNeg({ capacidad: c })) h.cerrar(); };
      break;
    }
    case 'diasmax': {
      let d = n.dias_max;
      const ops = [7, 14, 30, 60, 90];
      const h = abrirHoja({ titulo: '¿Con cuánta anticipación pueden reservar?', cuerpo: `<div class="chips chips-grandes">${ops.map((x) => `<button class="chip ${x === d ? 'on' : ''}" data-d="${x}">${x} días</button>`).join('')}</div>`, pie: '<button class="btn azul">Guardar</button>' });
      h.cuerpo.onclick = (ev) => { const c = ev.target.closest('.chip'); if (!c) return; d = +c.dataset.d; $$('.chip', h.cuerpo).forEach((x) => x.classList.toggle('on', x === c)); };
      h.pie.querySelector('.btn').onclick = async () => { if (await guardarNeg({ dias_max: d })) h.cerrar(); };
      break;
    }
    case 'salir':
      if (await confirmar('¿Cerrar sesión?', { si: 'Cerrar sesión', peligro: true })) {
        if (S.canal) sb.removeChannel(S.canal);
        await sb.auth.signOut();
      }
      break;
  }
});

function hojaHorario() {
  const hz = JSON.parse(JSON.stringify(S.neg.horario || {}));
  for (let d = 0; d < 7; d++) hz[d] = hz[d] || { on: false, a: '09:00', b: '19:00' };
  const h = abrirHoja({
    titulo: 'Horario', clase: 'alta',
    cuerpo: ORDEN_SEMANA.map((d) => `<div class="dia-hor ${hz[d].on ? '' : 'off'}" data-d="${d}">
      <label class="dh-n"><span class="sw"><input type="checkbox" ${hz[d].on ? 'checked' : ''}><i></i></span>${DIAS[d].slice(0, 3)}</label>
      <div class="dh-h"><select class="input" data-a></select><select class="input" data-b></select></div></div>`).join('') + '<div class="aviso-error"></div>',
    pie: '<button class="btn azul">Guardar horario</button>',
  });
  $$('.dia-hor', h.cuerpo).forEach((f) => {
    const d = f.dataset.d;
    opcionesHora(f.querySelector('[data-a]'), hz[d].a);
    opcionesHora(f.querySelector('[data-b]'), hz[d].b);
    f.querySelector('input').onchange = (e) => f.classList.toggle('off', !e.target.checked);
  });
  const g = h.pie.querySelector('.btn');
  g.onclick = () => conCarga(g, async () => {
    const nuevo = {};
    for (const f of $$('.dia-hor', h.cuerpo)) {
      const d = f.dataset.d, a = f.querySelector('[data-a]').value, b = f.querySelector('[data-b]').value, on = f.querySelector('input').checked;
      if (on && aMin(b) - aMin(a) < S.neg.duracion) { h.cuerpo.querySelector('.aviso-error').textContent = `Revisa el ${DIAS[d]}: cierra antes de que quepa una cita.`; return; }
      nuevo[d] = { on, a, b };
    }
    if (await guardarNeg({ horario: nuevo }, 'Horario guardado')) h.cerrar();
  });
}

$('#b-enlace').onclick = () => { cambiarVista('ajustes'); };
