-- =====================================================================
-- SIGEA - Migración 004 | Sprint 3 | HU-06 (T25)
-- Archivo: database/migrations/004_incidente.sql
-- Si ya tienes sigea_db con datos, ejecútalo UNA vez: crea la tabla
-- incidente. No cambia ningún dato. (Desde cero: npm run db:reset)
-- =====================================================================

USE sigea_db;

-- ---------------------------------------------------------------------
-- 9. INCIDENTE  (Sprint 3 · HU-06 · T25 · RN-10)
--    Daños, choques, robos o reclamos ocurridos en el estacionamiento.
--    Un incidente no se borra: se CIERRA con la solución aplicada.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS incidente (
    id_incidente     INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    fecha_hora       DATETIME      NOT NULL,          -- cuándo ocurrió (hora de Huancayo)
    placa            VARCHAR(15)   NULL,              -- vehículo involucrado, si lo hay
    id_contrato      INT UNSIGNED  NULL,              -- si la placa es de un abonado
    tipo             ENUM('DANO_VEHICULO','CHOQUE','ROBO','RECLAMO','OTRO') NOT NULL,
    descripcion      VARCHAR(500)  NOT NULL,
    estado           ENUM('ABIERTO','CERRADO') NOT NULL DEFAULT 'ABIERTO',
    id_usuario       INT UNSIGNED  NOT NULL,          -- quién lo registró
    fecha_registro   DATETIME      NOT NULL,
    cerrado_por      INT UNSIGNED  NULL,
    fecha_cierre     DATETIME      NULL,
    solucion         VARCHAR(300)  NULL,
    CONSTRAINT pk_incidente PRIMARY KEY (id_incidente),
    CONSTRAINT fk_incidente_contrato FOREIGN KEY (id_contrato) REFERENCES contrato (id_contrato)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_incidente_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_incidente_cerrado_por FOREIGN KEY (cerrado_por) REFERENCES usuario (id_usuario)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_incidente_fecha (fecha_hora),
    INDEX idx_incidente_placa (placa)
) ENGINE=InnoDB;

