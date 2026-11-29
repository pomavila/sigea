/* =========================================================
   SIGEA · Pantalla Incidentes
   Sprint 3 · HU-06 Registro de incidentes · Tarea T26

   - Registrar: fecha y hora, placa (opcional), tipo y descripción.
   - Listado con filtros por fecha, placa y estado.
   - Detalle en un modal; GERENCIA puede cerrar el incidente (RN-10).
   ========================================================= */

'use strict';

const INCIDENTES = (() => {
  const { el, icono, api, mostrarAlerta, ocultarAlerta } = SIGEA;
  const alerta = document.getElementById('alerta');
  const tabla = document.getElementById('tablaIncidentes');
  const formIncidente = document.getElementById('formIncidente');
  const formFiltros = document.getElementById('formFiltros');
  const formCierre = document.getElementById('formCierre');
  const modal = () => bootstrap.Modal.getOrCreateInstance(document.getElementById('modalDetalle'));
  let actual = null; // incidente abierto en el modal

  const CAMPOS = { fecha_hora: 'fechaHora', placa: 'placaIncidente', tipo: 'tipo', descripcion: 'descripcion' };

  // "2026-11-24 14:30:00" -> "24/11/2026 14:30"
  const fechaHora = t => SIGEA.fechaHora(t);

  // Valor inicial del campo datetime-local: ahora, en la hora del equipo
  function ahoraLocal() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  function insigniaEstado(estado) {
    return estado === 'ABIERTO'
      ? el('span', { className: 'badge text-bg-warning' }, icono('hourglass-split', 'me-1'), 'Abierto')
      : el('span', { className: 'badge text-bg-success' }, icono('check-circle-fill', 'me-1'), 'Cerrado');
  }

  function limpiarErrores() {
    Object.entries(CAMPOS).forEach(([campo, id]) => {
      document.getElementById(id).classList.remove('is-invalid');
      document.getElementById(`error-${campo}`).textContent = '';
    });
  }

  function mostrarErrores(errores) {
    Object.entries(errores || {}).forEach(([campo, mensaje]) => {
      const id = CAMPOS[campo];
      if (!id) return;
      document.getElementById(id).classList.add('is-invalid');
      document.getElementById(`error-${campo}`).textContent = mensaje;
    });
  }

  /* ---------- Registrar ---------- */
  formIncidente.addEventListener('submit', async e => {
    e.preventDefault();
    ocultarAlerta(alerta);
    limpiarErrores();
    const boton = document.getElementById('btnRegistrar');
    boton.disabled = true;
    try {
      const inc = await api('/incidentes', {
        metodo: 'POST',
        cuerpo: {
          fecha_hora: document.getElementById('fechaHora').value,
          placa: document.getElementById('placaIncidente').value.trim(),
          tipo: document.getElementById('tipo').value,
          descripcion: document.getElementById('descripcion').value.trim()
        }
      });
      formIncidente.reset();
      document.getElementById('fechaHora').value = ahoraLocal();
      mostrarAlerta(alerta, `Incidente N.° ${inc.id_incidente} registrado (${SIGEA.TIPOS_INCIDENTE[inc.tipo]}).`, 'success');
      await cargar();
    } catch (error) {
      if (error.errores && Object.keys(error.errores).length) mostrarErrores(error.errores);
      else mostrarAlerta(alerta, error.message);
    } finally {
      boton.disabled = false;
    }
  });

  /* ---------- Listado ---------- */
  function fila(inc) {
    return el('tr', {},
      el('td', { className: 'text-nowrap', text: fechaHora(inc.fecha_hora) }),
      el('td', {},
        el('div', { className: 'fw-semibold text-nowrap', text: inc.placa || '—' }),
        inc.abonado ? el('div', { className: 'small text-muted', text: inc.abonado }) : null),
      el('td', {}, SIGEA.TIPOS_INCIDENTE[inc.tipo] || inc.tipo,
        inc.num_evidencias > 0 && SIGEA.sesion.tieneRol('GERENCIA')
          ? el('span', { className: 'ms-1 text-danger', title: 'Tiene video' }, icono('camera-video-fill')) : null),
      el('td', { className: 'd-none d-md-table-cell small text-truncate', style: 'max-width: 16rem', text: inc.descripcion }),
      el('td', {}, insigniaEstado(inc.estado)),
      el('td', { className: 'text-end' },
        el('button', { type: 'button', className: 'btn btn-sm btn-outline-sigea text-nowrap', onClick: () => abrirDetalle(inc.id_incidente) },
          icono('eye', 'me-1'), 'Ver')));
  }

  async function cargar() {
    const q = new URLSearchParams();
    const valores = {
      desde: document.getElementById('desde').value,
      hasta: document.getElementById('hasta').value,
      placa: document.getElementById('filtroPlaca').value.trim(),
      estado: document.getElementById('filtroEstado').value
    };
    Object.entries(valores).forEach(([k, v]) => { if (v) q.set(k, v); });
    try {
      const d = await api(`/incidentes${q.toString() ? `?${q}` : ''}`);
      document.getElementById('numAbiertos').textContent = `${d.abiertos} abierto(s)`;
      document.getElementById('numCerrados').textContent = `${d.cerrados} cerrado(s)`;
      tabla.replaceChildren(...(d.incidentes.length
        ? d.incidentes.map(fila)
        : [el('tr', {}, el('td', { colspan: '6', className: 'text-center text-muted py-4', text: 'No hay incidentes con esos filtros.' }))]));
    } catch (error) {
      tabla.replaceChildren(el('tr', {}, el('td', { colspan: '6', className: 'text-center text-danger py-4', text: error.message })));
    }
  }

  formFiltros.addEventListener('submit', e => { e.preventDefault(); cargar(); });

  /* ---------- Detalle y cierre ---------- */
  function dato(etiqueta, valor) {
    return el('div', { className: 'col-6 col-md-4' },
      el('div', { className: 'small text-muted', text: etiqueta }),
      el('div', { className: 'fw-semibold', text: valor || '—' }));
  }

  function pintarDetalle(inc) {
    document.getElementById('tituloDetalle').textContent = `Incidente N.° ${inc.id_incidente}`;
    document.getElementById('detalleDatos').replaceChildren(el('div', {},
      el('div', { className: 'd-flex justify-content-between align-items-center mb-3' },
        el('span', { className: 'fs-5', text: SIGEA.TIPOS_INCIDENTE[inc.tipo] }), insigniaEstado(inc.estado)),
      el('div', { className: 'row g-3 mb-3' },
        dato('Fecha y hora', fechaHora(inc.fecha_hora)), dato('Placa', inc.placa), dato('Abonado', inc.abonado),
        dato('Registrado por', inc.registrado_por), dato('Fecha de registro', fechaHora(inc.fecha_registro))),
      el('div', { className: 'small text-muted', text: 'Descripción' }),
      el('p', { className: 'mb-0', text: inc.descripcion }),
      inc.estado === 'CERRADO'
        ? el('div', { className: 'alert alert-success mt-3 mb-0' },
            el('strong', { text: 'Solución: ' }), inc.solucion,
            el('div', { className: 'small mt-1', text: `Cerrado por ${inc.cerrado_por} el ${fechaHora(inc.fecha_cierre)}` }))
        : null));
    formCierre.classList.toggle('d-none', inc.estado !== 'ABIERTO' || !SIGEA.sesion.tieneRol('GERENCIA'));
    document.getElementById('solucion').value = '';
    document.getElementById('solucion').classList.remove('is-invalid');
  }

  async function abrirDetalle(id) {
    try {
      actual = await api(`/incidentes/${id}`);
      pintarDetalle(actual);
      document.dispatchEvent(new CustomEvent('sigea:incidente', { detail: actual })); // HU-07 escucha este evento
      modal().show();
    } catch (error) {
      mostrarAlerta(alerta, error.message);
    }
  }

  formCierre.addEventListener('submit', async e => {
    e.preventDefault();
    const solucion = document.getElementById('solucion');
    try {
      actual = await api(`/incidentes/${actual.id_incidente}/cerrar`, { metodo: 'POST', cuerpo: { solucion: solucion.value.trim() } });
      pintarDetalle(actual);
      await cargar();
    } catch (error) {
      solucion.classList.add('is-invalid');
      document.getElementById('error-solucion').textContent = error.errores?.solucion || error.message;
    }
  });

  return {
    iniciar() {
      document.getElementById('fechaHora').value = ahoraLocal();
      document.getElementById('fechaHora').max = ahoraLocal();
      cargar();
    },
    actual: () => actual
  };
})();

if (SIGEA.exigirSesion()) {
  SIGEA.prepararBarra();
  INCIDENTES.iniciar();
}
