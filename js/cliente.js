/* ==========================================================
   Página del cliente: reservar cita
   ========================================================== */
const sb = rvCliente('cliente');
const nav = Navegador();
const S = { neg: null, sesion: null, yo: null, ocupados: [], citas: [], canal: null, soloEntrar: false, datos: { nombre: '', tel: '' } };
const slug = new URLSearchParams(location.search).get('n') || '';
const zona = () => S.neg?.zona || ZONA;
const LOCAL = 'rv-cliente-nombre';

pintarIconos();

(async function inicio() {
  const [neg, ses] = await Promise.all([
    slug ? sb.rpc('negocio_publico', { p_slug: slug }) : Promise.resolve({ data: null }),
    sb.auth.getSession(),
  ]);
  S.neg = neg.data;
  if (!S.neg) { nav.ir('p-noexiste', { sube: true }); $('#carga').classList.add('fuera'); return; }
  document.title = `Reservar en ${S.neg.nombre}`;
  $('#neg-nombre').textContent = S.neg.nombre;
  $('#neg-ico').innerHTML = ico(giroIcono(S.neg.giro), 20);
  S.sesion = ses.data.session;
  if (S.sesion) {
    await cargarYo();
    if (S.yo) await abrirInicio(true);
    else nav.ir('p-nombre', { sube: true });
  } else {
    // Mientras se confirma la sesión, saludo con el nombre guardado en este celular
    mostrarHola();
  }
  $('#carga').classList.add('fuera');
})();

function mostrarHola() {
  // Si ya reservó antes en este celular, lo saludamos por su nombre
  const guardado = localStorage.getItem(LOCAL);
  $('#hola .linea').textContent = guardado ? `Hola de nuevo, ${guardado.split(' ')[0]}` : 'Hola';
  $('#hola-neg').textContent = guardado ? 'Entra para agendar tu cita' : `Reserva tu cita en ${S.neg.nombre}`;
  $('#b-reservar').textContent = guardado ? 'Entrar' : 'Reservar cita';
  $('#b-tengo').hidden = !!guardado;
  $('#b-reservar').onclick = guardado ? () => $('#b-tengo').onclick() : () => { S.soloEntrar = false; nav.ir('p-nombre'); };
  nav.ir('p-hola', { sube: true });
  const h = $('#hola');
  h.classList.remove('lista'); void h.offsetWidth;
  setTimeout(() => h.classList.add('lista'), 60);
}

async function cargarYo() {
  const { data } = await sb.from('clientes').select('*').eq('id', S.sesion.user.id).maybeSingle();
  S.yo = data;
  if (data) localStorage.setItem(LOCAL, data.nombre);
}

/* ---------------- Registro ---------------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b) nav.ir(b.dataset.ir, { atras: b.hasAttribute('data-atras') });
});
$('#b-tengo').onclick = () => { S.soloEntrar = true; $('#p-clave h1').textContent = 'Tu contraseña'; $('#p-clave .t-sub').textContent = 'La que usaste al registrarte.'; nav.ir('p-correo'); };
$('#atras-correo').onclick = () => nav.ir(S.soloEntrar ? 'p-hola' : 'p-tel', { atras: true });

function error(c, t) {
  const el = $('#err-' + c); if (el) el.textContent = t;
  const i = $('#i-' + c); if (i) i.classList.toggle('error', !!t);
}
const pasos = {
  'p-nombre': () => {
    const n = $('#i-nombre').value.trim();
    if (!n) return error('nombre', 'Escribe tu nombre.');
    error('nombre', ''); S.datos.nombre = n;
    // Si ya entró y solo faltaban sus datos
    nav.ir('p-tel');
  },
  'p-tel': async (btn) => {
    const t = soloDigitos($('#i-tel').value);
    if (t.length < 10) return error('tel', 'Escribe tu número a 10 dígitos.');
    error('tel', ''); S.datos.tel = t;
    if (S.sesion) return conCarga(btn, guardarYoYEntrar);
    nav.ir('p-correo');
  },
  'p-correo': () => {
    const c = $('#i-correo').value.trim();
    if (!correoValido(c)) return error('correo', 'Escribe un correo válido.');
    error('correo', ''); nav.ir('p-clave');
  },
  'p-clave': async (btn) => {
    const k = $('#i-clave').value;
    if (k.length < 6) return error('clave', 'Mínimo 6 caracteres.');
    error('clave', '');
    await conCarga(btn, async () => {
      try {
        const r = await entrarOCrear(sb, $('#i-correo').value.trim(), k, { panel: 'cliente', nombre: S.datos.nombre });
        if (r.confirmar) return nav.ir('p-confirma');
        S.sesion = r.sesion;
        if (S.datos.nombre) return guardarYoYEntrar();
        await cargarYo();
        if (S.yo) return abrirInicio();
        nav.ir('p-nombre');
      } catch (e) { error('clave', errorTexto(e)); }
    });
  },
};
$$('form[data-paso]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = f.closest('.pantalla').id;
  pasos[id] && pasos[id](f.querySelector('.paso-pie .btn'));
}));

pantallaConfirmar(sb, {
  correo: () => $('#i-correo').value.trim(), clave: () => $('#i-clave').value,
  alEntrar: async (sesion) => { S.sesion = sesion; if (S.datos.nombre) return guardarYoYEntrar(); await cargarYo(); if (S.yo) return abrirInicio(); nav.ir('p-nombre'); },
});
async function guardarYoYEntrar() {
  const { data, error: e } = await sb.rpc('cliente_guardar', { p_nombre: S.datos.nombre, p_telefono: S.datos.tel });
  if (e) return error('clave', errorTexto(e));
  S.yo = data; localStorage.setItem(LOCAL, data.nombre);
  await abrirInicio();
}

sb.auth.onAuthStateChange((ev, s) => {
  S.sesion = s;
  if (ev === 'SIGNED_OUT') { S.yo = null; if (S.canal) sb.removeChannel(S.canal); mostrarHola(); }
});

/* ---------------- Inicio (ya registrado) ---------------- */
async function abrirInicio() {
  $('#ini-nombre').textContent = S.yo.nombre.split(' ')[0];
  $('#ag-sub').textContent = `${S.neg.nombre} · ${duracionTexto(S.neg.duracion)}`;
  await cargarCitas();
  nav.ir('p-inicio', { sube: true });
  escuchar();
}

