/* =========================================================
   SIGEA · Dashboard gerencial (Sprint 4 · HU-09 · T37)

   Reúne en una sola respuesta los indicadores del mes:
   ingresos (por día, medio de pago y tipo de vehículo),
   ocupación, movimiento en la salida por hora, morosidad con
   la fecha del último pago de cada abonado, incidentes y bitácora.

   Nota: los ingresos de clientes por hora los registra el
   parquímetro, que no está conectado a SIGEA. El dashboard
   muestra los ingresos de abonados.
   ========================================================= */

'use strict';

const modelo = require('../models/dashboard.model');
const cobranza = require('./cobranza');
const reglas = require('./reglas');
const { ErrorApi } = require('../utils/errores');
const { hoy, sumarDias, sumarMeses, esFechaValida } = require('../utils/fechas');

const MEDIOS = ['EFECTIVO', 'YAPE', 'PLIN', 'TRANSFERENCIA'];
const VEHICULOS = ['CARRO', 'MOTO', 'CARRETA'];
const TIPOS_INCIDENTE = ['DANO_VEHICULO', 'CHOQUE', 'ROBO', 'RECLAMO', 'OTRO'];

const centimos = lista => lista.reduce((s, x) => s + reglas.aCentimos(x.monto), 0);

// "2026-11" -> { mes, desde: "2026-11-01", hasta: último día del mes }
function rangoDelMes(mes) {
  const valor = mes || hoy().slice(0, 7);
  if (!/^\d{4}-\d{2}$/.test(valor) || !esFechaValida(`${valor}-01`)) {
    throw new ErrorApi(400, 'El mes debe tener el formato AAAA-MM.', { mes: 'El mes debe tener el formato AAAA-MM.' });
  }
  const desde = `${valor}-01`;
  return { mes: valor, desde, hasta: sumarDias(sumarMeses(desde, 1), -1) };
}

/** Regla pura: arma los ingresos del rango a partir de los pagos. */
function resumirIngresos(desde, hasta, pagos) {
  const porDia = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    porDia.push({ fecha: f, total: centimos(pagos.filter(p => p.fecha === f)) / 100 });
  }
  return {
    total: centimos(pagos) / 100,
    cantidad: pagos.length,
    por_dia: porDia,
    por_medio: MEDIOS.map(m => ({ medio: m, total: centimos(pagos.filter(p => p.medio_pago === m)) / 100 })),
    por_tipo_vehiculo: VEHICULOS.map(t => ({ tipo: t, total: centimos(pagos.filter(p => p.tipo_vehiculo === t)) / 100 }))
  };
}

async function morosidad() {
  const abonados = await cobranza.listarAbonados();
  const morosos = abonados
    .filter(a => a.saldo_pendiente > 0 || a.estado === reglas.ESTADOS.VENCIDO)
    .sort((x, y) => y.saldo_pendiente - x.saldo_pendiente)
    .map(a => ({
      id_abonado: a.id_abonado,
      abonado: `${a.nombres} ${a.apellidos}`,
      celular: a.celular,
      placa: a.vehiculo.placa_codigo,
      espacio: a.espacio.codigo,
      estado: a.estado,
      meses_adeudados: a.meses_adeudados,
      saldo_pendiente: a.saldo_pendiente,
      pagado_hasta: a.pagado_hasta,
      fecha_ultimo_pago: a.fecha_ultimo_pago
    }));
  return {
    contratos_vigentes: abonados.length,
    morosos: morosos.length,
    porcentaje: abonados.length ? Math.round((morosos.length / abonados.length) * 1000) / 10 : 0,
    saldo_total: morosos.reduce((s, m) => s + reglas.aCentimos(m.saldo_pendiente), 0) / 100,
    lista: morosos
  };
}

async function datosDelMes(mesTexto) {
  const { mes, desde, hasta } = rangoDelMes(mesTexto);
  const hastaReal = hasta < hoy() ? hasta : (hoy() < desde ? desde : hoy()); // el mes en curso llega hasta hoy
  const [pagos, ocupacion, salidas, incidentes, bitacora, mora] = await Promise.all([
    modelo.pagosEntre(desde, hasta), modelo.ocupacionPorTipo(), modelo.salidasPorHora(desde, hasta),
    modelo.incidentesPorTipo(desde, hasta), modelo.bitacoraEntre(desde, hasta), morosidad()
  ]);

  const totalEspacios = ocupacion.reduce((s, o) => s + o.total, 0);
  const ocupados = ocupacion.reduce((s, o) => s + o.ocupados, 0);
  const porHora = Array.from({ length: 24 }, (_, h) => salidas.find(s => s.hora === h) || { hora: h, total: 0, con_deuda: 0, al_dia: 0, no_abonado: 0 });
  const sumaInc = filtro => incidentes.filter(filtro).reduce((s, i) => s + i.total, 0);

  return {
    mes, desde, hasta,
    ingresos: resumirIngresos(desde, hastaReal, pagos),
    ocupacion: {
      total: totalEspacios, ocupados, libres: totalEspacios - ocupados,
      porcentaje: totalEspacios ? Math.round((ocupados / totalEspacios) * 1000) / 10 : 0,
      por_tipo: ocupacion
    },
    salidas: {
      total: porHora.reduce((s, h) => s + h.total, 0),
      con_deuda: porHora.reduce((s, h) => s + h.con_deuda, 0),
      por_hora: porHora
    },
    morosidad: mora,
    incidentes: {
      total: sumaInc(() => true),
      abiertos: sumaInc(i => i.estado === 'ABIERTO'),
      cerrados: sumaInc(i => i.estado === 'CERRADO'),
      por_tipo: TIPOS_INCIDENTE.map(t => ({ tipo: t, total: sumaInc(i => i.tipo === t) }))
    },
    bitacora
  };
}

module.exports = { rangoDelMes, resumirIngresos, datosDelMes, morosidad };
