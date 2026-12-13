/* =========================================================
   SIGEA · Reportes mensuales exportables (Sprint 4 · HU-10)

   - Reporte de cobranza (T40): pagos del mes, totales por medio
     y tipo de vehículo, anulados y abonados con deuda al cierre.
   - Reporte de incidentes (T41): incidentes del mes por tipo y
     estado, con su solución, y el resumen de la bitácora.

   Cada reporte se entrega en PDF (pdfkit) o Excel (exceljs).
   ========================================================= */

'use strict';

const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const pagoModel = require('../models/pago.model');
const incidenteModel = require('../models/incidente.model');
const dashboardModel = require('../models/dashboard.model');
const dashboard = require('./dashboard');
const reglas = require('./reglas');
const { ErrorApi } = require('../utils/errores');
const { ahora } = require('../utils/fechas');

const EMPRESA = 'UNICENTRO CAJAMARCA S.A.C.';
const RUC = '20486675978';
const AZUL = '1F3864';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MEDIOS = { EFECTIVO: 'Efectivo', YAPE: 'Yape', PLIN: 'Plin', TRANSFERENCIA: 'Transferencia' };
const VEHICULOS = { CARRO: 'Carro', MOTO: 'Moto', CARRETA: 'Carreta' };
const TIPOS = { DANO_VEHICULO: 'Daño a vehículo', CHOQUE: 'Choque', ROBO: 'Robo', RECLAMO: 'Reclamo', OTRO: 'Otro' };

const fecha = t => (t ? `${String(t).slice(8, 10)}/${String(t).slice(5, 7)}/${String(t).slice(0, 4)}` : '—');
const fechaHora = t => (t ? `${fecha(t)} ${String(t).slice(11, 16)}` : '—');
const moneda = n => `S/ ${Number(n).toFixed(2)}`;
const nombreMes = mes => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
const sumar = lista => lista.reduce((s, x) => s + reglas.aCentimos(x.monto), 0) / 100;

/* ---------------------------------------------------------
   Datos de cada reporte
   --------------------------------------------------------- */
async function datosCobranza(mesTexto) {
  const { mes, desde, hasta } = dashboard.rangoDelMes(mesTexto);
  const [pagos, mora] = await Promise.all([pagoModel.pagosEntre(desde, hasta), dashboard.morosidad()]);
  const vigentes = pagos.filter(p => p.estado === 'REGISTRADO');
  const anulados = pagos.filter(p => p.estado === 'ANULADO');
  const porTipo = await dashboardModel.pagosEntre(desde, hasta); // con el tipo de vehículo
  return {
    tipo: 'cobranza', mes, desde, hasta, generado: ahora(),
    total: sumar(vigentes),
    cantidad: vigentes.length,
    por_medio: Object.keys(MEDIOS).map(m => ({ medio: m, cantidad: vigentes.filter(p => p.medio_pago === m).length, total: sumar(vigentes.filter(p => p.medio_pago === m)) })),
    por_tipo_vehiculo: Object.keys(VEHICULOS).map(t => ({ tipo: t, total: sumar(porTipo.filter(p => p.tipo_vehiculo === t)) })),
    anulados: { cantidad: anulados.length, total: sumar(anulados) },
    pagos,
    morosidad: mora
  };
}

async function datosIncidentes(mesTexto) {
  const { mes, desde, hasta } = dashboard.rangoDelMes(mesTexto);
  const [incidentes, bitacora] = await Promise.all([
    incidenteModel.listar({ desde, hasta }), dashboardModel.bitacoraEntre(desde, hasta)
  ]);
  const lista = [...incidentes].reverse(); // del más antiguo al más reciente
  return {
    tipo: 'incidentes', mes, desde, hasta, generado: ahora(),
    total: lista.length,
    abiertos: lista.filter(i => i.estado === 'ABIERTO').length,
    cerrados: lista.filter(i => i.estado === 'CERRADO').length,
    con_video: lista.filter(i => Number(i.num_evidencias) > 0).length,
    por_tipo: Object.keys(TIPOS).map(t => ({ tipo: t, total: lista.filter(i => i.tipo === t).length })),
    incidentes: lista,
    bitacora
  };
}

