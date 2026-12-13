/* =========================================================
   SIGEA · Controlador de reportes mensuales (Sprint 4 · HU-10 · T40 y T41)
   GET /api/reportes/:tipo?mes=AAAA-MM&formato=pdf|xlsx|json   (solo GERENCIA)
   tipo: cobranza | incidentes
   ========================================================= */

'use strict';

const reportes = require('../services/reportes');

const TIPOS_MIME = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

async function descargar(req, res) {
  const texto = v => (typeof v === 'string' ? v.trim().toLowerCase() : '');
  const r = await reportes.generar(req.params.tipo, texto(req.query.mes), texto(req.query.formato) || 'json');
  if (r.formato === 'json') return res.json(r.datos);
  res.set({
    'Content-Type': TIPOS_MIME[r.formato],
    'Content-Disposition': `attachment; filename="${r.nombre}"`,
    'Content-Length': r.archivo.length
  });
  res.send(r.archivo);
}

module.exports = { descargar };
