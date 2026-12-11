/* ==========================================================
   Panel del administrador
   ========================================================== */
const sb = rvCliente('admin');
const nav = Navegador();
const S = { resumen: null, negocios: [], filtro: 'todos', q: '' };

pintarIconos();

(async function inicio() {
  const { data } = await sb.auth.getSession();
  if (data.session) await revisarAcceso(true);
  else nav.ir('p-entrar', { sube: true });
  $('#carga').classList.add('fuera');
})();

async function revisarAcceso() {
  const { data } = await sb.rpc('es_admin');
  if (data === true) { await cargar(); nav.ir('p-panel', { sube: true }); }
  else nav.ir('p-sinacceso', { sube: true });
}

$('#f-entrar').onsubmit = (e) => {
  e.preventDefault();
  const c = $('#i-correo').value.trim(), k = $('#i-clave').value;
  if (!correoValido(c)) { $('#err').textContent = 'Escribe un correo válido.'; return; }
  if (k.length < 6) { $('#err').textContent = 'Mínimo 6 caracteres.'; return; }
  $('#err').textContent = '';
  conCarga($('#b-entrar'), async () => {
    try {
      const r = await entrarOCrear(sb, c, k, { panel: 'admin' });
      if (r.confirmar) { $('#err').textContent = 'Confirma tu correo con el enlace que te mandamos y vuelve a tocar Entrar.'; return; }
      await revisarAcceso();
    } catch (er) { $('#err').textContent = errorTexto(er); }
  });
};
const salir = async () => { await sb.auth.signOut(); nav.ir('p-entrar', { atras: true }); };
$('#b-salir').onclick = async () => { if (await confirmar('¿Salir del panel?', { si: 'Salir', peligro: true })) salir(); };
$('#b-salir2').onclick = salir;
$('#b-recargar').onclick = (e) => conCarga(e.currentTarget, async () => { await cargar(); aviso('Actualizado'); });

async function cargar() {
  const [r, n] = await Promise.all([sb.rpc('admin_resumen'), sb.rpc('admin_negocios')]);
  if (r.error) { aviso(errorTexto(r.error), 'alerta'); return; }
  S.resumen = r.data; S.negocios = n.data || [];
  $('#adm-fecha').textContent = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  pintar();
}

const fmtFecha = (f) => f ? new Date(f).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const diasPara = (f) => Math.ceil((new Date(f) - Date.now()) / 864e5);

