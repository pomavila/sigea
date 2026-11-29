/* =========================================================
   SIGEA · Pantalla Bitácora de monitoreo
   Sprint 3 · HU-08 Bitácora de monitoreo · Tarea T33

   - Registro del monitoreo de cámaras por turno (RN-12).
   - Monitoreo del día.
   - Reporte semanal (solo GERENCIA): turnos cubiertos y sin
     cubrir, y horas de monitoreo por responsable.
   ========================================================= */

'use strict';

if (SIGEA.exigirSesion()) {
  SIGEA.prepararBarra();
  iniciar();
}

function iniciar() {
  const { el, icono, api, fecha, mostrarAlerta, ocultarAlerta } = SIGEA;
  const alerta = document.getElementById('alerta');
  const form = document.getElementById('formBitacora');
  const CAMPOS = { fecha: 'fecha', turno: 'turno', hora_inicio: 'horaInicio', hora_fin: 'horaFin', camaras: 'camaras', observaciones: 'observaciones', id_incidente: 'idIncidente' };
  const HORARIOS = { MANANA: ['07:00', '13:00'], TARDE: ['13:00', '19:00'], NOCHE: ['19:00', '23:00'] };
  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  function hoyLocal() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  const hora = t => String(t).slice(0, 5);
  const nombreDia = f => { const [a, m, d] = f.split('-').map(Number); return DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]; };

  function insigniaNovedad(r) {
    return r.novedad === 'CON_NOVEDAD'
      ? el('span', { className: 'badge text-bg-danger' }, icono('exclamation-circle', 'me-1'), 'Con novedad')
      : el('span', { className: 'badge text-bg-success' }, icono('check-circle', 'me-1'), 'Sin novedad');
  }

  /* ---------- Registro ---------- */
  function limpiarErrores() {
    Object.entries(CAMPOS).forEach(([campo, id]) => {
      document.getElementById(id).classList.remove('is-invalid');
      document.getElementById(`error-${campo}`).textContent = '';
    });
  }

  // Al elegir el turno se proponen sus horas habituales
  document.getElementById('turno').addEventListener('change', e => {
    const h = HORARIOS[e.target.value];
    if (!h) return;
    document.getElementById('horaInicio').value = h[0];
    document.getElementById('horaFin').value = h[1];
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    ocultarAlerta(alerta);
    limpiarErrores();
    const boton = document.getElementById('btnRegistrar');
    boton.disabled = true;
    try {
      const r = await api('/bitacora', {
        metodo: 'POST',
        cuerpo: {
          fecha: document.getElementById('fecha').value,
          turno: document.getElementById('turno').value,
          hora_inicio: document.getElementById('horaInicio').value,
          hora_fin: document.getElementById('horaFin').value,
          camaras: document.getElementById('camaras').value.trim(),
          novedad: form.querySelector('input[name="novedad"]:checked').value,
          observaciones: document.getElementById('observaciones').value.trim(),
          id_incidente: document.getElementById('idIncidente').value || null
        }
      });
      mostrarAlerta(alerta, `Monitoreo del turno ${SIGEA.TURNOS[r.turno].toLowerCase()} del ${fecha(r.fecha)} registrado.`, 'success');
      document.getElementById('observaciones').value = '';
      document.getElementById('idIncidente').value = '';
      document.getElementById('sinNovedad').checked = true;
      document.getElementById('fechaDia').value = r.fecha;
      await Promise.all([cargarDia(), cargarSemana()]);
    } catch (error) {
      const errores = error.errores || {};
      if (Object.keys(errores).length) {
        Object.entries(errores).forEach(([campo, mensaje]) => {
          const id = CAMPOS[campo];
          if (!id) return;
          document.getElementById(id).classList.add('is-invalid');
          document.getElementById(`error-${campo}`).textContent = mensaje;
        });
      } else {
        mostrarAlerta(alerta, error.message);
      }
    } finally {
      boton.disabled = false;
    }
  });

  /* ---------- Monitoreo del día ---------- */
  async function cargarDia() {
    const tabla = document.getElementById('tablaDia');
    try {
      const d = await api(`/bitacora?fecha=${encodeURIComponent(document.getElementById('fechaDia').value)}`);
      tabla.replaceChildren(...(d.registros.length ? d.registros.map(r => el('tr', {},
        el('td', { text: SIGEA.TURNOS[r.turno] }),
        el('td', { className: 'text-nowrap', text: `${hora(r.hora_inicio)} – ${hora(r.hora_fin)}` }),
        el('td', { text: r.responsable }),
        el('td', { className: 'd-none d-md-table-cell', text: r.camaras }),
        el('td', {}, insigniaNovedad(r),
          r.observaciones ? el('div', { className: 'small text-muted mt-1', text: r.observaciones }) : null,
          r.id_incidente ? el('div', { className: 'small mt-1', text: `Incidente N.° ${r.id_incidente}` }) : null)))
        : [el('tr', {}, el('td', { colspan: '5', className: 'text-center text-muted py-4', text: 'No hay monitoreo registrado en esta fecha.' }))]));
    } catch (error) {
      tabla.replaceChildren(el('tr', {}, el('td', { colspan: '5', className: 'text-center text-danger py-4', text: error.message })));
    }
  }

  /* ---------- Reporte semanal (GERENCIA) ---------- */
  function contador(valor, texto, clase = '') {
    return el('div', { className: 'col-6 col-md-3' },
      el('div', { className: `border rounded py-2 ${clase}` }, el('div', { className: 'fs-5 fw-bold', text: String(valor) }), texto));
  }

  function celdaTurno(registros) {
    if (!registros.length) return el('td', { className: 'table-danger small' }, icono('x-circle', 'me-1'), 'Sin monitoreo');
    return el('td', { className: 'small' }, ...registros.map(r => el('div', {},
      r.novedad === 'CON_NOVEDAD' ? icono('exclamation-circle-fill', 'text-danger me-1') : icono('check-circle-fill', 'text-success me-1'),
      `${r.responsable} (${hora(r.hora_inicio)}–${hora(r.hora_fin)})`)));
  }

  async function cargarSemana() {
    if (!SIGEA.sesion.tieneRol('GERENCIA')) return;
    try {
      const r = await api(`/bitacora/reporte?fecha=${encodeURIComponent(document.getElementById('fechaSemana').value)}`);
      document.getElementById('rangoSemana').textContent = `Del lunes ${fecha(r.desde)} al domingo ${fecha(r.hasta)}`;
      document.getElementById('resumenSemana').replaceChildren(
        contador(r.total_registros, 'Registros'),
        contador(`${r.turnos_cubiertos} / 21`, 'Turnos cubiertos', 'border-success text-success'),
        contador(r.turnos_sin_cubrir, 'Turnos sin monitoreo', 'border-danger text-danger'),
        contador(r.con_novedad, 'Con novedad', 'border-warning'));
      document.getElementById('tablaSemana').replaceChildren(...r.dias.map(d => el('tr', {},
        el('th', { scope: 'row', className: 'text-start text-nowrap', text: `${nombreDia(d.fecha)} ${fecha(d.fecha).slice(0, 5)}` }),
        celdaTurno(d.turnos.MANANA), celdaTurno(d.turnos.TARDE), celdaTurno(d.turnos.NOCHE))));
      document.getElementById('tablaResponsables').replaceChildren(...(r.por_responsable.length
        ? r.por_responsable.map(p => el('tr', {},
            el('td', { text: p.responsable }), el('td', { className: 'text-end', text: String(p.registros) }),
            el('td', { className: 'text-end', text: String(p.horas).replace('.', ',') }), el('td', { className: 'text-end', text: String(p.con_novedad) })))
        : [el('tr', {}, el('td', { colspan: '4', className: 'text-center text-muted', text: 'Sin registros en esta semana.' }))]));
    } catch (error) {
      mostrarAlerta(alerta, error.message);
    }
  }

  // Al abrir: hoy en todos los selectores de fecha
  const hoy = hoyLocal();
  ['fecha', 'fechaDia', 'fechaSemana'].forEach(id => { document.getElementById(id).value = hoy; });
  document.getElementById('fecha').max = hoy;
  document.getElementById('fechaDia').addEventListener('change', cargarDia);
  document.getElementById('fechaSemana').addEventListener('change', cargarSemana);
  document.getElementById('btnImprimir').addEventListener('click', () => window.print());
  cargarDia();
  cargarSemana();
}
