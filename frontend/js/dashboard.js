/* =========================================================
   SIGEA · Dashboard gerencial
   Sprint 4 · HU-09 Dashboard gerencial · Tarea T38

   Pide GET /api/dashboard?mes=AAAA-MM (solo GERENCIA) y muestra
   indicadores, gráficos de barras (Chart.js) y la tabla de
   abonados con deuda con la fecha de su último pago.
   Cada gráfico es de una sola serie, en el azul de SIGEA, con
   el valor exacto en el recuadro que aparece al pasar el mouse.
   ========================================================= */

'use strict';

if (SIGEA.exigirSesion()) {
  SIGEA.prepararBarra();
  if (!SIGEA.sesion.tieneRol('GERENCIA')) {
    SIGEA.mostrarAlerta(document.getElementById('alerta'), 'El dashboard es solo para Gerencia.');
  } else {
    iniciar();
  }
}

function iniciar() {
  const { el, moneda, fecha, api, mostrarAlerta, ocultarAlerta } = SIGEA;
  const alerta = document.getElementById('alerta');
  const inputMes = document.getElementById('mes');
  const AZUL = '#1F3864';
  const graficos = {};

  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.color = '#5f6b7a';

  // Gráfico de barras de una sola serie (sin leyenda: el título de la tarjeta la nombra)
  function barras(id, etiquetas, valores, { horizontal = false, dinero = false } = {}) {
    graficos[id]?.destroy();
    const formato = v => (dinero ? moneda(v) : String(v));
    const ejeValor = {
      beginAtZero: true,
      grid: { color: 'rgba(31,56,100,0.08)' },
      border: { display: false },
      ticks: { precision: 0, callback: v => (dinero ? `S/ ${v}` : v) }
    };
    const ejeCategoria = { grid: { display: false }, border: { color: 'rgba(31,56,100,0.25)' } };
    graficos[id] = new Chart(document.getElementById(id), {
      type: 'bar',
      data: { labels: etiquetas, datasets: [{ data: valores, backgroundColor: AZUL, hoverBackgroundColor: '#2f5597', borderRadius: 4, borderSkipped: 'start', maxBarThickness: 28 }] },
      options: {
        indexAxis: horizontal ? 'y' : 'x',
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: c => formato(horizontal ? c.parsed.x : c.parsed.y) } }
        },
        scales: horizontal ? { x: ejeValor, y: ejeCategoria } : { x: ejeCategoria, y: ejeValor }
      }
    });
  }

  function barraProgreso(etiqueta, valor, total, texto) {
    const porcentaje = total ? Math.round((valor / total) * 100) : 0;
    return el('div', { className: 'mb-3' },
      el('div', { className: 'd-flex justify-content-between small mb-1' }, el('span', { text: etiqueta }), el('strong', { text: texto })),
      el('div', { className: 'progress', role: 'progressbar', 'aria-label': etiqueta, 'aria-valuenow': String(porcentaje), 'aria-valuemin': '0', 'aria-valuemax': '100' },
        el('div', { className: 'progress-bar', style: `width: ${porcentaje}%; background-color: ${AZUL};` })));
  }

  function filaMoroso(m) {
    return el('tr', {},
      el('td', {}, el('a', { href: SIGEA.paginas.pagos(m.id_abonado), text: m.abonado })),
      el('td', { className: 'text-nowrap', text: m.placa }),
      el('td', { className: 'd-none d-md-table-cell', text: m.espacio }),
      el('td', { className: 'text-end', text: String(m.meses_adeudados) }),
      el('td', { className: 'text-end text-nowrap fw-semibold', text: moneda(m.saldo_pendiente) }),
      el('td', { className: 'text-nowrap', text: m.fecha_ultimo_pago ? SIGEA.fechaHora(m.fecha_ultimo_pago).slice(0, 10) : 'Sin pagos' }),
      el('td', { className: 'd-none d-lg-table-cell text-nowrap', text: fecha(m.pagado_hasta) }));
  }

  async function cargar() {
    ocultarAlerta(alerta);
    try {
      const d = await api(`/dashboard?mes=${encodeURIComponent(inputMes.value)}`);
      inputMes.value = d.mes;

      // Indicadores
      document.getElementById('kpiIngresos').textContent = moneda(d.ingresos.total);
      document.getElementById('kpiIngresosDet').textContent = `${d.ingresos.cantidad} pago(s) en el mes`;
      document.getElementById('kpiMorosos').textContent = `${d.morosidad.morosos} de ${d.morosidad.contratos_vigentes}`;
      document.getElementById('kpiMorososDet').textContent = `${String(d.morosidad.porcentaje).replace('.', ',')} % · deben ${moneda(d.morosidad.saldo_total)}`;
      document.getElementById('kpiOcupacion').textContent = `${String(d.ocupacion.porcentaje).replace('.', ',')} %`;
      document.getElementById('kpiOcupacionDet').textContent = `${d.ocupacion.ocupados} de ${d.ocupacion.total} espacios ocupados`;
      document.getElementById('kpiIncidentes').textContent = String(d.incidentes.total);
      document.getElementById('kpiIncidentesDet').textContent = `${d.incidentes.abiertos} abierto(s) · ${d.incidentes.cerrados} cerrado(s)`;

      // Gráficos
      barras('graficoDias', d.ingresos.por_dia.map(x => x.fecha.slice(8, 10)), d.ingresos.por_dia.map(x => x.total), { dinero: true });
      barras('graficoMedios', d.ingresos.por_medio.map(x => SIGEA.MEDIOS_PAGO[x.medio]), d.ingresos.por_medio.map(x => x.total), { horizontal: true, dinero: true });
      barras('graficoHoras', d.salidas.por_hora.map(x => `${String(x.hora).padStart(2, '0')}h`), d.salidas.por_hora.map(x => x.total));
      barras('graficoIncidentes', d.incidentes.por_tipo.map(x => SIGEA.TIPOS_INCIDENTE[x.tipo]), d.incidentes.por_tipo.map(x => x.total), { horizontal: true });
      document.getElementById('notaSalidas').textContent =
        `${d.salidas.total} placas consultadas en la salida; ${d.salidas.con_deuda} con deuda. Bitácora: ${d.bitacora.registros} turno(s) monitoreado(s), ${d.bitacora.con_novedad} con novedad.`;

      // Ocupación e ingresos por tipo de vehículo
      document.getElementById('ocupacionTipos').replaceChildren(...d.ocupacion.por_tipo.map(o =>
        barraProgreso(SIGEA.TIPOS_ESPACIO[o.tipo] || o.tipo, o.ocupados, o.total, `${o.ocupados} de ${o.total}`)));
      document.getElementById('ingresosVehiculo').replaceChildren(...d.ingresos.por_tipo_vehiculo.map(v =>
        barraProgreso(SIGEA.TIPOS_VEHICULO[v.tipo] || v.tipo, v.total, d.ingresos.total, moneda(v.total))));

      // Morosos
      document.getElementById('saldoMorosos').textContent = `Total: ${moneda(d.morosidad.saldo_total)}`;
      document.getElementById('tablaMorosos').replaceChildren(...(d.morosidad.lista.length
        ? d.morosidad.lista.map(filaMoroso)
        : [el('tr', {}, el('td', { colspan: '7', className: 'text-center text-muted py-4', text: 'Ningún abonado tiene deuda.' }))]));
    } catch (error) {
      mostrarAlerta(alerta, error.message);
    }
  }

  inputMes.addEventListener('change', cargar);
  document.getElementById('btnImprimir').addEventListener('click', () => window.print());
  cargar();
}
