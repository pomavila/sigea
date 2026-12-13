-- =====================================================================
-- SIGEA - Migración 006 | Sprint 3 | HU-08 (T32)
-- Archivo: database/migrations/006_bitacora_monitoreo.sql
-- Si ya tienes sigea_db con datos, ejecútalo UNA vez (después de la 005):
-- crea la tabla bitacora_monitoreo. No cambia ningún dato.
-- =====================================================================

USE sigea_db;

-- ---------------------------------------------------------------------
-- 11. BITACORA_MONITOREO  (Sprint 3 · HU-08 · T32 · RN-12)
--     Quién vigiló las cámaras, en qué turno y qué observó.
--     Un usuario registra una sola vez cada turno de cada día.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bitacora_monitoreo (
    id_bitacora      INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    fecha            DATE          NOT NULL,
    turno            ENUM('MANANA','TARDE','NOCHE') NOT NULL,
    hora_inicio      TIME          NOT NULL,
    hora_fin         TIME          NOT NULL,
    camaras          VARCHAR(60)   NOT NULL,          -- cámaras revisadas, p. ej. "1, 2, 3, 4"
    novedad          ENUM('SIN_NOVEDAD','CON_NOVEDAD') NOT NULL DEFAULT 'SIN_NOVEDAD',
    observaciones    VARCHAR(500)  NULL,
    id_incidente     INT UNSIGNED  NULL,              -- si la novedad generó un incidente
    id_usuario       INT UNSIGNED  NOT NULL,          -- responsable del monitoreo
    fecha_registro   DATETIME      NOT NULL,
    CONSTRAINT pk_bitacora PRIMARY KEY (id_bitacora),
    CONSTRAINT uq_bitacora_turno UNIQUE (fecha, turno, id_usuario),
    CONSTRAINT ck_bitacora_horas CHECK (hora_fin > hora_inicio),
    CONSTRAINT fk_bitacora_incidente FOREIGN KEY (id_incidente) REFERENCES incidente (id_incidente)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_bitacora_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
