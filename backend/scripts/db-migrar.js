/* =========================================================
   SIGEA · Aplicar migraciones sin borrar los datos
   Ejecuta uno o más archivos de database/migrations sobre la base
   del .env (npm run db:migrar) o de la nube (npm run db:migrar:nube).

   Uso:  npm run db:migrar -- 004_incidente.sql 005_evidencia_incidente.sql
         npm run db:migrar            (sin archivos: lista las migraciones)
   ========================================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const { opcionesSsl } = require('../src/config/db');

const CARPETA = path.join(__dirname, '..', '..', 'database', 'migrations');

async function main(archivos) {
  if (archivos.length === 0) {
    console.log('Migraciones disponibles:\n  ' + fs.readdirSync(CARPETA).filter(a => a.endsWith('.sql')).join('\n  '));
    return;
  }
  const base = process.env.DB_NAME;
  if (!/^[A-Za-z0-9_]+$/.test(base || '')) throw new Error('DB_NAME no válido: ' + base);

  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
    ssl: opcionesSsl()
  });
  try {
    for (const nombre of archivos) {
      const archivo = path.join(CARPETA, path.basename(nombre)); // solo archivos de la carpeta migrations
      const sql = fs.readFileSync(archivo, 'utf8').replace(/\bsigea_db\b/g, base);
      await conexion.query(sql);
      console.log(`Aplicada: ${path.basename(archivo)} → ${base}`);
    }
  } finally {
    await conexion.end();
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error('Error al aplicar la migración:', error.message);
  process.exit(1);
});