/* ---------------------------------------------------------
   PDF (A4 horizontal)
   --------------------------------------------------------- */
function nuevoPdf(titulo, datos) {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36, bufferPages: true,
    info: { Title: `${titulo} – ${nombreMes(datos.mes)}`, Author: EMPRESA, Creator: 'SIGEA' } });
  doc.rect(0, 0, doc.page.width, 64).fill(`#${AZUL}`);
  doc.fillColor('#fff').font('Helvetica-Bold').fontSize(15).text(titulo, 36, 18);
  doc.font('Helvetica').fontSize(9).text(`${EMPRESA} · RUC ${RUC} · ${nombreMes(datos.mes)} (del ${fecha(datos.desde)} al ${fecha(datos.hasta)})`, 36, 40);
  doc.fillColor('#111').moveDown(2);
  doc.y = 80;
  return doc;
}

function subtitulo(doc, texto) {
  if (doc.y > doc.page.height - 110) doc.addPage();
  doc.moveDown(0.6).fillColor(`#${AZUL}`).font('Helvetica-Bold').fontSize(11).text(texto, 36).fillColor('#111');
  doc.moveDown(0.3);
}

// Tabla simple: columnas [{ titulo, ancho, alinear }], filas de textos
function tablaPdf(doc, columnas, filas) {
  const x0 = 36;
  const alto = 16;
  const encabezado = () => {
    let x = x0;
    doc.rect(x0, doc.y, columnas.reduce((s, c) => s + c.ancho, 0), alto).fill(`#${AZUL}`);
    const y = doc.y + 4;
    columnas.forEach(c => { doc.fillColor('#fff').font('Helvetica-Bold').fontSize(8).text(c.titulo, x + 3, y, { width: c.ancho - 6, align: c.alinear || 'left', lineBreak: false }); x += c.ancho; });
    doc.y = y - 4 + alto;
  };
  encabezado();
  filas.forEach((fila, i) => {
    const altoFila = Math.max(alto, ...fila.map((t, j) => doc.font('Helvetica').fontSize(8).heightOfString(String(t), { width: columnas[j].ancho - 6 }) + 6));
    if (doc.y + altoFila > doc.page.height - 40) { doc.addPage(); doc.y = 36; encabezado(); }
    if (i % 2 === 0) doc.rect(x0, doc.y, columnas.reduce((s, c) => s + c.ancho, 0), altoFila).fill('#EEF2F8');
    let x = x0;
    const y = doc.y + 3;
    fila.forEach((t, j) => { doc.fillColor('#111').font('Helvetica').fontSize(8).text(String(t), x + 3, y, { width: columnas[j].ancho - 6, align: columnas[j].alinear || 'left' }); x += columnas[j].ancho; });
    doc.y = y - 3 + altoFila;
  });
  doc.x = x0;
}

function cerrarPdf(doc, datos) {
  const rango = doc.bufferedPageRange();
  for (let i = 0; i < rango.count; i++) {
    doc.switchToPage(i);
    // El pie va dentro del margen inferior: se quita el margen un momento para que
    // pdfkit no abra una página nueva al escribirlo
    const margen = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.fillColor('#777').font('Helvetica').fontSize(7.5).text(
      `Generado por SIGEA el ${fechaHora(datos.generado)} · Página ${i + 1} de ${rango.count}`,
      36, doc.page.height - 28, { width: doc.page.width - 72, align: 'right', lineBreak: false });
    doc.page.margins.bottom = margen;
  }
  return new Promise((resolve, reject) => {
    const partes = [];
    doc.on('data', p => partes.push(p));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);
    doc.end();
  });
}

