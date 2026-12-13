/* =========================================================
   SIGEA · Controlador de evidencias de video (Sprint 3 · HU-07 · T28)

   RN-11: la evidencia de video es un ENLACE (https) al clip de la
   cámara guardado en Google Drive, YouTube (no listado) u otro
   servicio. Solo GERENCIA la registra y la ve (se controla en la ruta).
   La evidencia no se borra: queda como respaldo del incidente.
   ========================================================= */

'use strict';

const evidenciaModel = require('../models/evidencia.model');
const incidenteModel = require('../models/incidente.model');
const { leerId, ErrorApi, lanzarSiHayErrores } = require('../utils/errores');
const { ahora } = require('../utils/fechas');

function validarEvidencia(cuerpo) {
  const datos = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const url = typeof datos.url === 'string' ? datos.url.trim() : '';
  const descripcion = typeof datos.descripcion === 'string' ? datos.descripcion.trim() : '';
  const errores = {};

  let valida = false;
  try {
    const u = new URL(url);
    valida = u.protocol === 'https:' && Boolean(u.hostname.includes('.'));
  } catch { /* no es una URL */ }
  if (!url) errores.url = 'Pegue el enlace del video.';
  else if (!valida || url.length > 500) errores.url = 'El enlace debe empezar con https:// (por ejemplo, de Google Drive o YouTube).';
  if (descripcion.length > 150) errores.descripcion = 'La descripción admite máximo 150 caracteres.';

  lanzarSiHayErrores(errores);
  return { url, descripcion: descripcion || null };
}

async function incidenteExistente(id) {
  const incidente = await incidenteModel.buscarPorId(id);
  if (!incidente) throw new ErrorApi(404, 'El incidente no existe.');
  return incidente;
}

// GET /api/incidentes/:id/evidencias
async function listar(req, res) {
  const id = leerId(req.params.id);
  await incidenteExistente(id);
  res.json(await evidenciaModel.listarDeIncidente(id));
}

// POST /api/incidentes/:id/evidencias  { url, descripcion }
async function registrar(req, res) {
  const id = leerId(req.params.id);
  await incidenteExistente(id);
  const datos = validarEvidencia(req.body);
  await evidenciaModel.registrar({ id_incidente: id, ...datos, id_usuario: req.usuario.id_usuario, fecha_registro: ahora() });
  res.status(201).json(await evidenciaModel.listarDeIncidente(id));
}

module.exports = { listar, registrar, validarEvidencia };
