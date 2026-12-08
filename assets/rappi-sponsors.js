(function () {
  const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.virtech.rappidrivers.client';
  const IOS_URL = 'https://apps.apple.com/app/rappi-drivers/id6823273016';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function initials(name) {
    const words = String(name || '').split(/[\s·.]+/).filter(Boolean);
    const core = words.filter(w => !['de', 'del', 'la', 'el', 'en', 'los', 'pizzería', 'carnicería', 'bodegón'].includes(w.toLowerCase()));
    const src = core.length ? core : words;
    return src.length === 1 ? src[0].slice(0, 2).toUpperCase() : (src[0][0] + src[1][0]).toUpperCase();
  }

  function ensureSponsorModal() {
    let dlg = document.getElementById('modalSponsor');
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'modalSponsor';
    dlg.className = 'legal-modal sponsor-modal';
    dlg.setAttribute('closedby', 'any');
    dlg.setAttribute('aria-labelledby', 'sponsorModalTitle');
    dlg.innerHTML = `
      <div class="modal-head">
        <h3 id="sponsorModalTitle">Aliado</h3>
        <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar información del aliado">✕</button></form>
      </div>
      <div id="sponsorModalBody"></div>
    `;
    document.body.appendChild(dlg);
    return dlg;
  }

  function openSponsorModal(ally) {
    const dlg = ensureSponsorModal();
    const title = document.getElementById('sponsorModalTitle');
    const body = document.getElementById('sponsorModalBody');
    title.textContent = ally.nombre;

    const media = ally.logo
      ? `<div class="sp-modal-logo"><img src="${esc(ally.logo)}" alt="Logo oficial de ${esc(ally.nombre)}" width="140" height="48"></div>`
      : `<div class="sp-modal-badge" aria-hidden="true">${esc(initials(ally.nombre))}</div>`;

    const extLink = ally.enlace
      ? `<a href="${esc(ally.enlace)}" target="_blank" rel="noopener noreferrer" class="sp-ext-link">${esc(ally.instagram || 'Visitar sitio oficial')} ↗</a>`
      : `<span class="sp-ext-muted">Comercio activo en la red de Barinas</span>`;

    const orderBox = ally.enDelivery === false
      ? `<div class="sp-app-cta">
           <strong>Alianza oficial de Rappi Drivers</strong>
           <p>Descarga la App de Rappi Drivers para aprovechar todos nuestros servicios y alianzas en Barinas.</p>
           <div class="sp-app-btns">
             <a href="${PLAY_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-ink">Google Play ↗</a>
             <a href="${IOS_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-ink">App Store ↗</a>
             ${ally.enlace ? `<a href="${esc(ally.enlace)}" target="_blank" rel="noopener noreferrer" class="btn btn-wa">Ir al aliado ↗</a>` : ''}
           </div>
         </div>`
      : `<div class="sp-app-cta">
           <strong>¿Quieres pedir en ${esc(ally.nombre)}?</strong>
           <p>Para pedir más rápido, ver promociones y seguir tu motorizado en tiempo real, te recomendamos pedir desde la <strong>App oficial de Rappi Drivers</strong>.</p>
           <div class="sp-app-btns">
             <a href="${PLAY_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-ink">Pedir en Google Play ↗</a>
             <a href="${IOS_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-ink">Pedir en App Store ↗</a>
             <button type="button" class="btn btn-wa" id="spQuoteWaBtn">Cotizar por WhatsApp</button>
           </div>
         </div>`;

    body.innerHTML = `
      <div class="sp-modal-top">
        ${media}
        <div>
          <div class="sp-meta-tags">
            <span class="sp-tag">${esc(ally.categoria || ally.rubro)}</span>
            <span class="sp-tag sp-tag-city">${esc(ally.ciudad || 'Barinas')}</span>
          </div>
          <p class="sp-desc">${esc(ally.descripcion || ally.rubro)}</p>
          ${extLink}
        </div>
      </div>
      ${orderBox}
    `;

    const waBtn = document.getElementById('spQuoteWaBtn');
    if (waBtn) {
      waBtn.addEventListener('click', () => {
        dlg.close();
        if (typeof window.rappiSelectDeliveryAlly === 'function') {
          window.rappiSelectDeliveryAlly(ally.nombre);
        }
      });
    }
    if (!dlg.open) dlg.showModal();
  }

  async function initSponsors() {
    let allies = [];
    try {
      const res = await fetch('./assets/data/aliados.json', { signal: AbortSignal.timeout(9000) });
      if (!res.ok) return;
      const data = await res.json();
      allies = data.aliados || [];
    } catch (_) {
      return;
    }

    // 1. Populate Hero Delivery Ally Selector (index.html & mandadito.html)
    const deliveryAllies = allies.filter(a => a.enDelivery !== false);
    document.querySelectorAll('[data-delivery-ally-select]').forEach(sel => {
      sel.replaceChildren();
      const def = document.createElement('option');
      def.value = '';
      def.textContent = 'Elige un comercio aliado de Barinas…';
      sel.appendChild(def);
      deliveryAllies.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.nombre;
        opt.textContent = `${a.nombre} · ${a.rubro}`;
        sel.appendChild(opt);
      });
      const other = document.createElement('option');
      other.value = 'Otro comercio en Barinas';
      other.textContent = 'Otro comercio en Barinas (escríbelo abajo)';
      sel.appendChild(other);
    });

    // 2. Render Classified Sponsors / Aliados Directory (#comercios-aliados)
    const pillsWrap = document.getElementById('sponsorFilterPills');
    const gridWrap = document.getElementById('sponsorsDirectoryGrid');
    if (!pillsWrap || !gridWrap) return;

    const cats = ['Todos', ...Array.from(new Set(allies.map(a => a.categoria).filter(Boolean)))];
    let activeCat = 'Todos';

    function renderGrid() {
      const list = activeCat === 'Todos' ? allies : allies.filter(a => a.categoria === activeCat);
      gridWrap.replaceChildren();
      list.forEach((a, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ally-tile sponsor-card';
        const num = String(idx + 1).padStart(2, '0');
        const iconHtml = a.logo
          ? `<span class="ally-icon ally-icon-logo"><img src="${esc(a.logo)}" alt="" width="44" height="28" loading="lazy" decoding="async"></span>`
          : `<span class="ally-icon ally-icon-init" aria-hidden="true">${esc(initials(a.nombre))}</span>`;
        btn.innerHTML = `
          <div class="ally-top">
            ${iconHtml}
            <span class="ally-num">${num}</span>
          </div>
          <strong>${esc(a.nombre)}</strong>
          <span class="ally-desc">${esc(a.rubro)} · ${esc(a.ciudad || 'Barinas')}</span>
          <span class="sp-card-cta">Ver info y pedir →</span>
        `;
        btn.addEventListener('click', () => openSponsorModal(a));
        gridWrap.appendChild(btn);
      });

      // Keep "Suma tu negocio" CTA card at the end
      const join = document.createElement('a');
      join.href = '#aliados';
      join.className = 'ally-tile ally-tile-cta';
      join.innerHTML = `
        <div class="ally-top">
          <span class="ally-icon" aria-hidden="true">+</span>
          <span class="ally-num">${String(list.length + 1).padStart(2, '0')}</span>
        </div>
        <strong>Suma tu negocio</strong>
        <span class="ally-desc">Registra tu marca como aliado o sponsor en Barinas</span>
      `;
      gridWrap.appendChild(join);
    }

    pillsWrap.replaceChildren();
    cats.forEach(cat => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sp-filter-pill';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(cat === activeCat));
      b.textContent = cat;
      b.addEventListener('click', () => {
        activeCat = cat;
        pillsWrap.querySelectorAll('.sp-filter-pill').forEach(x => x.setAttribute('aria-selected', String(x === b)));
        renderGrid();
      });
      pillsWrap.appendChild(b);
    });
    renderGrid();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSponsors);
  else initSponsors();
})();