function pdfCobranza(d) {
  const doc = nuevoPdf('Reporte mensual de cobranza', d);
  doc.font('Helvetica-Bold').fontSize(20).text(moneda(d.total), 36, 80);
  doc.font('Helvetica').fontSize(9).fillColor('#555')
     .text(`cobrados en ${d.cantidad} pago(s) · ${d.anulados.cantidad} anulado(s) por ${moneda(d.anulados.total)} (no suman) · ${d.morosidad.morosos} abonado(s) con deuda por ${moneda(d.morosidad.saldo_total)}`)
     .fillColor('#111');
  subtitulo(doc, 'Totales por medio de pago y tipo de vehículo');
  tablaPdf(doc, [{ titulo: 'Medio de pago', ancho: 160 }, { titulo: 'Pagos', ancho: 70, alinear: 'right' }, { titulo: 'Total', ancho: 100, alinear: 'right' }],
    d.por_medio.map(m => [MEDIOS[m.medio], m.cantidad, moneda(m.total)]).concat([['Total', d.cantidad, moneda(d.total)]]));
  doc.moveDown(0.5);
  tablaPdf(doc, [{ titulo: 'Tipo de vehículo', ancho: 160 }, { titulo: 'Total', ancho: 100, alinear: 'right' }],
    d.por_tipo_vehiculo.map(t => [VEHICULOS[t.tipo], moneda(t.total)]));
  subtitulo(doc, 'Detalle de pagos del mes');
  tablaPdf(doc, [
    { titulo: 'Fecha', ancho: 80 }, { titulo: 'Comprobante', ancho: 75 }, { titulo: 'Abonado', ancho: 150 }, { titulo: 'Placa', ancho: 60 },
    { titulo: 'Periodo', ancho: 120 }, { titulo: 'Medio', ancho: 70 }, { titulo: 'N.° operación', ancho: 80 }, { titulo: 'Monto', ancho: 65, alinear: 'right' }, { titulo: 'Estado', ancho: 70 }
  ], d.pagos.length ? d.pagos.map(p => [fechaHora(p.fecha_pago), p.comprobante || '—', p.abonado, p.placa_codigo, `${fecha(p.periodo_desde)} al ${fecha(p.periodo_hasta)}`,
      MEDIOS[p.medio_pago], p.nro_operacion || '—', moneda(p.monto), p.estado === 'ANULADO' ? 'Anulado' : 'Registrado'])
    : [['Sin pagos en el mes', '', '', '', '', '', '', '', '']]);
  subtitulo(doc, 'Abonados con deuda (al día de hoy)');
  tablaPdf(doc, [
    { titulo: 'Abonado', ancho: 200 }, { titulo: 'Placa', ancho: 70 }, { titulo: 'Espacio', ancho: 60 }, { titulo: 'Meses', ancho: 50, alinear: 'right' },
    { titulo: 'Deuda', ancho: 80, alinear: 'right' }, { titulo: 'Último pago', ancho: 90 }, { titulo: 'Pagado hasta', ancho: 90 }
  ], d.morosidad.lista.length ? d.morosidad.lista.map(m => [m.abonado, m.placa, m.espacio, m.meses_adeudados, moneda(m.saldo_pendiente),
      m.fecha_ultimo_pago ? fecha(m.fecha_ultimo_pago) : 'Sin pagos', fecha(m.pagado_hasta)])
    : [['Ningún abonado tiene deuda', '', '', '', '', '', '']]);
  return cerrarPdf(doc, d);
}

