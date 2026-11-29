/* =========================================================
   SIGEA · Controlador de incidentes (Sprint 3 · HU-06 · T25)

   RN-10: cualquier usuario con sesión registra un incidente;
   solo GERENCIA lo cierra, y un incidente cerrado no se modifica.
   ========================================================= */

'use strict';

const incidenteModel = require('../models/incidente.model');
const abonadoModel = require('../models/abonado.model');
const { validarIncidente, validarFiltros, validarCierre } = require('../validators/incidente.validator');
const { leerId, ErrorApi } = require('../utils/errores');
const { ahora } = require('../utils/fechas');

// Si la placa es de un abonado con contrato vigente, el incidente queda unido a ese contrato
async function contratoDeLaPlaca(placa) {
  if (!placa) return null;
  const filas = await abonadoModel.contratosPorPlaca(placa.replace(/[\s-]/g, ''));
  return filas[0]?.id_contrato || null;
}

// POST /api/incidentes
async function registrar(req, res) {
  const datos = validarIncidente(req.body);
  const id = await incidenteModel.registrar({
    ...datos,
    id_contrato: await contratoDeLaPlaca(datos.placa),
    id_usuario: req.usuario.id_usuario,
    fecha_registro: ahora()
  });
  res.status(201).json(await incidenteModel.buscarPorId(id));
}

// GET /api/incidentes?desde=&hasta=&placa=&estado=
async function listar(req, res) {
  const incidentes = await incidenteModel.listar(validarFiltros(req.query));
  res.json({
    total: incidentes.length,
    abiertos: incidentes.filter(i => i.estado === 'ABIERTO').length,
    cerrados: incidentes.filter(i => i.estado === 'CERRADO').length,
    incidentes
  });
}

// GET /api/incidentes/:id
async function obtener(req, res) {
  const incidente = await incidenteModel.buscarPorId(leerId(req.params.id));
  if (!incidente) throw new ErrorApi(404, 'El incidente no existe.');
  res.json(incidente);
}

// POST /api/incidentes/:id/cerrar  →  solo GERENCIA (se controla en la ruta)
async function cerrar(req, res) {
  const idIncidente = leerId(req.params.id);
  const solucion = validarCierre(req.body);
  await incidenteModel.cerrar({ id_incidente: idIncidente, id_usuario: req.usuario.id_usuario, solucion, fecha_cierre: ahora() });
  res.json(await incidenteModel.buscarPorId(idIncidente));
}

module.exports = { registrar, listar, obtener, cerrar };
