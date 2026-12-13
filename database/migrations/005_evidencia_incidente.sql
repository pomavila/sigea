-- =====================================================================
-- SIGEA - Migración 005 | Sprint 3 | HU-07 (T28)
-- Archivo: database/migrations/005_evidencia_incidente.sql
-- Si ya tienes sigea_db con datos, ejecútalo UNA vez (después de la 004):
-- crea la tabla evidencia_incidente. No cambia ningún dato.
-- =====================================================================

USE sigea_db;

-- ---------------------------------------------------------------------
-- 10. EVIDENCIA_INCIDENTE  (Sprint 3 · HU-07 · T28 · RN-11)
--     Enlace al clip de video de la cámara (Google Drive, YouTube no
--     listado, etc.). Solo GERENCIA registra y ve la evidencia.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evidencia_incidente (
    id_evidencia     INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    id_incidente     INT UNSIGNED  NOT NULL,
    url              VARCHAR(500)  NOT NULL,
    descripcion      VARCHAR(150)  NULL,              -- p. ej. "Cámara 2, 14:05 a 14:07"
    id_usuario       INT UNSIGNED  NOT NULL,
    fecha_registro   DATETIME      NOT NULL,
    CONSTRAINT pk_evidencia PRIMARY KEY (id_evidencia),
    CONSTRAINT fk_evidencia_incidente FOREIGN KEY (id_incidente) REFERENCES incidente (id_incidente)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_evidencia_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
