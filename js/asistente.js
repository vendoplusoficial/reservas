/* ==========================================================
   Asistente para agendar
   Entiende lo que escribe el cliente (días, horas, "lo antes
   posible", "en la tarde"...) y SOLO responde con lo que hay
   guardado en la app: horario, duración y horarios libres.
   No inventa precios, direcciones ni nada que no exista.
   ========================================================== */
(function () {
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const sin = (t) => cap(t.replace(/,$/, ''));
  const FRASES = {
    clasico: {
      hola: (n, neg) => `Hola ${n}, soy el asistente de ${neg}. ¿Para qué día quieres tu cita?`,
      libres: (dia) => `Para ${dia} tengo estos horarios libres:`,
      propongo: (dia, h) => `Tengo libre ${dia} a las ${h}. ¿La agendo?`,
      cerca: (h) => `A las ${h} ya no hay lugar. Lo más cercano:`,
      lleno: (dia) => `${cap(dia)} ya está lleno.`,
      cerrado: (dia) => `${cap(dia)} el negocio no abre.`,
      otrosDias: 'Estos días sí tienen lugar:',
      nada: 'Por ahora no hay horarios libres. Escríbele al negocio por WhatsApp.',
      listo: (dia, h) => `Listo, tu cita quedó guardada para ${dia} a las ${h}.`,
      noEntiendo: 'No te entendí bien. Puedes decirme un día y una hora, por ejemplo "mañana a las 5" o "el viernes en la tarde".',
      sinDato: 'Esa información no la tengo en la app. Pregúntale directo al negocio por WhatsApp.',
      gracias: 'Con gusto. Si necesitas otra cita, aquí estoy.',
      cancelar: 'Para cancelar, cierra esta ventana y en "Tus citas" toca "Cancelar cita".',
      otra: '¿Qué otro día u hora te queda?',
    },
    amigable: {
      hola: (n, neg) => `¡Hola ${n}! Qué gusto verte por aquí. Cuéntame qué día te queda y te busco lugar en ${neg}.`,
      libres: (dia) => `¡Va! Para ${dia} tengo:`,
      propongo: (dia, h) => `¡Encontré lugar! ${cap(dia)} a las ${h}. ¿Te la aparto?`,
      cerca: (h) => `Uy, a las ${h} ya no hay. Pero mira, tengo estos cerquita:`,
      lleno: (dia) => `Uy, ${dia} ya se llenó.`,
      cerrado: (dia) => `${cap(dia)} no abrimos, perdón.`,
      otrosDias: 'Pero estos días sí hay lugar:',
      nada: 'Ahorita no hay lugares libres. Escríbenos por WhatsApp y vemos cómo le hacemos.',
      listo: (dia, h) => `¡Listo! Te esperamos ${dia} a las ${h}.`,
      noEntiendo: 'Perdón, no te entendí. Dime algo como "mañana a las 5" o "el viernes en la tarde".',
      sinDato: 'Eso no lo tengo aquí, pero escríbenos por WhatsApp y te decimos.',
      gracias: '¡A ti! Aquí estoy para lo que necesites.',
      cancelar: 'Para cancelar, cierra esta ventana y en "Tus citas" toca "Cancelar cita".',
      otra: '¡Claro! ¿Qué otro día u hora te late?',
    },
    formal: {
      hola: (n, neg) => `Buen día, ${n}. Con gusto le ayudo a agendar su cita en ${neg}. ¿Qué día le conviene?`,
      libres: (dia) => `Para ${dia} contamos con los siguientes horarios:`,
      propongo: (dia, h) => `Contamos con disponibilidad ${dia} a las ${h}. ¿Desea que la agende?`,
      cerca: (h) => `Lamentablemente a las ${h} no hay disponibilidad. Le ofrezco:`,
      lleno: (dia) => `${cap(dia)} ya no contamos con disponibilidad.`,
      cerrado: (dia) => `${cap(dia)} el establecimiento permanece cerrado.`,
      otrosDias: 'Le sugiero los siguientes días:',
      nada: 'Por el momento no hay disponibilidad. Le sugerimos comunicarse por WhatsApp.',
      listo: (dia, h) => `Su cita quedó registrada para ${dia} a las ${h}.`,
      noEntiendo: 'Disculpe, no comprendí. Puede indicarme un día y una hora, por ejemplo "mañana a las 5".',
      sinDato: 'No cuento con esa información. Le sugiero consultarlo directamente por WhatsApp.',
      gracias: 'Es un placer. Quedo a sus órdenes.',
      cancelar: 'Para cancelar, cierre esta ventana y en "Tus citas" elija "Cancelar cita".',
      otra: '¿Qué otro día u horario le conviene?',
    },
    breve: {
      hola: (n) => `Hola ${n}. ¿Qué día?`,
      libres: (dia) => `${sin(dia)}:`,
      propongo: (dia, h) => `${sin(dia)}, ${h}. ¿Agendo?`,
      cerca: (h) => `${h} ocupado. Opciones:`,
      lleno: (dia) => `${sin(dia)}: lleno.`,
      cerrado: (dia) => `${sin(dia)}: cerrado.`,
      otrosDias: 'Días con lugar:',
      nada: 'Sin lugares. Escribe por WhatsApp.',
      listo: (dia, h) => `Listo: ${dia.replace(/,$/, '')} ${h}.`,
      noEntiendo: 'No entendí. Ej.: "mañana a las 5".',
      sinDato: 'No tengo ese dato. Pregunta por WhatsApp.',
      gracias: 'De nada.',
      cancelar: 'Cancela en "Tus citas".',
      otra: '¿Otro día u hora?',
    },
  };

  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!,]/g, ' ').replace(/\s+/g, ' ').trim();
  const SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  class Asistente {
    constructor(raiz, op) {
      this.r = raiz; this.op = op; this.neg = op.neg;
      this.z = this.neg.zona || ZONA;
      this.f = FRASES[this.neg.estilo_ia] || FRASES.clasico;
      this.propuesta = null; this.ultimoDia = null; this.ocupado = false;
      raiz.innerHTML = `<div class="chat">
        <div class="chat-cab"><span class="chat-av">${ico('chispa', 20)}</span><div><b>Asistente</b><small>Te ayuda a encontrar lugar</small></div></div>
        <div class="chat-msgs" data-msgs></div>
        <form class="chat-pie" data-f><input class="input" data-i maxlength="200" autocomplete="off" placeholder="Escribe un día y una hora"><button aria-label="Enviar">${ico('enviar', 20)}</button></form>
        <div class="chat-nota">Solo usa los horarios reales del negocio.</div></div>`;
      this.m = raiz.querySelector('[data-msgs]');
      this.i = raiz.querySelector('[data-i]');
      raiz.querySelector('[data-f]').onsubmit = (e) => { e.preventDefault(); const t = this.i.value.trim(); if (t) { this.i.value = ''; this.oir(t); } };
      this.m.onclick = (e) => { const b = e.target.closest('[data-op]'); if (b && !this.ocupado) this.opcion(JSON.parse(b.dataset.op), b.textContent); };
      this.decir(this.f.hola(this.op.nombre, this.neg.nombre), [
        { t: 'Lo antes posible', a: 'asap' }, { t: 'Mañana', a: 'dia', ymd: sumarDias(hoyYmd(this.z), 1) },
        { t: 'Este fin de semana', a: 'texto', v: 'este fin de semana' }, { t: '¿Qué horario tienen?', a: 'texto', v: 'que horario tienen' },
      ], 250);
    }

    /* ---- Pintar ---- */
    burbuja(txt, quien) {
      const d = document.createElement('div'); d.className = 'msg ' + quien; d.textContent = txt;
      this.m.appendChild(d); this.bajar();
    }
    opciones(ops) {
      if (!ops?.length) return;
      const d = document.createElement('div'); d.className = 'msg-ops';
      d.innerHTML = ops.map((o) => `<button class="chip ${o.azul ? 'azul' : ''}" data-op='${esc(JSON.stringify(o))}'>${esc(o.t)}</button>`).join('');
      this.m.appendChild(d); this.bajar();
    }
    bajar() { requestAnimationFrame(() => { this.m.scrollTop = this.m.scrollHeight; }); }
    async decir(txt, ops, demora) {
      this.ocupado = true;
      const e = document.createElement('div'); e.className = 'escribiendo'; e.innerHTML = '<i></i><i></i><i></i>';
      this.m.appendChild(e); this.bajar();
      await espera(demora ?? Math.min(900, 380 + txt.length * 6));
      e.remove();
      this.burbuja(txt, 'bot'); this.opciones(ops);
      this.ocupado = false;
    }

    /* ---- Datos reales ---- */
    libres(ymd) { return espaciosDelDia(this.neg, ymd, this.op.ocupados()); }
    diasPosibles() { const h = hoyYmd(this.z), l = []; for (let i = 0; i <= this.neg.dias_max; i++) l.push(sumarDias(h, i)); return l; }
    diaTxt(ymd) {
      const h = hoyYmd(this.z);
      if (ymd === h) return `hoy, ${fechaLarga(ymd)},`;
      if (ymd === sumarDias(h, 1)) return `mañana, ${fechaLarga(ymd)},`;
      return `el ${fechaLarga(ymd)}`;
    }
    abierto(ymd) { return !!this.neg.horario?.[dowDe(ymd)]?.on; }
    horarioTexto() {
      const orden = [1, 2, 3, 4, 5, 6, 0];
      const on = orden.filter((d) => this.neg.horario?.[d]?.on);
      if (!on.length) return 'El negocio no tiene horario configurado.';
      const lineas = on.map((d) => { const x = this.neg.horario[d]; return `${DIAS[d].charAt(0).toUpperCase() + DIAS[d].slice(1)}: ${x.a} a ${x.b === '23:59' ? '24:00' : x.b}`; });
      return `Este es el horario:\n${lineas.join('\n')}\nCada cita dura ${duracionTexto(this.neg.duracion)}.`;
    }
    opsSlots(lista, max = 8) { return lista.slice(0, max).map((s) => ({ t: s.desde, a: 'slot', ini: s.ini.toISOString(), ymd: s.ymd })); }
    opsDias(desde, max = 3, parte = null) {
      const out = [];
      for (const ymd of this.diasPosibles()) {
        if (desde && ymd < desde) continue;
        if (filtrarParte(this.libres(ymd), parte).length) out.push({ t: nombreDia(ymd, this.z), a: 'dia', ymd, parte });
        if (out.length >= max) break;
      }
      return out;
    }

    /* ---- Escuchar ---- */
    opcion(o, texto) {
      this.burbuja(texto, 'yo');
      if (o.a === 'asap') return this.buscar({ asap: true }, {});
      if (o.a === 'dia') return this.buscar({ ymd: o.ymd }, { parte: o.parte });
      if (o.a === 'texto') return this.oir(o.v, true);
      if (o.a === 'slot') return this.proponer(o.ymd, o.ini);
      if (o.a === 'si') return this.agendar();
      if (o.a === 'otra') { this.propuesta = null; return this.decir(this.f.otra, this.opsDias(null, 4)); }
    }

    async oir(texto, yaPintado) {
      if (this.ocupado) return;
      if (!yaPintado) this.burbuja(texto, 'yo');
      const n = norm(texto);
      if (this.propuesta && /^(si|va|ok|okay|dale|claro|perfecto|esa|esta bien|de acuerdo|agendala|agendalo|apartala|confirmo|confirmar|sale|listo|por favor|si por favor)\b/.test(n)) return this.agendar();
      if (this.propuesta && /^(no|nel|mejor no|otra|otro)\b/.test(n) && !leerFecha(n, this.z) && !leerHora(n).min) { this.propuesta = null; return this.decir(this.f.otra, this.opsDias(null, 4)); }
      if (/\b(precio|cuesta|cuestan|costo|cobran|cuanto es|cuanto sale|direccion|donde estan|donde queda|ubicacion|como llego|estacionamiento|tarjeta|efectivo)\b/.test(n)) {
        return this.decir(this.f.sinDato, this.op.whatsapp ? [{ t: 'Escribir por WhatsApp', a: 'texto', v: '__wa' }] : []);
      }
      if (n === '__wa') { window.open(linkWa(this.op.whatsapp, `Hola, tengo una pregunta sobre ${this.neg.nombre}.`), '_blank'); return; }
      if (/\bcancel/.test(n)) return this.decir(this.f.cancelar);
      if (/\b(gracias|grax|thank)\b/.test(n)) return this.decir(this.f.gracias);
      const fecha = leerFecha(n, this.z), hora = leerHora(n);
      if (!fecha && !hora.min && !hora.parte && /\b(horario|horarios|abren|cierran|abiertos|que dias|a que hora)\b/.test(n)) return this.decir(this.horarioTexto());
      if (!fecha && !hora.min && /\b(cuanto dura|cuanto tiempo|duracion|cuanto tarda)\b/.test(n)) return this.decir(`Cada cita dura ${duracionTexto(this.neg.duracion)}.`);
      if (fecha || hora.min != null || hora.parte) return this.buscar(fecha || { asap: true }, hora);
      if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|que tal|hey)\b/.test(n)) return this.decir(this.f.hola(this.op.nombre, this.neg.nombre), this.opsDias(null, 3));
      return this.decir(this.f.noEntiendo, [{ t: 'Lo antes posible', a: 'asap' }, ...this.opsDias(null, 2)]);
    }

    async buscar(fecha, hora) {
      const parte = hora.parte || null;
      // Sin día exacto: el primero que tenga lugar (y a la hora pedida si la dijo)
      if (fecha.asap) {
        for (const ymd of this.diasPosibles()) {
          let l = filtrarParte(this.libres(ymd), parte);
          if (hora.min != null) l = porHora(l, hora);
          if (l.length) {
            if (hora.min != null || fecha.asap) return this.proponer(ymd, l[0].ini.toISOString());
          }
        }
        return this.decir(this.f.nada);
      }
      const ymd = fecha.ymd;
      this.ultimoDia = ymd;
      const dtxt = this.diaTxt(ymd);
      if (ymd < hoyYmd(this.z) || ymd > sumarDias(hoyYmd(this.z), this.neg.dias_max)) {
        return this.decir(`Solo puedo agendar de hoy a ${this.neg.dias_max} días.`, this.opsDias(null, 3, parte));
      }
      if (!this.abierto(ymd)) return this.decir(this.f.cerrado(dtxt), this.opsDias(ymd, 3, parte).length ? this.opsDias(ymd, 3, parte) : this.opsDias(null, 3, parte));
      const todas = this.libres(ymd);
      const lista = filtrarParte(todas, parte);
      if (!lista.length) {
        const otros = this.opsDias(sumarDias(ymd, 1), 3, parte);
        return this.decir(todas.length ? `${this.f.lleno(dtxt)} ${this.f.otrosDias}` : `${this.f.lleno(dtxt)}${otros.length ? ' ' + this.f.otrosDias : ''}`,
          todas.length && parte ? this.opsSlots(todas, 6) : otros);
      }
      if (hora.min != null) {
        const exacta = lista.find((s) => aMin(s.desde) === hora.min);
        if (exacta && !hora.rel) return this.proponer(ymd, exacta.ini.toISOString());
        const filtrada = porHora(lista, hora);
        if (hora.rel && filtrada.length) return this.decir(this.f.libres(dtxt), this.opsSlots(filtrada));
        const cerca = [...lista].sort((a, b) => Math.abs(aMin(a.desde) - hora.min) - Math.abs(aMin(b.desde) - hora.min)).slice(0, 3)
          .sort((a, b) => a.ini - b.ini);
        return this.decir(this.f.cerca(deMin(hora.min)), this.opsSlots(cerca));
      }
      return this.decir(this.f.libres(dtxt), this.opsSlots(lista, 10));
    }

    proponer(ymd, ini) {
      this.propuesta = { ymd, ini };
      return this.decir(this.f.propongo(this.diaTxt(ymd), hora(ini, this.z)), [{ t: 'Sí, agendar', a: 'si', azul: true }, { t: 'Otra hora', a: 'otra' }]);
    }

    async agendar() {
      const p = this.propuesta; if (!p) return;
      this.propuesta = null; this.ocupado = true;
      const e = document.createElement('div'); e.className = 'escribiendo'; e.innerHTML = '<i></i><i></i><i></i>';
      this.m.appendChild(e); this.bajar();
      try {
        const r = await this.op.reservar(p.ini);
        e.remove(); this.ocupado = false;
        this.burbuja(this.f.listo(this.diaTxt(p.ymd), hora(p.ini, this.z)), 'bot');
        setTimeout(() => this.op.alReservar(r), 700);
      } catch (err) {
        e.remove(); this.ocupado = false;
        await this.op.refrescar();
        const msg = errorTexto(err);
        const l = this.libres(p.ymd);
        this.decir(msg, l.length ? this.opsSlots(l, 6) : this.opsDias(null, 3));
      }
    }
  }

  function filtrarParte(lista, parte) {
    if (!parte) return lista;
    return lista.filter((s) => {
      const m = aMin(s.desde);
      if (parte === 'manana') return m < 12 * 60;
      if (parte === 'tarde') return m >= 12 * 60 && m < 19 * 60;
      if (parte === 'noche') return m >= 19 * 60;
      return true;
    });
  }
  function porHora(lista, h) {
    if (h.min == null) return lista;
    if (h.rel === 'despues') return lista.filter((s) => aMin(s.desde) >= h.min);
    if (h.rel === 'antes') return lista.filter((s) => aMin(s.desde) + 0 < h.min);
    return lista.filter((s) => aMin(s.desde) === h.min);
  }

  // Día que pide el cliente
  function leerFecha(n, z) {
    const hoy = hoyYmd(z);
    const t = n.replace(/\b(en|por|de|a) la manana\b/g, ' ').replace(/\bmananas\b/g, ' ');
    if (/\bpasado manana\b/.test(t)) return { ymd: sumarDias(hoy, 2) };
    if (/\b(lo antes posible|cuanto antes|lo mas pronto|mas pronto|lo mas rapido|primer (lugar|horario|espacio|hueco)|cuando haya|ahorita|el primero)\b/.test(n)) return { asap: true };
    if (/\bmanana\b/.test(t)) return { ymd: sumarDias(hoy, 1) };
    if (/\bhoy\b/.test(t)) return { ymd: hoy };
    const dm = t.match(/\b(\d{1,2})\s*(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\b/);
    if (dm) {
      const mes = MES.indexOf(dm[2] === 'setiembre' ? 'septiembre' : dm[2]) + 1;
      let y = +hoy.slice(0, 4);
      let ymd = `${y}-${String(mes).padStart(2, '0')}-${String(+dm[1]).padStart(2, '0')}`;
      if (ymd < hoy) ymd = `${y + 1}${ymd.slice(4)}`;
      return { ymd };
    }
    const sl = t.match(/\b(\d{1,2})\/(\d{1,2})\b/);
    if (sl) {
      let y = +hoy.slice(0, 4);
      let ymd = `${y}-${String(+sl[2]).padStart(2, '0')}-${String(+sl[1]).padStart(2, '0')}`;
      if (ymd < hoy) ymd = `${y + 1}${ymd.slice(4)}`;
      return { ymd };
    }
    const ds = t.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/);
    if (ds) {
      let dif = (SEMANA.indexOf(ds[1]) - dowDe(hoy) + 7) % 7;
      if (dif === 0 && /\b(proximo|siguiente|que viene|otro)\b/.test(t)) dif = 7;
      return { ymd: sumarDias(hoy, dif) };
    }
    if (/\bfin de semana\b/.test(t)) {
      const dif = (6 - dowDe(hoy) + 7) % 7;
      return { ymd: sumarDias(hoy, dowDe(hoy) === 0 ? 0 : dif) };
    }
    const dd = t.match(/\b(?:el|dia)\s+(\d{1,2})\b(?!\s*(?:[:.]\d|am|pm|hrs|horas|de la))/);
    if (dd && +dd[1] >= 1 && +dd[1] <= 31) {
      let [y, m] = hoy.split('-').map(Number);
      let ymd = `${y}-${String(m).padStart(2, '0')}-${String(+dd[1]).padStart(2, '0')}`;
      if (ymd < hoy) { m++; if (m > 12) { m = 1; y++; } ymd = `${y}-${String(m).padStart(2, '0')}-${String(+dd[1]).padStart(2, '0')}`; }
      return { ymd };
    }
    return null;
  }

  // Hora que pide el cliente
  function leerHora(n) {
    let parte = null;
    if (/\b(en|por|de) la manana\b|\btemprano\b|\bmananas\b/.test(n)) parte = 'manana';
    if (/\btarde\b/.test(n)) parte = 'tarde';
    if (/\bnoche\b/.test(n)) parte = 'noche';
    let rel = null;
    if (/\b(despues de|desde|a partir de)\b/.test(n)) rel = 'despues';
    if (/\bantes de\b/.test(n)) rel = 'antes';
    if (/\bmediodia\b/.test(n)) return { min: 12 * 60, parte: null, rel };
    let m = n.match(/\b(?:a las|a la|las|la|tipo|como a las|despues de las|antes de las|desde las|para las|a partir de las)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(y media|y cuarto)?\s*(am|pm|a m|p m|hrs|horas|h)?\b/)
      || n.match(/\b(\d{1,2})[:.](\d{2})\s*()?(am|pm|a m|p m|hrs|h)?\b/)
      || n.match(/\b(\d{1,2})()\s*()?(am|pm|a m|p m|hrs)\b/);
    if (!m) return { min: null, parte, rel };
    let h = +m[1]; const mi = m[2] ? +m[2] : m[3] === 'y media' ? 30 : m[3] === 'y cuarto' ? 15 : 0;
    const suf = (m[4] || '').replace(/\s/g, '');
    if (h > 23 || mi > 59) return { min: null, parte, rel };
    if (suf === 'pm' && h < 12) h += 12;
    else if (suf === 'am' && h === 12) h = 0;
    else if (!suf || suf === 'hrs' || suf === 'horas' || suf === 'h') {
      if ((parte === 'tarde' || parte === 'noche') && h < 12) h += 12;
      else if (!parte && h >= 1 && h <= 7 && suf !== 'hrs' && suf !== 'h') h += 12;
    }
    return { min: h * 60 + mi, parte: null, rel };
  }

  window.Asistente = Asistente;
  window.__asistentePrueba = { leerFecha, leerHora, norm };
})();