async function cargarCitas() {
  const { data } = await sb.rpc('mis_reservas');
  S.citas = (data || []).filter((c) => c.negocio === S.neg.id);
  pintarCitas();
}
async function cargarOcupados() {
  const desde = new Date().toISOString();
  const hasta = enZona(sumarDias(hoyYmd(zona()), S.neg.dias_max + 1), '00:00', zona()).toISOString();
  const { data } = await sb.rpc('ocupados', { p_negocio: S.neg.id, p_desde: desde, p_hasta: hasta });
  S.ocupados = data || [];
}

function escuchar() {
  if (S.canal) sb.removeChannel(S.canal);
  S.canal = sb.channel('cli-' + S.sesion.user.id)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'reservas', filter: `cliente=eq.${S.sesion.user.id}` }, async (p) => {
      if (p.new.negocio !== S.neg.id) return;
      const antes = S.citas.find((c) => c.id === p.new.id);
      await cargarCitas();
      if (antes && antes.estado !== p.new.estado) {
        aviso(p.new.estado === 'confirmada' ? 'Tu cita fue confirmada' : p.new.estado === 'cancelada' ? 'Tu cita fue cancelada' : 'Tu cita se actualizó', 'calendario');
      } else if (antes && antes.inicio !== p.new.inicio) aviso('El negocio cambió tu cita', 'calendario');
    })
    .subscribe();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.yo) cargarCitas(); });

