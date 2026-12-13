/* =========================================================
   SIGEA · Validaciones de incidentes (Sprint 3 · HU-06)
   ========================================================= */

'use strict';

const { lanzarSiHayErrores } = require('../utils/errores');
const { esFechaValida, ahora } = require('../utils/fechas');

const TIPOS = ['DANO_VEHICULO', 'CHOQUE', 'ROBO', 'RECLAMO', 'OTRO'];
const ESTADOS = ['ABIERTO', 'CERRADO'];
const REGEX_PLACA = /^[A-Za-z0-9 -]{3,15}$/;
const REGEX_FECHA_HORA = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::\d{2})?$/;

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

// "2026-11-24T14:30" o "2026-11-24 14:30" -> "2026-11-24 14:30:00" (o null si no es válida)
function normalizarFechaHora(valor) {
  const m = REGEX_FECHA_HORA.exec(texto(valor));
  if (!m || !esFechaValida(m[1]) || Number(m[2]) > 23 || Number(m[3]) > 59) return null;
  return `${m[1]} ${m[2]}:${m[3]}:00`;
}

// POST /api/incidentes  →  { fecha_hora, placa, tipo, descripcion }
function validarIncidente(cuerpo) {
  const datos = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const errores = {};
  const limpio = {
    fecha_hora: texto(datos.fecha_hora) ? normalizarFechaHora(datos.fecha_hora) : ahora(),
    placa: texto(datos.placa).toUpperCase() || null,
    tipo: texto(datos.tipo).toUpperCase(),
    descripcion: texto(datos.descripcion)
  };

  if (!limpio.fecha_hora) errores.fecha_hora = 'Indique la fecha y hora del incidente.';
  else if (limpio.fecha_hora > ahora()) errores.fecha_hora = 'La fecha y hora no puede ser futura.';
  if (limpio.placa && !REGEX_PLACA.test(limpio.placa)) {
    errores.placa = 'La placa solo admite letras, números y guion (3 a 15 caracteres).';
  }
  if (!TIPOS.includes(limpio.tipo)) errores.tipo = 'Seleccione el tipo de incidente.';
  if (limpio.descripcion.length < 10) errores.descripcion = 'Describa el incidente (mínimo 10 caracteres).';
  else if (limpio.descripcion.length > 500) errores.descripcion = 'La descripción admite máximo 500 caracteres.';

  lanzarSiHayErrores(errores);
  return limpio;
}

// GET /api/incidentes?desde=&hasta=&placa=&estado=
function validarFiltros(query) {
  const q = query || {};
  const errores = {};
  const filtros = {
    desde: texto(q.desde) || null,
    hasta: texto(q.hasta) || null,
    placa: texto(q.placa).toUpperCase().replace(/[\s-]/g, '') || null,
    estado: texto(q.estado).toUpperCase() || null
  };
  if (filtros.desde && !esFechaValida(filtros.desde)) errores.desde = 'La fecha «desde» debe tener el formato AAAA-MM-DD.';
  if (filtros.hasta && !esFechaValida(filtros.hasta)) errores.hasta = 'La fecha «hasta» debe tener el formato AAAA-MM-DD.';
  if (filtros.estado && !ESTADOS.includes(filtros.estado)) errores.estado = 'El estado debe ser ABIERTO o CERRADO.';
  lanzarSiHayErrores(errores);
  return filtros;
}

// POST /api/incidentes/:id/cerrar  →  { solucion }
function validarCierre(cuerpo) {
  const solucion = texto(cuerpo?.solucion);
  const errores = {};
  if (solucion.length < 5) errores.solucion = 'Indique cómo se resolvió el incidente (mínimo 5 caracteres).';
  else if (solucion.length > 300) errores.solucion = 'La solución admite máximo 300 caracteres.';
  lanzarSiHayErrores(errores);
  return solucion;
}

module.exports = { TIPOS, validarIncidente, validarFiltros, validarCierre, normalizarFechaHora };
