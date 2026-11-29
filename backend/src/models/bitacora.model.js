/* =========================================================
   SIGEA · Modelo de la bitácora de monitoreo
   Sprint 3 · HU-08 Bitácora de monitoreo · Tarea T32
   ========================================================= */

'use strict';

const { pool } = require('../config/db');
const { ErrorApi } = require('../utils/errores');

const SELECT_BITACORA = `
  SELECT b.id_bitacora, b.fecha, b.turno, b.hora_inicio, b.hora_fin, b.camaras, b.novedad,
         b.observaciones, b.id_incidente, b.fecha_registro,
         u.id_usuario, u.nombre AS responsable
    FROM bitacora_monitoreo b
    JOIN usuario u ON u.id_usuario = b.id_usuario`;

async function registrar(datos) {
  try {
    const [r] = await pool.execute(
      `INSERT INTO bitacora_monitoreo
         (fecha, turno, hora_inicio, hora_fin, camaras, novedad, observaciones, id_incidente, id_usuario, fecha_registro)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [datos.fecha, datos.turno, datos.hora_inicio, datos.hora_fin, datos.camaras, datos.novedad,
       datos.observaciones, datos.id_incidente, datos.id_usuario, datos.fecha_registro]
    );
    return r.insertId;
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new ErrorApi(409, 'Usted ya registró la bitácora de ese turno en esa fecha.', {
        turno: 'Usted ya registró la bitácora de ese turno en esa fecha.'
      });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      throw new ErrorApi(400, 'El incidente indicado no existe.', { id_incidente: 'El incidente indicado no existe.' });
    }
    throw error;
  }
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(`${SELECT_BITACORA} WHERE b.id_bitacora = ?`, [id]);
  return filas[0] || null;
}

// Registros entre dos fechas (incluidas), ordenados por día y turno
async function listarEntre(desde, hasta) {
  const [filas] = await pool.execute(
    `${SELECT_BITACORA}
      WHERE b.fecha BETWEEN ? AND ?
      ORDER BY b.fecha, FIELD(b.turno, 'MANANA', 'TARDE', 'NOCHE'), b.hora_inicio`,
    [desde, hasta]
  );
  return filas;
}

module.exports = { registrar, buscarPorId, listarEntre };