const ESTADO_C = { pendiente: ['Por confirmar', 'warn'], confirmada: ['Confirmada', 'ok'], cancelada: ['Cancelada', 'bad'], completada: ['Atendida', ''] };
function pintarCitas() {
  const ahora = new Date();
  const prox = S.citas.filter((c) => new Date(c.fin) > ahora || !c.visto_cliente).sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  if (!prox.length) { $('#mis-citas').innerHTML = ''; return; }
  $('#mis-citas').innerHTML = `<div class="mc-tit">Tus citas</div>` + prox.map((c, i) => {
    const ymd = partes(new Date(c.inicio), zona()).ymd;
    const [txt, cls] = ESTADO_C[c.estado];
    let avisoTxt = '';
    if (!c.visto_cliente && c.estado === 'cancelada') avisoTxt = `<div class="mc-aviso bad">${ico('alerta', 18)}<span>El negocio canceló esta cita.</span></div>`;
    else if (!c.visto_cliente && c.cambiada && c.inicio_anterior) avisoTxt = `<div class="mc-aviso">${ico('calendario', 18)}<span>El negocio cambió tu cita. Antes era el ${fechaCorta(partes(new Date(c.inicio_anterior), zona()).ymd)} a las ${hora(c.inicio_anterior, zona())}.</span></div>`;
    else if (!c.visto_cliente && c.estado === 'confirmada') avisoTxt = `<div class="mc-aviso">${ico('check', 18)}<span>El negocio confirmó tu cita.</span></div>`;
    const activa = (c.estado === 'pendiente' || c.estado === 'confirmada') && new Date(c.inicio) > ahora;
    return `<div class="mc ${!c.visto_cliente ? 'nueva' : ''}" style="--i:${i}">
      <div class="mc-cab"><div><div class="mc-fecha">${nombreDia(ymd, zona())}${['Hoy', 'Mañana'].includes(nombreDia(ymd, zona())) ? ` · ${fechaCorta(ymd)}` : ''}</div>
        <div class="mc-hora num">${hora(c.inicio, zona())} – ${hora(c.fin, zona())}</div></div><span class="pill ${cls}">${txt}</span></div>
      ${avisoTxt}
      <div class="mc-acc">
        ${!c.visto_cliente ? `<button class="btn azul chico" data-visto="${c.id}">Entendido</button>` : ''}
        ${S.neg.whatsapp ? `<button class="btn blanco chico" data-wa="${c.id}">${ico('mensaje', 18)}WhatsApp</button>` : ''}
        ${activa ? `<button class="btn rojo chico" data-cancelar="${c.id}">Cancelar cita</button>` : ''}
      </div></div>`;
  }).join('');
}
$('#mis-citas').onclick = async (e) => {
  const v = e.target.closest('[data-visto]');
  if (v) { await sb.rpc('cliente_visto', { p_id: v.dataset.visto }); return cargarCitas(); }
  const w = e.target.closest('[data-wa]');
  if (w) {
    const c = S.citas.find((x) => x.id === w.dataset.wa);
    const ymd = partes(new Date(c.inicio), zona()).ymd;
    return window.open(linkWa(S.neg.whatsapp, `Hola, soy ${S.yo.nombre}. Te escribo por mi cita del ${fechaLarga(ymd)} a las ${hora(c.inicio, zona())}.`), '_blank');
  }
  const x = e.target.closest('[data-cancelar]');
  if (x && await confirmar('¿Cancelar tu cita?', { si: 'Cancelar cita', no: 'No', peligro: true, detalle: 'El horario quedará libre para alguien más.' })) {
    const c = S.citas.find((y) => y.id === x.dataset.cancelar);
    const { error: er } = await sb.rpc('cliente_cancelar', { p_id: c.id });
    if (er) return aviso(errorTexto(er), 'alerta');
    await cargarCitas(); aviso('Cita cancelada', 'cerrar');
    const ymd = partes(new Date(c.inicio), zona()).ymd;
    if (S.neg.whatsapp && await confirmar('¿Le avisas al negocio?', { si: 'Avisar por WhatsApp', no: 'Ahora no' })) {
      window.open(linkWa(S.neg.whatsapp, `Hola, soy ${S.yo.nombre}. Cancelé mi cita del ${fechaLarga(ymd)} a las ${hora(c.inicio, zona())}.`), '_blank');
    }
  }
};

$('#b-salir').onclick = async () => {
  if (await confirmar('¿Salir de tu cuenta?', { si: 'Salir', peligro: true })) { localStorage.removeItem(LOCAL); await sb.auth.signOut(); }
};

/* ---------------- Panel para agendar ---------------- */
$('#b-agendar').onclick = async (ev) => {
  const btn = ev.currentTarget;
  await conCarga(btn.querySelector('.ag-flecha'), cargarOcupados);
  abrirAgenda();
};

