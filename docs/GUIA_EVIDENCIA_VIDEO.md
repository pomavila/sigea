# Guía: asociar el video de la cámara a un incidente (Sprint 3 · HU-07)

SIGEA no guarda el video: guarda el **enlace** al clip (regla RN-11).
Así el sistema no se llena de archivos pesados y el video no se pierde si se reinicia el servidor.

Solo el rol **GERENCIA** puede agregar y ver la evidencia.

## 1. Exportar el clip del DVR

1. En el DVR de la caja, entrar a **Reproducción** (*Playback*).
2. Elegir la **cámara** y la **fecha y hora** del incidente (las que se registraron en SIGEA).
3. Recortar solo el tramo necesario: **2 a 5 minutos** antes y después del hecho.
4. Conectar una memoria USB al DVR y usar **Exportar / Backup** del tramo recortado.

> Cada marca de DVR tiene menús un poco distintos; los nombres de arriba son los más comunes.
> Si el DVR no permite exportar, se puede **grabar la pantalla del monitor con el celular** como respaldo.

## 2. Subir el clip a Google Drive

1. Abrir la carpeta de Drive de la empresa **«SIGEA – Evidencias»** (crearla una sola vez).
2. Nombrar el archivo con el número del incidente, por ejemplo `INC-0007_camara2_2026-11-24_1405.mp4`.
3. Subir el archivo.
4. Clic derecho → **Compartir** → **Cualquier persona con el enlace** → **Lector**.
5. **Copiar enlace**.

## 3. Pegar el enlace en SIGEA

1. Menú **Operación → Incidentes** → botón **Ver** del incidente.
2. En **Evidencia de video**, pegar el enlace y escribir la cámara y la hora (por ejemplo `Cámara 2, 14:05 a 14:07`).
3. Pulsar **Agregar**.

El enlace debe empezar con `https://`. Un incidente puede tener varios clips (por ejemplo, de dos cámaras).

## Buenas prácticas

- Hacer el respaldo **el mismo día**: muchos DVR sobrescriben las grabaciones en pocos días.
- No borrar los clips de Drive mientras el incidente pueda generar un reclamo.
- No compartir los enlaces fuera de la gerencia.
