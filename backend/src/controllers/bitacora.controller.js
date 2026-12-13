/* =========================================================
   SIGEA · Controlador de la bitácora de monitoreo (Sprint 3 · HU-08 · T32)
   ========================================================= */

'use strict';

const bitacora = require('../services/bitacora');
const bitacoraModel = require('../models/bitacora.model');
const { validarFecha } = require('../validators/salida.validator');

// POST /api/bitacora  →  el responsable es el usuario que inició sesión
async function registrar(req, res) {
  res.status(201).json(await bitacora.registrar(req.body, req.usuario.id_usuario));
}

// GET /api/bitacora?fecha=  →  registros de un día
async function delDia(req, res) {
  const fecha = validarFecha(req.query.fecha);
  res.json({ fecha, registros: await bitacoraModel.listarEntre(fecha, fecha) });
}

// GET /api/bitacora/reporte?fecha=  →  semana (lunes a domingo) que contiene esa fecha · GERENCIA
async function reporte(req, res) {
  res.json(await bitacora.reporteSemanal(validarFecha(req.query.fecha)));
}

module.exports = { registrar, delDia, reporte };
