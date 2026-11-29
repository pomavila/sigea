/* =========================================================
   SIGEA · Modelo de evidencias de incidentes
   Sprint 3 · HU-07 Evidencia de video · Tarea T28
   ========================================================= */

'use strict';

const { pool } = require('../config/db');

async function registrar({ id_incidente, url, descripcion, id_usuario, fecha_registro }) {
  const [r] = await pool.execute(
    `INSERT INTO evidencia_incidente (id_incidente, url, descripcion, id_usuario, fecha_registro)
     VALUES (?, ?, ?, ?, ?)`,
    [id_incidente, url, descripcion, id_usuario, fecha_registro]
  );
  return r.insertId;
}

async function listarDeIncidente(idIncidente) {
  const [filas] = await pool.execute(
    `SELECT ev.id_evidencia, ev.url, ev.descripcion, ev.fecha_registro, u.nombre AS registrado_por
       FROM evidencia_incidente ev
       JOIN usuario u ON u.id_usuario = ev.id_usuario
      WHERE ev.id_incidente = ?
      ORDER BY ev.fecha_registro, ev.id_evidencia`,
    [idIncidente]
  );
  return filas;
}

module.exports = { registrar, listarDeIncidente };
