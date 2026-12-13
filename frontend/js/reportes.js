/* =========================================================
   SIGEA · Pantalla Reportes mensuales
   Sprint 4 · HU-10 Reportes exportables · Tarea T42

   Muestra un resumen de cada reporte del mes elegido y descarga
   el archivo en PDF o Excel (GET /api/reportes/:tipo, solo GERENCIA).
   ========================================================= */

'use strict';

if (SIGEA.exigirSesion()) {
  SIGEA.prepararBarra();
  if (!SIGEA.sesion.tieneRol('GERENCIA')) {
    SIGEA.mostrarAlerta(document.getElementById('alerta'), 'Los reportes son solo para Gerencia.');
    document.querySelectorAll('[data-reporte]').forEach(b => { b.disabled = true; });
  } else {
    iniciar();
  }
}

function iniciar() {
  const { el, moneda, api, mostrarAlerta, ocultarAlerta } = SIGEA;
  const alerta = document.getElementById('alerta');
  const inputMes = document.getElementById('mes');

  function lista(id, pares) {
    document.getElementById(id).replaceChildren(...pares.flatMap(([k, v]) => [
      el('dt', { className: 'col-7 fw-normal text-muted', text: k }), el('dd', { className: 'col-5 text-end fw-semibold mb-1', text: v })]));
  }

  async function cargarResumenes() {
    ocultarAlerta(alerta);
    try {
      const mes = encodeURIComponent(inputMes.value);
      const [c, i] = await Promise.all([api(`/reportes/cobranza?mes=${mes}`), api(`/reportes/incidentes?mes=${mes}`)]);
      inputMes.value = c.mes;
      lista('resumenCobranza', [
        ['Total cobrado', moneda(c.total)], ['Pagos registrados', String(c.cantidad)],
        ...c.por_medio.map(m => [`Con ${SIGEA.MEDIOS_PAGO[m.medio].toLowerCase()}`, moneda(m.total)]),
        ['Pagos anulados', `${c.anulados.cantidad} (${moneda(c.anulados.total)})`],
        ['Abonados con deuda', `${c.morosidad.morosos} (${moneda(c.morosidad.saldo_total)})`]]);
      lista('resumenIncidentes', [
        ['Incidentes del mes', String(i.total)], ['Abiertos', String(i.abiertos)], ['Cerrados', String(i.cerrados)],
        ['Con video', String(i.con_video)],
        ...i.por_tipo.filter(t => t.total > 0).map(t => [SIGEA.TIPOS_INCIDENTE[t.tipo], String(t.total)]),
        ['Turnos monitoreados', String(i.bitacora.registros)], ['Turnos con novedad', String(i.bitacora.con_novedad)]]);
    } catch (error) {
      mostrarAlerta(alerta, error.message);
    }
  }

  document.querySelectorAll('[data-reporte]').forEach(boton => boton.addEventListener('click', async () => {
    const { reporte, formato } = boton.dataset;
    boton.disabled = true;
    try {
      await SIGEA.descargarArchivo(`/reportes/${reporte}?mes=${encodeURIComponent(inputMes.value)}&formato=${formato}`,
        `SIGEA_${reporte}_${inputMes.value}.${formato}`);
    } catch (error) {
      mostrarAlerta(alerta, error.message);
    } finally {
      boton.disabled = false;
    }
  }));

  inputMes.addEventListener('change', cargarResumenes);
  cargarResumenes();
}