function abrirAgenda() {
  let elegido = null, dia = null;
  const h = abrirHoja({
    titulo: 'Agenda tu cita', clase: 'ancha alta',
    cuerpo: `<div class="ap-tabs" data-tabs><span class="tinta-tab"></span><button class="on" data-t="dias">${ico('calendario', 18)}Elegir día</button><button data-t="chat">${ico('chispa', 18)}Asistente</button></div>
      <div class="agenda-panel">
        <div class="ap-lado ap-dias" data-lado="dias">
          <div class="sub-tit">Días disponibles</div><div class="dias" data-dias></div>
          <div data-horas-caja></div>
        </div>
        <div class="ap-lado ap-chat oculto" data-lado="chat"></div>
      </div>`,
    pie: `<div class="elegido"><div class="el-txt" data-el><small>Elige un día y una hora</small></div><button class="btn azul" data-sig disabled>Continuar</button></div>`,
  });
  const c = h.cuerpo, sig = h.pie.querySelector('[data-sig]');

  // Pestañas en celular
  c.querySelector('[data-tabs]').onclick = (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const t = b.dataset.t;
    c.querySelector('[data-tabs]').classList.toggle('der', t === 'chat');
    $$('[data-tabs] button', c).forEach((x) => x.classList.toggle('on', x === b));
    $$('[data-lado]', c).forEach((x) => x.classList.toggle('oculto', x.dataset.lado !== t));
    h.pie.style.display = t === 'chat' && matchMedia('(max-width:759px)').matches ? 'none' : '';
  };

  // Días: solo de hoy a lo que permite el negocio
  const hoy = hoyYmd(zona());
  const pintarDiasCli = () => {
    let html = '';
    for (let i = 0; i <= S.neg.dias_max; i++) {
      const ymd = sumarDias(hoy, i), dow = dowDe(ymd);
      const abierto = !!S.neg.horario?.[dow]?.on;
      const n = abierto ? espaciosDelDia(S.neg, ymd, S.ocupados).length : 0;
      html += `<button class="dia ${ymd === dia ? 'on' : ''} ${!abierto ? 'cerrado' : n ? '' : 'lleno'}" data-ymd="${ymd}" ${!abierto ? 'aria-disabled="true"' : ''}>
        <small>${DIAS_CORTOS[dow]}</small><b class="num">${+ymd.slice(8)}</b><span class="libres">${abierto ? (n ? n : 'lleno') : 'cerrado'}</span></button>`;
    }
    c.querySelector('[data-dias]').innerHTML = html;
  };
  const pintarHoras = () => {
    const caja = c.querySelector('[data-horas-caja]');
    if (!dia) { caja.innerHTML = `<div class="vacio" style="padding:36px 12px"><div class="vi">${ico('calendario', 26)}</div><b>Elige un día</b><span>Toca un día de arriba para ver sus horarios.</span></div>`; return; }
    const lista = espaciosDelDia(S.neg, dia, S.ocupados);
    caja.innerHTML = lista.length
      ? `<div class="horas-tit">Estos son los horarios disponibles</div><div class="horas-sub">${fechaLarga(dia)}</div>
         <div class="horas">${lista.map((s, i) => `<button class="hora entra ${elegido === s.ini.toISOString() ? 'on' : ''}" style="--i:${i}" data-ini="${s.ini.toISOString()}"><span class="num">${s.desde} – ${s.hasta}</span></button>`).join('')}</div>`
      : `<div class="vacio" style="padding:36px 12px"><div class="vi">${ico('reloj', 26)}</div><b>${S.neg.horario?.[dowDe(dia)]?.on ? 'Ya no hay lugares ese día' : 'Ese día no abre'}</b><span>Prueba con otro día o pregúntale al asistente.</span></div>`;
  };
  const actualizarPie = () => {
    const el = h.pie.querySelector('[data-el]');
    if (!elegido) { el.innerHTML = '<small>Elige un día y una hora</small>'; sig.disabled = true; return; }
    const ymd = partes(new Date(elegido), zona()).ymd;
    el.innerHTML = `<b>${nombreDia(ymd, zona())}${['Hoy', 'Mañana'].includes(nombreDia(ymd, zona())) ? ', ' + fechaCorta(ymd) : ''}</b><small class="num">${hora(elegido, zona())} – ${hora(new Date(new Date(elegido).getTime() + S.neg.duracion * 60000), zona())}</small>`;
    el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' });
    sig.disabled = false;
  };
  c.querySelector('[data-dias]').onclick = (e) => {
    const b = e.target.closest('.dia'); if (!b || b.classList.contains('cerrado')) return;
    dia = b.dataset.ymd; elegido = null;
    $$('.dia', c).forEach((x) => x.classList.toggle('on', x === b));
    pintarHoras(); actualizarPie();
  };
  c.querySelector('[data-horas-caja]').onclick = (e) => {
    const b = e.target.closest('.hora'); if (!b) return;
    elegido = b.dataset.ini;
    $$('.hora', c).forEach((x) => x.classList.toggle('on', x === b));
    actualizarPie();
  };
  // Elige solo el primer día con lugar
  for (let i = 0; i <= S.neg.dias_max; i++) {
    const ymd = sumarDias(hoy, i);
    if (espaciosDelDia(S.neg, ymd, S.ocupados).length) { dia = ymd; break; }
  }
  pintarDiasCli(); pintarHoras();
  setTimeout(() => { const d = c.querySelector('.dia.on'); if (d) d.parentElement.scrollTo({ left: d.offsetLeft - 8, behavior: 'smooth' }); }, 350);

  // Asistente al lado
  new Asistente(c.querySelector('[data-lado="chat"]'), {
    neg: S.neg, nombre: S.yo.nombre.split(' ')[0], whatsapp: S.neg.whatsapp,
    ocupados: () => S.ocupados,
    refrescar: async () => { await cargarOcupados(); pintarDiasCli(); pintarHoras(); },
    reservar: (ini) => reservar(ini, '', 'ia'),
    alReservar: (r) => mostrarListo(h, r),
  });

  sig.onclick = () => confirmarPaso(h, elegido, async () => { await cargarOcupados(); dia = partes(new Date(elegido), zona()).ymd; elegido = null; pintarDiasCli(); pintarHoras(); actualizarPie(); });
}

