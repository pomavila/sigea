/* =========================================================
   SIGEA · Evidencia de video de un incidente
   Sprint 3 · HU-07 Evidencia de video · Tarea T29

   Se muestra dentro del detalle del incidente (pantalla Incidentes)
   y solo para GERENCIA (RN-11). La evidencia es un ENLACE al clip:
   el video se exporta del DVR, se sube a Google Drive (o YouTube
   no listado) y aquí se pega el enlace. Ver docs/GUIA_EVIDENCIA_VIDEO.md
   ========================================================= */

'use strict';

(() => {
  if (!SIGEA.sesion.tieneRol('GERENCIA')) return;
  const { el, icono, api, fechaHora } = SIGEA;
  const seccion = document.getElementById('seccionEvidencia');
  let idIncidente = null;

  function itemEvidencia(ev) {
    return el('li', { className: 'list-group-item d-flex align-items-start gap-2' },
      icono('camera-video-fill', 'text-danger mt-1'),
      el('div', { className: 'flex-grow-1' },
        el('a', { href: ev.url, target: '_blank', rel: 'noopener noreferrer', className: 'fw-semibold text-break', text: ev.descripcion || ev.url }),
        el('div', { className: 'small text-muted', text: `${ev.registrado_por} · ${fechaHora(ev.fecha_registro)}` })));
  }

  function pintar(evidencias) {
    const formulario = el('form', { className: 'row g-2 mt-1', novalidate: 'novalidate' },
      el('div', { className: 'col-12 col-md-7' },
        el('input', { type: 'url', className: 'form-control form-control-sm', id: 'urlEvidencia', placeholder: 'https://drive.google.com/…', 'aria-label': 'Enlace del video' }),
        el('div', { className: 'invalid-feedback', id: 'error-url' })),
      el('div', { className: 'col-8 col-md-3' },
        el('input', { type: 'text', className: 'form-control form-control-sm', id: 'descEvidencia', maxlength: '150', placeholder: 'Cámara y hora', 'aria-label': 'Descripción del clip' })),
      el('div', { className: 'col-4 col-md-2 d-grid' },
        el('button', { type: 'submit', className: 'btn btn-sm btn-sigea' }, icono('link-45deg', 'me-1'), 'Agregar')));

    formulario.addEventListener('submit', async e => {
      e.preventDefault();
      const url = document.getElementById('urlEvidencia');
      url.classList.remove('is-invalid');
      try {
        const lista = await api(`/incidentes/${idIncidente}/evidencias`, {
          metodo: 'POST',
          cuerpo: { url: url.value.trim(), descripcion: document.getElementById('descEvidencia').value.trim() }
        });
        pintar(lista);
      } catch (error) {
        url.classList.add('is-invalid');
        document.getElementById('error-url').textContent = error.errores?.url || error.message;
      }
    });

    seccion.replaceChildren(
      el('hr'),
      el('div', { className: 'fw-semibold mb-1' }, icono('camera-video', 'me-1'), 'Evidencia de video ',
        el('span', { className: 'badge text-bg-secondary fw-normal', text: 'solo gerencia' })),
      evidencias.length
        ? el('ul', { className: 'list-group list-group-flush mb-2' }, ...evidencias.map(itemEvidencia))
        : el('p', { className: 'small text-muted mb-2', text: 'Aún no hay video asociado a este incidente.' }),
      formulario,
      el('div', { className: 'form-text', text: 'Exporte el clip del DVR, súbalo a Google Drive con acceso «Cualquiera con el enlace» y pegue aquí el enlace.' }));
  }

  document.addEventListener('sigea:incidente', async e => {
    idIncidente = e.detail.id_incidente;
    seccion.replaceChildren(el('p', { className: 'small text-muted mt-3', text: 'Cargando evidencia…' }));
    try {
      pintar(await api(`/incidentes/${idIncidente}/evidencias`));
    } catch (error) {
      seccion.replaceChildren(el('p', { className: 'small text-danger mt-3', text: error.message }));
    }
  });
})();
