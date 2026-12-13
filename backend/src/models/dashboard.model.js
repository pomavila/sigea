/* =========================================================
   SIGEA · Consultas del dashboard gerencial
   Sprint 4 · HU-09 Dashboard gerencial · Tarea T37
   Todas reciben el rango [desde, hasta] (fechas "AAAA-MM-DD", incluidas).
   ========================================================= */

'use strict';

const { pool } = require('../config/db');

// Pagos vigentes del rango, con el tipo de vehículo (abonado de carro, moto o carreta)
async function pagosEntre(desde, hasta) {
  const [filas] = await pool.execute(
    `SELECT DATE(p.fecha_pago) AS fecha, p.monto, p.medio_pago, v.tipo AS tipo_vehiculo
       FROM pago p
       JOIN contrato c ON c.id_contrato = p.id_contrato
       JOIN vehiculo v ON v.id_vehiculo = c.id_vehiculo
      WHERE p.estado = 'REGISTRADO'
        AND p.fecha_pago >= ? AND p.fecha_pago < DATE_ADD(?, INTERVAL 1 DAY)`,
    [desde, hasta]
  );
  return filas.map(f => ({ ...f, monto: Number(f.monto) }));
}

// Ocupación actual: un espacio está ocupado si tiene un contrato VIGENTE
async function ocupacionPorTipo() {
  const [filas] = await pool.execute(
    `SELECT e.tipo, COUNT(*) AS total, COUNT(c.id_contrato) AS ocupados
       FROM espacio e
       LEFT JOIN contrato c ON c.id_espacio = e.id_espacio AND c.estado = 'VIGENTE'
      GROUP BY e.tipo
      ORDER BY FIELD(e.tipo, 'TECHADO', 'EXTERIOR', 'ALMACEN')`
  );
  return filas.map(f => ({ tipo: f.tipo, total: Number(f.total), ocupados: Number(f.ocupados) }));
}

// Consultas de salida por hora del día (movimiento de vehículos registrado en la salida)
async function salidasPorHora(desde, hasta) {
  const [filas] = await pool.execute(
    `SELECT HOUR(fecha_hora) AS hora, COUNT(*) AS total,
            SUM(resultado = 'CON_DEUDA') AS con_deuda,
            SUM(resultado = 'AL_DIA') AS al_dia,
            SUM(resultado = 'NO_ABONADO') AS no_abonado
       FROM alerta_salida
      WHERE fecha_hora >= ? AND fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)
      GROUP BY HOUR(fecha_hora)`,
    [desde, hasta]
  );
  return filas.map(f => ({ hora: Number(f.hora), total: Number(f.total), con_deuda: Number(f.con_deuda), al_dia: Number(f.al_dia), no_abonado: Number(f.no_abonado) }));
}

async function incidentesPorTipo(desde, hasta) {
  const [filas] = await pool.execute(
    `SELECT tipo, estado, COUNT(*) AS total
       FROM incidente
      WHERE fecha_hora >= ? AND fecha_hora < DATE_ADD(?, INTERVAL 1 DAY)
      GROUP BY tipo, estado`,
    [desde, hasta]
  );
  return filas.map(f => ({ tipo: f.tipo, estado: f.estado, total: Number(f.total) }));
}

async function bitacoraEntre(desde, hasta) {
  const [filas] = await pool.execute(
    `SELECT COUNT(*) AS registros, COALESCE(SUM(novedad = 'CON_NOVEDAD'), 0) AS con_novedad
       FROM bitacora_monitoreo
      WHERE fecha BETWEEN ? AND ?`,
    [desde, hasta]
  );
  return { registros: Number(filas[0].registros), con_novedad: Number(filas[0].con_novedad) };
}

module.exports = { pagosEntre, ocupacionPorTipo, salidasPorHora, incidentesPorTipo, bitacoraEntre };