async function reservar(ini, nota, origen) {
  const { data, error: e } = await sb.rpc('reservar', { p_negocio: S.neg.id, p_inicio: ini, p_nota: nota, p_origen: origen });
  if (e) throw e;
  await Promise.all([cargarOcupados(), cargarCitas()]);
  return data;
}

// Paso de confirmar (dentro del mismo panel)
function confirmarPaso(h, ini, alFallar) {
  const ymd = partes(new Date(ini), zona()).ymd;
  const fin = new Date(new Date(ini).getTime() + S.neg.duracion * 60000);
  h.hoja.querySelector('.hoja-top h2').textContent = 'Confirma tu cita';
  h.cuerpo.innerHTML = `<div style="max-width:520px;margin:0 auto;animation:eEntra .45s var(--ease) both">
    <div class="resumen-cita"><div class="rc-fecha">${fechaLarga(ymd)}</div><div class="rc-hora num">${hora(ini, zona())} – ${hora(fin, zona())} · ${duracionTexto(S.neg.duracion)}</div>
      <div class="rc-neg"><span class="ini-neg-ico">${ico(giroIcono(S.neg.giro), 20)}</span>${esc(S.neg.nombre)}</div></div>
    <label class="campo"><span>¿Algo que deba saber el negocio? (opcional)</span><textarea class="input" data-nota maxlength="300" placeholder="Nota"></textarea></label>
    <div class="aviso-error" data-err></div></div>`;
  h.pie.innerHTML = `<button class="btn blanco" data-atras>Cambiar</button><button class="btn azul" data-ok>Confirmar reserva</button>`;
  h.pie.querySelector('[data-atras]').onclick = () => { h.hoja.querySelector('.hoja-top h2').textContent = 'Agenda tu cita'; h.cerrar(); setTimeout(abrirAgenda, 300); };
  const ok = h.pie.querySelector('[data-ok]');
  ok.onclick = () => conCarga(ok, async () => {
    try {
      const r = await reservar(ini, h.cuerpo.querySelector('[data-nota]').value.trim(), 'app');
      mostrarListo(h, r);
    } catch (e) {
      h.cuerpo.querySelector('[data-err]').textContent = errorTexto(e);
      if (/OCUPADO/.test(e.message)) {
        await espera(1400);
        h.cerrar(); await alFallar(); setTimeout(abrirAgenda, 300);
      }
    }
  });
}

// Listo: guardada y lista para mandarse por WhatsApp
function mostrarListo(h, r) {
  const ymd = partes(new Date(r.inicio), zona()).ymd;
  const cuando = `${fechaLarga(ymd)} a las ${hora(r.inicio, zona())}`;
  h.hoja.querySelector('.hoja-top h2').textContent = '';
  h.cuerpo.innerHTML = `<div class="listo">
    <div class="listo-circ"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>
    <h2 class="t-lg">¡Listo, ${esc(S.yo.nombre.split(' ')[0])}!</h2>
    <p class="t-sub">Tu reserva para el ${cuando} quedó guardada. Mándala por WhatsApp para completarla.</p>
    ${S.neg.whatsapp ? `<button class="btn azul" data-wa>${ico('mensaje', 20)}Enviar por WhatsApp para completar tu reserva</button>` : ''}
    <button class="btn blanco" data-fin>Listo</button></div>`;
  h.pie && (h.pie.style.display = 'none');
  const texto = `Hola, soy ${S.yo.nombre}. Acabo de reservar una cita en ${S.neg.nombre} para el ${cuando} (${duracionTexto(S.neg.duracion)}).${r.nota ? `\nNota: ${r.nota}` : ''}\nMi WhatsApp: ${S.yo.telefono || ''}`;
  const wa = h.cuerpo.querySelector('[data-wa]');
  if (wa) wa.onclick = () => window.open(linkWa(S.neg.whatsapp, texto), '_blank');
  h.cuerpo.querySelector('[data-fin]').onclick = () => h.cerrar();
}
