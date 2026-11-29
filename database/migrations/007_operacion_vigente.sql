-- =====================================================================
-- SIGEA - Migración 007 | Revisión final de pagos digitales (RN-08)
-- Archivo: database/migrations/007_operacion_vigente.sql
-- Se puede ejecutar más de una vez: si el cambio ya existe, no hace nada.
--
-- ¿Qué corrige?
--   Antes, el n.º de operación era único en TODOS los pagos, incluidos los
--   ANULADOS. Si gerencia anulaba un pago mal registrado (por ejemplo, con
--   el contrato equivocado), ya no se podía registrar el pago correcto con
--   la misma constancia de Yape o Plin.
--   Ahora el número es único solo entre los pagos REGISTRADOS (vigentes):
--   la columna calculada operacion_vigente vale el n.º de operación si el
--   pago está registrado y NULL si fue anulado (MySQL permite varios NULL).
-- =====================================================================

USE sigea_db;

-- Los números ya guardados se normalizan igual que en la API: sin espacios y en mayúsculas
UPDATE pago
   SET nro_operacion = UPPER(REPLACE(nro_operacion, ' ', ''))
 WHERE nro_operacion IS NOT NULL
   AND nro_operacion <> UPPER(REPLACE(nro_operacion, ' ', ''));

SET @falta := (SELECT COUNT(*) = 0 FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pago' AND COLUMN_NAME = 'operacion_vigente');

SET @sql := IF(@falta,
  'ALTER TABLE pago
     ADD COLUMN operacion_vigente VARCHAR(30)
       GENERATED ALWAYS AS (IF(estado = ''REGISTRADO'', nro_operacion, NULL)) STORED,
     ADD CONSTRAINT uq_pago_operacion_vigente UNIQUE (operacion_vigente),
     DROP INDEX uq_pago_nro_operacion',
  'SELECT ''007 ya aplicada'' AS aviso');

PREPARE paso FROM @sql;
EXECUTE paso;
DEALLOCATE PREPARE paso;