function pdfIncidentes(d) {
  const doc = nuevoPdf('Reporte mensual de incidentes', d);
  doc.font('Helvetica-Bold').fontSize(20).text(`${d.total} incidente(s)`, 36, 80);
  doc.font('Helvetica').fontSize(9).fillColor('#555')
     .text(`${d.abiertos} abierto(s) · ${d.cerrados} cerrado(s) · ${d.con_video} con video · Bitácora: ${d.bitacora.registros} turno(s) monitoreado(s), ${d.bitacora.con_novedad} con novedad`)
     .fillColor('#111');
  subtitulo(doc, 'Incidentes por tipo');
  tablaPdf(doc, [{ titulo: 'Tipo', ancho: 160 }, { titulo: 'Cantidad', ancho: 80, alinear: 'right' }],
    d.por_tipo.map(t => [TIPOS[t.tipo], t.total]).concat([['Total', d.total]]));
  subtitulo(doc, 'Detalle de incidentes');
  tablaPdf(doc, [
    { titulo: 'N.°', ancho: 35, alinear: 'right' }, { titulo: 'Fecha y hora', ancho: 80 }, { titulo: 'Placa', ancho: 60 }, { titulo: 'Abonado', ancho: 110 },
    { titulo: 'Tipo', ancho: 75 }, { titulo: 'Descripción', ancho: 190 }, { titulo: 'Estado', ancho: 50 }, { titulo: 'Solución', ancho: 130 }, { titulo: 'Video', ancho: 40, alinear: 'right' }
  ], d.incidentes.length ? d.incidentes.map(i => [i.id_incidente, fechaHora(i.fecha_hora), i.placa || '—', i.abonado || '—', TIPOS[i.tipo], i.descripcion,
      i.estado === 'ABIERTO' ? 'Abierto' : 'Cerrado', i.solucion || '—', Number(i.num_evidencias)])
    : [['', 'Sin incidentes en el mes', '', '', '', '', '', '', '']]);
  return cerrarPdf(doc, d);
}

/* ---------------------------------------------------------
   Excel
   --------------------------------------------------------- */
