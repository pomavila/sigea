# Lista de verificación de seguridad de SIGEA (Sprint 4 · T46)

Revisión previa a la marcha blanca (día 29). Cada punto indica cómo se verifica.

| # | Control | Cómo está implementado | Verificación |
|---|---|---|---|
| 1 | Contraseñas cifradas | bcrypt (RN-06); nunca se guardan ni se devuelven en texto | `npm test`: «el login correcto devuelve token y rol, nunca la contraseña» |
| 2 | Sesión con vencimiento | JWT HS256 de 8 horas; el algoritmo está fijado | `npm test`: «el token dura 8 horas», «un token vencido ya no sirve» |
| 3 | Usuario desactivado | En cada petición se vuelve a leer el usuario; si está inactivo, 401 | `npm test`: «un usuario desactivado pierde el acceso» |
| 4 | Fuerza bruta | 5 intentos fallidos → bloqueo de 15 minutos (por IP y usuario) | `npm test`: «tras 5 intentos fallidos seguidos se bloquea el ingreso» |
| 5 | Permisos por rol | `permitirRoles` en cada ruta (tabla en `backend/src/routes/index.js`) | `npm test`: casos de 403 para CAJA y OPERATIVO |
| 6 | Inyección SQL | Todas las consultas usan parámetros `?` (consultas preparadas) | Revisión de `backend/src/models/*.js` |
| 7 | XSS | El frontend inserta datos con `textContent`, nunca con `innerHTML` | Revisión de `frontend/js/sigea.js` (`el`) |
| 8 | Enlaces de video | Solo se aceptan enlaces `https://` (RN-11) | `npm test`: CP-27 |
| 9 | Datos sensibles en caché | Las respuestas de `/api` llevan `Cache-Control: no-store` | Revisión de `backend/app.js` |
| 10 | Transporte | HTTPS en Render; MySQL en Aiven con SSL y certificado | `docs/DESPLIEGUE.md` |
| 11 | Secretos | `.env` y `.env.nube` no se suben a GitHub; `JWT_SECRET` lo genera Render | `.gitignore`, `render.yaml` |
| 12 | Trazabilidad | Pagos y comprobantes no se borran: se anulan con usuario, fecha y motivo; incidentes se cierran con solución | `npm test`: RN-05, RN-09, RN-10 |

## Pendiente antes de la entrega (día 30)

- [ ] Cambiar las contraseñas de los usuarios de prueba (`caja01`, `gerencia01`) por contraseñas personales.
- [ ] Crear un usuario por persona (no compartir usuarios entre turnos).
- [ ] Activar las copias de seguridad automáticas de la base en Aiven y anotar dónde se guardan.
- [ ] Revisar que solo la gerencia tenga acceso a la carpeta de Drive con los videos.
