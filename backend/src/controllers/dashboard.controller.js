/* =========================================================
   SIGEA · Controlador del dashboard gerencial (Sprint 4 · HU-09 · T37)
   ========================================================= */

'use strict';

const dashboard = require('../services/dashboard');

// GET /api/dashboard?mes=2026-12  →  indicadores del mes (solo GERENCIA)
async function obtener(req, res) {
  res.json(await dashboard.datosDelMes(typeof req.query.mes === 'string' ? req.query.mes.trim() : ''));
}

module.exports = { obtener };
