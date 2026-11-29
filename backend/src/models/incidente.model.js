/* =========================================================
   SIGEA · Modelo de incidentes (tabla incidente)
   Sprint 3 · HU-06 Registro de incidentes · Tarea T25
   ========================================================= */

'use strict';

const { pool } = require('../config/db');
const { ErrorApi } = require('../utils/errores');

const SELECT_INCIDENTES = `
  SELECT i.id_incidente, i.fecha_hora, i.placa, i.id_contrato, i.tipo, i.descripcion, i.estado,
         i.fecha_registro, i.fecha_cierre, i.solucion,
         u.nombre  AS registrado_por,
         uc.nombre AS cerrado_por,
         a.id_abonado, CONCAT(a.nombres, ' ', a.apellidos) AS abonado,
         (SELECT COUNT(*) FROM evidencia_incidente ev WHERE ev.id_incidente = i.id_incidente) AS num_evidencias
    FROM incidente i
    JOIN usuario u        ON u.id_usuario  = i.id_usuario
    LEFT JOIN usuario uc  ON uc.id_usuario = i.cerrado_por
    LEFT JOIN contrato c  ON c.id_contrato = i.id_contrato
    LEFT JOIN abonado a   ON a.id_abonado  = c.id_abonado`;

async function registrar({ fecha_hora, placa, id_contrato, tipo, descripcion, id_usuario, fecha_registro }) {
  const [r] = await pool.execute(
    `INSERT INTO incidente (fecha_hora, placa, id_contrato, tipo, descripcion, id_usuario, fecha_registro)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [fecha_hora, placa, id_contrato, tipo, descripcion, id_usuario, fecha_registro]
  );
  return r.insertId;
}

async function buscarPorId(idIncidente) {
  const [filas] = await pool.execute(`${SELECT_INCIDENTES} WHERE i.id_incidente = ?`, [idIncidente]);
  return filas[0] || null;
}

/**
 * Listado con filtros opcionales: rango de fechas (de ocurrencia), placa y estado.
 * Los filtros vacíos no se aplican.
 */
async function listar({ desde, hasta, placa, estado }) {
  const condiciones = [];
  const valores = [];
  if (desde) { condiciones.push('i.fecha_hora >= ?'); valores.push(desde); }
  if (hasta) { condiciones.push('i.fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)'); valores.push(hasta); }
  if (placa) {
    condiciones.push("REPLACE(REPLACE(UPPER(i.placa), '-', ''), ' ', '') LIKE ?");
    valores.push(`%${placa}%`);
  }
  if (estado) { condiciones.push('i.estado = ?'); valores.push(estado); }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const [filas] = await pool.execute(
    `${SELECT_INCIDENTES} ${where} ORDER BY i.fecha_hora DESC, i.id_incidente DESC`,
    valores
  );
  return filas;
}

// RN-10: solo se cierra un incidente abierto; el cierre guarda quién, cuándo y la solución
async function cerrar({ id_incidente, id_usuario, solucion, fecha_cierre }) {
  const [r] = await pool.execute(
    `UPDATE incidente
        SET estado = 'CERRADO', cerrado_por = ?, fecha_cierre = ?, solucion = ?
      WHERE id_incidente = ? AND estado = 'ABIERTO'`,
    [id_usuario, fecha_cierre, solucion, id_incidente]
  );
  if (r.affectedRows === 0) {
    const existe = await buscarPorId(id_incidente);
    if (!existe) throw new ErrorApi(404, 'El incidente no existe.');
    throw new ErrorApi(409, 'El incidente ya estaba cerrado.');
  }
}

module.exports = { registrar, buscarPorId, listar, cerrar };