function hojaConTabla(libro, nombre, titulo, columnas, filas) {
  const hoja = libro.addWorksheet(nombre, { views: [{ state: 'frozen', ySplit: 3 }] });
  hoja.columns = columnas.map(c => ({ key: c.clave, width: c.ancho }));
  hoja.mergeCells(1, 1, 1, columnas.length);
  hoja.getCell(1, 1).value = titulo;
  hoja.getCell(1, 1).font = { bold: true, size: 13, color: { argb: `FF${AZUL}` } };
  const encabezado = hoja.getRow(3);
  columnas.forEach((c, i) => {
    const celda = encabezado.getCell(i + 1);
    celda.value = c.titulo;
    celda.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    celda.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${AZUL}` } };
    celda.alignment = { vertical: 'middle' };
  });
  filas.forEach(f => hoja.addRow(f));
  columnas.forEach((c, i) => { if (c.formato) hoja.getColumn(i + 1).numFmt = c.formato; });
  if (filas.length) hoja.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3 + filas.length, column: columnas.length } };
  return hoja;
}

async function xlsxCobranza(d) {
  const libro = new ExcelJS.Workbook();
  libro.creator = 'SIGEA';
  libro.created = new Date();
  const soles = '"S/" #,##0.00';
  hojaConTabla(libro, 'Resumen', `Cobranza de ${nombreMes(d.mes)} – ${EMPRESA}`,
    [{ titulo: 'Concepto', ancho: 32 }, { titulo: 'Pagos', ancho: 10 }, { titulo: 'Total', ancho: 16, formato: soles }],
    [...d.por_medio.map(m => [MEDIOS[m.medio], m.cantidad, m.total]), ['Total cobrado', d.cantidad, d.total],
     ['Pagos anulados (no suman)', d.anulados.cantidad, d.anulados.total],
     ...d.por_tipo_vehiculo.map(t => [`Abonados con ${VEHICULOS[t.tipo].toLowerCase()}`, null, t.total]),
     ['Deuda total de abonados', d.morosidad.morosos, d.morosidad.saldo_total]]);
  hojaConTabla(libro, 'Pagos', `Pagos de ${nombreMes(d.mes)}`, [
    { titulo: 'Fecha y hora', ancho: 18 }, { titulo: 'Comprobante', ancho: 14 }, { titulo: 'Abonado', ancho: 30 }, { titulo: 'Placa', ancho: 11 },
    { titulo: 'Periodo desde', ancho: 13 }, { titulo: 'Periodo hasta', ancho: 13 }, { titulo: 'Medio', ancho: 14 }, { titulo: 'N.° operación', ancho: 16 },
    { titulo: 'Monto', ancho: 12, formato: soles }, { titulo: 'Estado', ancho: 12 }, { titulo: 'Registrado por', ancho: 20 }
  ], d.pagos.map(p => [fechaHora(p.fecha_pago), p.comprobante, p.abonado, p.placa_codigo, fecha(p.periodo_desde), fecha(p.periodo_hasta),
    MEDIOS[p.medio_pago], p.nro_operacion, p.monto, p.estado === 'ANULADO' ? 'Anulado' : 'Registrado', p.registrado_por]));
  hojaConTabla(libro, 'Morosos', 'Abonados con deuda (al día de hoy)', [
    { titulo: 'Abonado', ancho: 30 }, { titulo: 'Celular', ancho: 12 }, { titulo: 'Placa', ancho: 11 }, { titulo: 'Espacio', ancho: 9 },
    { titulo: 'Meses', ancho: 8 }, { titulo: 'Deuda', ancho: 12, formato: soles }, { titulo: 'Último pago', ancho: 13 }, { titulo: 'Pagado hasta', ancho: 13 }
  ], d.morosidad.lista.map(m => [m.abonado, m.celular, m.placa, m.espacio, m.meses_adeudados, m.saldo_pendiente,
    m.fecha_ultimo_pago ? fecha(m.fecha_ultimo_pago) : 'Sin pagos', fecha(m.pagado_hasta)]));
  return Buffer.from(await libro.xlsx.writeBuffer());
}

async function xlsxIncidentes(d) {
  const libro = new ExcelJS.Workbook();
  libro.creator = 'SIGEA';
  libro.created = new Date();
  hojaConTabla(libro, 'Resumen', `Incidentes de ${nombreMes(d.mes)} – ${EMPRESA}`,
    [{ titulo: 'Concepto', ancho: 34 }, { titulo: 'Cantidad', ancho: 12 }],
    [...d.por_tipo.map(t => [TIPOS[t.tipo], t.total]), ['Total de incidentes', d.total], ['Abiertos', d.abiertos], ['Cerrados', d.cerrados],
     ['Con video', d.con_video], ['Turnos monitoreados (bitácora)', d.bitacora.registros], ['Turnos con novedad', d.bitacora.con_novedad]]);
  hojaConTabla(libro, 'Incidentes', `Incidentes de ${nombreMes(d.mes)}`, [
    { titulo: 'N.°', ancho: 6 }, { titulo: 'Fecha y hora', ancho: 18 }, { titulo: 'Placa', ancho: 11 }, { titulo: 'Abonado', ancho: 28 },
    { titulo: 'Tipo', ancho: 16 }, { titulo: 'Descripción', ancho: 50 }, { titulo: 'Estado', ancho: 10 }, { titulo: 'Solución', ancho: 40 },
    { titulo: 'Cerrado por', ancho: 18 }, { titulo: 'Videos', ancho: 8 }, { titulo: 'Registrado por', ancho: 18 }
  ], d.incidentes.map(i => [i.id_incidente, fechaHora(i.fecha_hora), i.placa, i.abonado, TIPOS[i.tipo], i.descripcion,
    i.estado === 'ABIERTO' ? 'Abierto' : 'Cerrado', i.solucion, i.cerrado_por, Number(i.num_evidencias), i.registrado_por]));
  return Buffer.from(await libro.xlsx.writeBuffer());
}

/* ---------------------------------------------------------
   Punto de entrada
   --------------------------------------------------------- */
const GENERADORES = {
  cobranza: { datos: datosCobranza, pdf: pdfCobranza, xlsx: xlsxCobranza },
  incidentes: { datos: datosIncidentes, pdf: pdfIncidentes, xlsx: xlsxIncidentes }
};

async function generar(tipo, mes, formato = 'json') {
  const g = GENERADORES[tipo];
  if (!g) throw new ErrorApi(404, 'El reporte no existe.');
  if (!['json', 'pdf', 'xlsx'].includes(formato)) {
    throw new ErrorApi(400, 'El formato debe ser pdf, xlsx o json.', { formato: 'El formato debe ser pdf, xlsx o json.' });
  }
  const datos = await g.datos(mes);
  if (formato === 'json') return { formato, datos };
  return { formato, datos, archivo: await g[formato](datos), nombre: `SIGEA_${tipo}_${datos.mes}.${formato}` };
}

module.exports = { generar, datosCobranza, datosIncidentes };