function pintar() {
  const r = S.resumen;
  const pct = r.negocios ? Math.round(r.pro / r.negocios * 100) : 0;
  const kpis = [
    ['negocio', 'Negocios registrados', Number(r.negocios).toLocaleString('es-MX'), `+${r.negocios_mes} este mes`],
    ['corona', 'Con plan Pro', r.pro, `${pct}% del total`, true],
    ['dinero', 'Ingresos del mes', dinero(r.ingreso_mes), 'Pagos cobrados', true],
    ['grafica', 'Ingresos totales', dinero(r.ingreso_total), 'Desde el inicio'],
    ['reloj', 'Ingreso mensual', dinero(r.pro * RV.precioPro), `${r.pro} × ${dinero(RV.precioPro)}`],
    ['calendario', 'Reservas del mes', Number(r.reservas_mes).toLocaleString('es-MX'), `${r.clientes} clientes registrados`],
  ];
  $('#kpis').innerHTML = kpis.map(([i, t, v, s, az], n) => `<div class="kpi" style="--i:${n}">
    <div class="kpi-cab"><span class="${az ? 'azul' : ''}">${ico(i, 16)}</span>${t}</div><b class="num">${v}</b><small>${s}</small></div>`).join('');

  // Ingresos por mes
  const meses = r.ingresos || [];
  const max = Math.max(1, ...meses.map((m) => +m.monto));
  $('#ingresos').innerHTML = `<div class="caja-cab"><h2 class="t-md">Ingresos</h2><small>Últimos 6 meses</small></div>
    <div class="barras">${meses.map((m, i) => {
      const [y, mm] = m.mes.split('-').map(Number);
      return `<div class="barra ${i === meses.length - 1 ? 'ult' : ''}"><i data-h="${Math.max(3, +m.monto / max * 100)}"><b class="num">${+m.monto ? dinero(m.monto) : ''}</b></i><small>${MESES[mm - 1].slice(0, 3)}</small></div>`;
    }).join('')}</div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => $$('#ingresos .barra i').forEach((b) => { b.style.height = b.dataset.h + '%'; })));

  // Por vencer
  const vencen = S.negocios.filter((n) => n.pro).sort((a, b) => new Date(a.plan_vence) - new Date(b.plan_vence)).slice(0, 6);
  $('#vencen').innerHTML = `<div class="caja-cab"><h2 class="t-md">Próximos vencimientos</h2><small>${r.vencen_7} en 7 días</small></div>`
    + (vencen.length ? vencen.map((n) => {
      const d = diasPara(n.plan_vence);
      return `<div class="venc"><div class="venc-txt"><b>${esc(n.nombre)}</b><small>Vence el ${fmtFecha(n.plan_vence)}</small></div>
        <span class="pill ${d <= 7 ? 'warn' : 'azul'}">${d <= 0 ? 'Hoy' : d === 1 ? '1 día' : d + ' días'}</span></div>`;
    }).join('') : `<div class="vacio" style="padding:28px 8px"><div class="vi">${ico('corona', 24)}</div><b>Sin planes Pro todavía</b></div>`);

  pintarTabla();
}

function pintarTabla() {
  const q = S.q.toLowerCase();
  let l = S.negocios.filter((n) => !q || n.nombre.toLowerCase().includes(q) || (n.correo || '').toLowerCase().includes(q) || (n.giro || '').toLowerCase().includes(q));
  if (S.filtro === 'pro') l = l.filter((n) => n.pro);
  if (S.filtro === 'basico') l = l.filter((n) => !n.pro);
  if (S.filtro === 'vence') l = l.filter((n) => n.pro && diasPara(n.plan_vence) <= 7);
  $('#tabla').innerHTML = `<div class="t-fila t-cab"><span>Negocio</span><span>Plan</span><span class="t-col-pc">Vence</span><span class="t-col-pc">Reservas mes</span><span class="t-col-pc">Pagado</span><span class="t-col-pc">Registro</span></div>`
    + (l.length ? l.map((n, i) => `<button class="t-fila" data-id="${n.id}" style="--i:${Math.min(i, 20)}">
      <span class="t-n"><b>${esc(n.nombre)}</b><small>${esc(n.correo || '')}${n.giro ? ' · ' + esc(n.giro) : ''}</small></span>
      <span class="t-c">${n.pro ? '<span class="pill azul">Pro</span>' : '<span class="pill">Básico</span>'}</span>
      <span class="t-c t-col-pc num">${n.pro ? fmtFecha(n.plan_vence) : '—'}</span>
      <span class="t-c t-col-pc num">${n.reservas_mes}${n.pro ? '' : ` <small>de ${RV.limiteBasico}</small>`}</span>
      <span class="t-c t-col-pc num">${dinero(n.pagado)}</span>
      <span class="t-c t-col-pc num">${fmtFecha(n.creado)}</span></button>`).join('')
      : `<div class="vacio"><div class="vi">${ico('negocio', 24)}</div><b>Sin negocios</b><span>${S.negocios.length ? 'Nada coincide con la búsqueda.' : 'Aquí aparecerán los negocios que se registren.'}</span></div>`);
}

$('#i-buscar').oninput = (e) => { S.q = e.target.value.trim(); pintarTabla(); };
$('#filtros').onclick = (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  S.filtro = b.dataset.f; $$('#filtros .chip').forEach((x) => x.classList.toggle('on', x === b)); pintarTabla();
};
$('#tabla').onclick = (e) => {
  const f = e.target.closest('.t-fila[data-id]'); if (!f) return;
  const n = S.negocios.find((x) => x.id === f.dataset.id);
  let plan = n.pro ? 'pro' : 'basico';
  const base = n.pro ? new Date(n.plan_vence) : new Date(Date.now() + 30 * 864e5);
  const h = abrirHoja({
    titulo: esc(n.nombre),
    cuerpo: `<div class="renglones" style="border:1px solid var(--silver);border-radius:16px;margin-bottom:16px">
        ${[['Correo', esc(n.correo || '—')], ['Giro', esc(n.giro || '—')], ['Registro', fmtFecha(n.creado)], ['Reservas este mes', n.reservas_mes], ['Total pagado', dinero(n.pagado)], ['Plan', n.pro ? `Pro hasta el ${fmtFecha(n.plan_vence)}` : 'Básico']]
          .map(([a, b]) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:12px 15px;border-bottom:1px solid var(--pearl)"><span style="color:var(--slate)">${a}</span><b style="font-weight:600;text-align:right">${b}</b></div>`).join('')}
      </div>
      <div class="sub-tit" style="font-size:12.5px;font-weight:700;color:var(--slate);margin:0 0 9px">Cambiar plan a mano</div>
      <div class="chips" data-p><button class="chip ${plan === 'basico' ? 'on' : ''}" data-v="basico">Básico</button><button class="chip ${plan === 'pro' ? 'on' : ''}" data-v="pro">Pro</button></div>
      <label class="campo" data-vence style="margin-top:14px" ${plan === 'pro' ? '' : 'hidden'}><span>Vence el</span><input class="input" type="date" value="${base.toISOString().slice(0, 10)}"></label>
      <p class="t-mini" style="margin-top:8px">Los pagos con Stripe lo activan y renuevan solos. Esto es para regalar o corregir.</p>`,
    pie: '<button class="btn azul">Guardar</button>',
  });
  h.cuerpo.querySelector('[data-p]').onclick = (ev) => {
    const c = ev.target.closest('.chip'); if (!c) return;
    plan = c.dataset.v; $$('[data-p] .chip', h.cuerpo).forEach((x) => x.classList.toggle('on', x === c));
    h.cuerpo.querySelector('[data-vence]').hidden = plan !== 'pro';
  };
  const g = h.pie.querySelector('.btn');
  g.onclick = () => conCarga(g, async () => {
    const d = h.cuerpo.querySelector('[data-vence] input').value;
    const { error: er } = await sb.rpc('admin_plan', { p_negocio: n.id, p_plan: plan, p_vence: plan === 'pro' ? new Date(d + 'T23:59:00').toISOString() : null });
    if (er) return aviso(errorTexto(er), 'alerta');
    h.cerrar(); await cargar(); aviso('Plan actualizado');
  });
};
