/* Rappi Drivers — Shared Interactive Behavior (Header, Accessible Drawer, Legal Modals, FormSubmit Helper) */
(function () {
  window.RAPPI_WA_NUMBER = '584221808998';
  window.RAPPI_DINO_URL = 'https://fdgsky.github.io/dino-drivers-web/';
  // Correo oficial de Rappi Drivers para activar notificaciones por correo (FormSubmit.co).
  window.RAPPI_NOTIFY_EMAIL = window.RAPPI_NOTIFY_EMAIL || '';

  window.rappiSendEmailNotification = async function (subject, payload) {
    if (!window.RAPPI_NOTIFY_EMAIL) return { configured: false };
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(window.RAPPI_NOTIFY_EMAIL)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: subject,
        _template: 'table',
        _captcha: 'false',
        ...payload
      })
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return { configured: true, ok: true };
  };

  // Scroll header state
  const header = document.getElementById('topHeader');
  if (header && !header.classList.contains('header-solid')) {
    const syncHeader = () => header.classList.toggle('scrolled', window.scrollY > 4);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  // Accessible mobile drawer (aria-expanded + Escape)
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  function closeDrawer() {
    if (!mobileDrawer || !menuToggle) return;
    mobileDrawer.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    mobileDrawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
        closeDrawer();
        menuToggle.focus();
      }
    });
  }

  // Reserve bold width on tabs so switching causes 0px layout shift
  function initZeroShiftTabs(root) {
    (root || document).querySelectorAll('.ticket-tab, .svc-tab, .partner-tab').forEach(el => {
      if (!el.dataset.text) el.dataset.text = (el.textContent || '').trim();
    });
  }
  initZeroShiftTabs(document);
  window.rappiInitZeroShiftTabs = initZeroShiftTabs;

  // Shared 470ms animated SVG success check + inline per-field validation helpers
  const RAPPI_CHECK_SVG = '<svg class="rappi-check-svg" viewBox="0 0 24 24" aria-hidden="true"><circle class="rappi-check-circle" cx="12" cy="12" r="10"/><path class="rappi-check-tick" d="M7.5 12.5l3 3 6-6.5"/></svg>';
  window.rappiSuccessHtml = function (msg) {
    const safe = String(msg || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    return `<span class="rappi-ok-row">${RAPPI_CHECK_SVG}<span>${safe}</span></span>`;
  };
  window.rappiSetFieldError = function (el, msg) {
    if (!el) return;
    const box = el.closest('.field') || el.closest('.check-row') || el.parentElement;
    if (!box) return;
    let errEl = box.querySelector('.field-err');
    if (!errEl) {
      errEl = document.createElement('span');
      errEl.className = 'field-err';
      errEl.id = (el.id || 'rf') + '-err';
      errEl.setAttribute('role', 'alert');
      box.appendChild(errEl);
    }
    if (msg) {
      el.classList.add('is-invalid');
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', errEl.id);
      errEl.textContent = msg;
    } else {
      el.classList.remove('is-invalid');
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
      errEl.textContent = '';
    }
  };

  // Inject shared legal <dialog> modals identically across all subpages (Modern Web Guidance: closedby="any" + form method="dialog")
  const MODAL_HTML = `
  <dialog class="legal-modal" id="modalPrivacidad" closedby="any" aria-labelledby="tPriv">
    <div class="modal-head">
      <h3 id="tPriv">Política de Privacidad</h3>
      <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar">×</button></form>
    </div>
    <div class="modal-body">
      <p><strong>Rappi Drivers, C.A.</strong> trata los datos que compartes voluntariamente en este sitio web únicamente para coordinar tus solicitudes de delivery, mandaditos o evaluar postulaciones de conductores y comercios en Barinas.</p>
      <h4>¿Qué datos solicitamos?</h4>
      <ul>
        <li><strong>Cotizaciones por WhatsApp:</strong> servicio solicitado y sector aproximado. No se almacenan en ningún servidor de este sitio; se envían directamente a tu conversación de WhatsApp.</li>
        <li><strong>Pre-registro de conductores:</strong> nombre, teléfono, disponibilidad, datos de tu moto y sector. No solicitamos números de cédula ni documentos sensibles por formulario web; la verificación documental (cédula, licencia, carnet y RCV) se realiza de forma presencial.</li>
        <li><strong>Registro de comercios:</strong> nombre del negocio, contacto, WhatsApp, rubro y dirección.</li>
      </ul>
      <h4>Uso y protección</h4>
      <p>No vendemos ni cedemos tu información personal a terceros con fines publicitarios. Puedes solicitar actualización o eliminación de tus datos en cualquier momento escribiendo al WhatsApp oficial <strong>+58 422-1808998</strong>.</p>
    </div>
  </dialog>

  <dialog class="legal-modal" id="modalTerminos" closedby="any" aria-labelledby="tTerm">
    <div class="modal-head">
      <h3 id="tTerm">Términos y Condiciones de Uso</h3>
      <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar">×</button></form>
    </div>
    <div class="modal-body">
      <p>El uso de la plataforma informativa y los servicios de mensajería de <strong>Rappi Drivers, C.A.</strong> en Barinas se rige por las siguientes condiciones generales:</p>
      <ul>
        <li>Cada traslado o mandadito se cotiza y confirma previamente con el cliente antes del despacho del motorizado.</li>
        <li>Las compras solicitadas en farmacias, supermercados y comercios locales se realizan como mandato expreso del usuario; los precios de los productos corresponden al comercio elegido.</li>
        <li>Los envíos nacionales consisten en el retiro local y entrega en la agencia de encomiendas indicada por el cliente, bajo las condiciones de dicha agencia.</li>
        <li>El acceso a este sitio web informativo es público y libre.</li>
      </ul>
    </div>
  </dialog>

  <dialog class="legal-modal" id="modalCancelaciones" closedby="any" aria-labelledby="tCanc">
    <div class="modal-head">
      <h3 id="tCanc">Cancelaciones y Reembolsos</h3>
      <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar">×</button></form>
    </div>
    <div class="modal-body">
      <p>Si necesitas modificar o cancelar un servicio:</p>
      <ul>
        <li><strong>Antes del despacho:</strong> puedes cancelar sin recargo avisando de inmediato por WhatsApp (+58 422-1808998) o en la app.</li>
        <li><strong>Con motorizado en ruta o compra ya efectuada:</strong> se coordina directamente la cobertura del traslado realizado o la entrega del artículo adquirido.</li>
        <li><strong>Incidencias o reclamos:</strong> atiéndelos directamente por el canal oficial de WhatsApp adjuntando tu comprobante o referencia del pedido.</li>
      </ul>
    </div>
  </dialog>

  <dialog class="legal-modal" id="modalProhibidos" closedby="any" aria-labelledby="tProh">
    <div class="modal-head">
      <h3 id="tProh">Artículos Prohibidos</h3>
      <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar">×</button></form>
    </div>
    <div class="modal-body">
      <p>Por seguridad de nuestros conductores y cumplimiento legal, <strong>Rappi Drivers, C.A.</strong> no transporta bajo ninguna circunstancia:</p>
      <ul>
        <li>Sustancias estupefacientes, psicotrópicas o ilegales.</li>
        <li>Armas de fuego, municiones, explosivos, pirotecnia o sustancias inflamables/tóxicas.</li>
        <li>Animales vivos o material biológico peligroso.</li>
        <li>Dinero en efectivo en grandes cantidades, títulos valores o bienes de procedencia ilícita.</li>
        <li>Cualquier objeto que exceda la capacidad segura de carga en motocicleta.</li>
      </ul>
    </div>
  </dialog>

  <dialog class="legal-modal" id="modalCookies" closedby="any" aria-labelledby="tCook">
    <div class="modal-head">
      <h3 id="tCook">Política de Cookies</h3>
      <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar">×</button></form>
    </div>
    <div class="modal-body">
      <p><strong>¿Este sitio instala cookies de rastreo? No.</strong></p>
      <ul>
        <li><strong>Cookies propias funcionales:</strong> Rappi Drivers utiliza cookies propias de preferencias (<code>rappi_cookie_consent</code>, <code>rappi_pref_tab</code> y <code>rappi_last_loc</code>) para recordar tu servicio frecuente y ubicación en el mapa.</li>
        <li><strong>Sin rastreo local:</strong> no guardamos perfiles de navegación ni identificadores comerciales en tu dispositivo.</li>
        <li><strong>Enlaces externos:</strong> al hacer clic para abrir WhatsApp, Google Play, App Store o redes sociales, esas plataformas aplican sus propias políticas de cookies.</li>
      </ul>
    </div>
  </dialog>

  <dialog class="legal-modal" id="modalEliminacion" closedby="any" aria-labelledby="tElim">
    <div class="modal-head">
      <h3 id="tElim">Solicitud de Eliminación de Datos</h3>
      <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar">×</button></form>
    </div>
    <div class="modal-body">
      <p>Si deseas eliminar tus datos de cuenta en la aplicación móvil o de cualquier postulación enviada a <strong>Rappi Drivers, C.A.</strong>:</p>
      <ul>
        <li>Escríbenos al WhatsApp oficial <strong>+58 422-1808998</strong> indicando tu nombre completo, número registrado y el asunto <em>“Eliminación de datos”</em>.</li>
        <li>Confirmaremos la recepción y procesaremos la baja de tus datos personales de contacto y registro.</li>
      </ul>
    </div>
  </dialog>`;

  if (!document.getElementById('modalPrivacidad')) {
    document.body.insertAdjacentHTML('beforeend', MODAL_HTML);
  }

  document.querySelectorAll('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(btn.dataset.modal);
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
  });

  // Progressive light-dismiss fallback only where native <dialog closedby="any"> is absent
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    document.querySelectorAll('dialog.legal-modal[closedby="any"]').forEach(dlg => {
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    });
  }

  const yearEl = document.getElementById('yearNow');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
