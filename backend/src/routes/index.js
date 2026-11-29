/* =========================================================
   SIGEA · Rutas de la API REST (todas empiezan con /api)

   Método  Ruta                        Rol que puede usarla
   ------  --------------------------  ---------------------------
   GET     /salud                      público
   POST    /auth/login                 público
   GET     /auth/perfil                cualquier usuario con sesión
   GET     /auth/prueba-gerencia       GERENCIA
   GET     /resumen                    cualquier usuario con sesión
   GET     /espacios                   cualquier usuario con sesión
   GET     /abonados                   cualquier usuario con sesión
   GET     /abonados/:id               cualquier usuario con sesión
   GET     /abonados/:id/estado        cualquier usuario con sesión
   GET     /abonados/:id/saldo         cualquier usuario con sesión
   GET     /abonados/:id/pagos         cualquier usuario con sesión
   POST    /abonados                   CAJA, GERENCIA
   PUT     /abonados/:id               CAJA, GERENCIA
   POST    /pagos                      CAJA, GERENCIA   (RN-05)
   POST    /pagos/:id/anular           GERENCIA         (RN-05)
   GET     /salida/verificar?placa=    cualquier usuario con sesión (Sprint 2 · HU-03)
   POST    /salida                     cualquier usuario con sesión (registra la alerta)
   GET     /alertas?fecha=             cualquier usuario con sesión
   GET     /caja/cuadre?fecha=         CAJA, GERENCIA   (Sprint 2 · HU-04)
   GET     /pagos/:id/comprobante      cualquier usuario con sesión (Sprint 2 · HU-05, PDF)
   GET     /pagos/:id/whatsapp         cualquier usuario con sesión (enlace wa.me)
   POST    /incidentes                 cualquier usuario con sesión (Sprint 3 · HU-06)
   GET     /incidentes?desde=&hasta=&placa=&estado=   cualquier usuario con sesión
   GET     /incidentes/:id             cualquier usuario con sesión
   POST    /incidentes/:id/cerrar      GERENCIA         (RN-10)
   GET     /incidentes/:id/evidencias  GERENCIA         (Sprint 3 · HU-07 · RN-11)
   POST    /incidentes/:id/evidencias  GERENCIA         (enlace https al video)
   POST    /bitacora                   cualquier usuario con sesión (Sprint 3 · HU-08 · RN-12)
   GET     /bitacora?fecha=            cualquier usuario con sesión
   GET     /bitacora/reporte?fecha=    GERENCIA         (reporte semanal)
   GET     /dashboard?mes=             GERENCIA         (Sprint 4 · HU-09)
   GET     /reportes/:tipo?mes=&formato=   GERENCIA     (Sprint 4 · HU-10: cobranza | incidentes; pdf | xlsx | json)
   ========================================================= */

'use strict';

const { Router } = require('express');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');
const { ROLES } = require('../config/seguridad');
const authRoutes = require('./auth.routes');
const abonadoController = require('../controllers/abonado.controller');
const pagoController = require('../controllers/pago.controller');
const salidaController = require('../controllers/salida.controller');
const cajaController = require('../controllers/caja.controller');
const incidenteController = require('../controllers/incidente.controller');
const evidenciaController = require('../controllers/evidencia.controller');
const bitacoraController = require('../controllers/bitacora.controller');
const dashboardController = require('../controllers/dashboard.controller');
const reporteController = require('../controllers/reporte.controller');

const router = Router();

// ---------- Rutas públicas ----------
router.get('/salud', (req, res) => {
  res.status(200).json({ estado: 'ok' });
});
router.use('/auth', authRoutes); // login, perfil y prueba de rol (auth.routes.js)

// ---------- Desde aquí todo exige haber iniciado sesión ----------
router.use(verificarToken);

router.get('/resumen', abonadoController.resumen);
router.get('/espacios', abonadoController.listarEspacios);

// Roles que pueden registrar o modificar información
const puedeEscribir = permitirRoles(ROLES.CAJA, ROLES.GERENCIA);

// HU-01 · Abonados
router.get('/abonados', abonadoController.listar);
router.post('/abonados', puedeEscribir, abonadoController.crear);
router.get('/abonados/:id', abonadoController.obtener);
router.put('/abonados/:id', puedeEscribir, abonadoController.actualizar);
router.get('/abonados/:id/estado', abonadoController.estado);

// HU-02 · Pagos y saldo
router.get('/abonados/:id/pagos', pagoController.historial);
router.get('/abonados/:id/saldo', pagoController.saldo);
router.post('/pagos', puedeEscribir, pagoController.registrar);
router.post('/pagos/:id/anular', permitirRoles(ROLES.GERENCIA), pagoController.anular);

// HU-05 · Comprobante digital (RN-09)
router.get('/pagos/:id/comprobante', pagoController.comprobantePdf);
router.get('/pagos/:id/whatsapp', pagoController.whatsapp);

// HU-03 · Alerta de salida (RN-07). La caja y el área operativa controlan la salida.
router.get('/salida/verificar', salidaController.verificar);
router.post('/salida', salidaController.registrar);
router.get('/alertas', salidaController.alertas);

// HU-04 · Cuadre del día por medio de pago (T19). Solo quien cobra o supervisa la caja.
router.get('/caja/cuadre', puedeEscribir, cajaController.cuadre);

// HU-06 · Registro de incidentes (RN-10). Todos registran; solo GERENCIA cierra.
router.post('/incidentes', incidenteController.registrar);
router.get('/incidentes', incidenteController.listar);
router.get('/incidentes/:id', incidenteController.obtener);
router.post('/incidentes/:id/cerrar', permitirRoles(ROLES.GERENCIA), incidenteController.cerrar);

// HU-07 · Evidencia de video (RN-11): solo GERENCIA la registra y la ve
router.get('/incidentes/:id/evidencias', permitirRoles(ROLES.GERENCIA), evidenciaController.listar);
router.post('/incidentes/:id/evidencias', permitirRoles(ROLES.GERENCIA), evidenciaController.registrar);

// HU-08 · Bitácora de monitoreo (RN-12). Todos registran; el reporte semanal es de GERENCIA.
router.post('/bitacora', bitacoraController.registrar);
router.get('/bitacora', bitacoraController.delDia);
router.get('/bitacora/reporte', permitirRoles(ROLES.GERENCIA), bitacoraController.reporte);

// HU-09 · Dashboard gerencial
router.get('/dashboard', permitirRoles(ROLES.GERENCIA), dashboardController.obtener);

// HU-10 · Reportes mensuales exportables en PDF y Excel
router.get('/reportes/:tipo', permitirRoles(ROLES.GERENCIA), reporteController.descargar);

module.exports = router;
