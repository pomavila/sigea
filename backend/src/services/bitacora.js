/* =========================================================
   SIGEA · Bitácora de monitoreo (Sprint 3 · HU-08 · RN-12)

   - Validación de cada registro.
   - Reporte semanal: qué turnos de la semana se cubrieron,
     cuáles quedaron sin monitoreo y cuántas horas vigiló cada
     responsable.
   ========================================================= */

'use strict';

const bitacoraModel = require('../models/bitacora.model');
const { lanzarSiHayErrores } = require('../utils/errores');
const { esFechaValida, hoy, ahora, sumarDias } = require('../utils/fechas');

const TURNOS = ['MANANA', 'TARDE', 'NOCHE'];
const NOVEDADES = ['SIN_NOVEDAD', 'CON_NOVEDAD'];
const REGEX_HORA = /^([01]\d|2[0-3]):([0-5]\d)(?::00)?$/;
const REGEX_CAMARAS = /^[0-9A-Za-zÁÉÍÓÚáéíóúñÑ ,.-]{1,60}$/;

function texto(v) { return typeof v === 'string' ? v.trim() : ''; }
function minutos(hora) { const [h, m] = hora.split(':').map(Number); return h * 60 + m; }

/**
 * RN-12: fecha válida y no futura; hora de fin mayor que la de inicio;
 * si hubo novedad, las observaciones son obligatorias.
 */
function validarRegistro(cuerpo) {
  const d = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const errores = {};
  const limpio = {
    fecha: texto(d.fecha) || hoy(),
    turno: texto(d.turno).toUpperCase(),
    hora_inicio: texto(d.hora_inicio),
    hora_fin: texto(d.hora_fin),
    camaras: texto(d.camaras),
    novedad: texto(d.novedad).toUpperCase() || 'SIN_NOVEDAD',
    observaciones: texto(d.observaciones) || null,
    id_incidente: d.id_incidente ? Number(d.id_incidente) : null
  };

  if (!esFechaValida(limpio.fecha)) errores.fecha = 'La fecha debe tener el formato AAAA-MM-DD.';
  else if (limpio.fecha > hoy()) errores.fecha = 'No se puede registrar la bitácora de un día futuro.';
  if (!TURNOS.includes(limpio.turno)) errores.turno = 'Seleccione el turno (mañana, tarde o noche).';
  if (!REGEX_HORA.test(limpio.hora_inicio)) errores.hora_inicio = 'Indique la hora de inicio (HH:MM).';
  if (!REGEX_HORA.test(limpio.hora_fin)) errores.hora_fin = 'Indique la hora de fin (HH:MM).';
  else if (!errores.hora_inicio && minutos(limpio.hora_fin) <= minutos(limpio.hora_inicio)) {
    errores.hora_fin = 'La hora de fin debe ser mayor que la de inicio.';
  }
  if (!REGEX_CAMARAS.test(limpio.camaras)) errores.camaras = 'Indique qué cámaras revisó (por ejemplo: 1, 2, 3, 4).';
  if (!NOVEDADES.includes(limpio.novedad)) errores.novedad = 'Indique si hubo novedad.';
  if (limpio.novedad === 'CON_NOVEDAD' && (!limpio.observaciones || limpio.observaciones.length < 5)) {
    errores.observaciones = 'Si hubo novedad, describa lo observado (mínimo 5 caracteres).';
  }
  if (limpio.observaciones && limpio.observaciones.length > 500) errores.observaciones = 'Las observaciones admiten máximo 500 caracteres.';
  if (limpio.id_incidente !== null && (!Number.isInteger(limpio.id_incidente) || limpio.id_incidente < 1)) {
    errores.id_incidente = 'El número de incidente no es válido.';
  }

  lanzarSiHayErrores(errores);
  limpio.hora_inicio = `${limpio.hora_inicio.slice(0, 5)}:00`;
  limpio.hora_fin = `${limpio.hora_fin.slice(0, 5)}:00`;
  return limpio;
}

async function registrar(cuerpo, idUsuario) {
  const datos = validarRegistro(cuerpo);
  const id = await bitacoraModel.registrar({ ...datos, id_usuario: idUsuario, fecha_registro: ahora() });
  return bitacoraModel.buscarPorId(id);
}

// Lunes de la semana de una fecha "AAAA-MM-DD"
function lunesDe(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  const diaSemana = new Date(Date.UTC(a, m - 1, d)).getUTCDay(); // 0 = domingo
  return sumarDias(fecha, diaSemana === 0 ? -6 : 1 - diaSemana);
}

/**
 * Regla pura del reporte semanal: recibe los registros de 7 días
 * (desde el lunes) y arma la cobertura por día y turno.
 */
function armarReporte(desde, registros) {
  const dias = [];
  for (let i = 0; i < 7; i++) {
    const fecha = sumarDias(desde, i);
    const delDia = registros.filter(r => r.fecha === fecha);
    const turnos = Object.fromEntries(TURNOS.map(t => [t, delDia.filter(r => r.turno === t)]));
    dias.push({ fecha, turnos, sin_cubrir: TURNOS.filter(t => turnos[t].length === 0) });
  }
  const responsables = new Map();
  registros.forEach(r => {
    const actual = responsables.get(r.responsable) || { responsable: r.responsable, registros: 0, minutos: 0, con_novedad: 0 };
    actual.registros += 1;
    actual.minutos += minutos(r.hora_fin) - minutos(r.hora_inicio);
    if (r.novedad === 'CON_NOVEDAD') actual.con_novedad += 1;
    responsables.set(r.responsable, actual);
  });
  return {
    desde,
    hasta: sumarDias(desde, 6),
    total_registros: registros.length,
    con_novedad: registros.filter(r => r.novedad === 'CON_NOVEDAD').length,
    turnos_cubiertos: dias.reduce((s, d) => s + (3 - d.sin_cubrir.length), 0),
    turnos_sin_cubrir: dias.reduce((s, d) => s + d.sin_cubrir.length, 0),
    por_responsable: [...responsables.values()].map(r => ({ ...r, horas: Math.round(r.minutos / 6) / 10 })),
    dias
  };
}

async function reporteSemanal(fecha = hoy()) {
  const desde = lunesDe(fecha);
  return armarReporte(desde, await bitacoraModel.listarEntre(desde, sumarDias(desde, 6)));
}

module.exports = { TURNOS, validarRegistro, registrar, lunesDe, armarReporte, reporteSemanal };
