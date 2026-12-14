(function () {
  const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.virtech.rappidrivers.client';
  const IOS_URL = 'https://apps.apple.com/app/rappi-drivers/id6823273016';
  const PAGE_SIZE = 12;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function initials(name) {
    const words = String(name || '').split(/[\s·.()]+/).filter(Boolean);
    const core = words.filter(w => !['de', 'del', 'la', 'el', 'en', 'los', 'pizzería', 'carnicería', 'bodegón', 'restaurante', 'restobar', 'panadería', 'heladería', 'distribuidora', 'zapatería'].includes(w.toLowerCase()));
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
      ? (ally.logoTipo === 'avatar'
        ? `<div class="sp-modal-logo sp-modal-logo-avatar"><img src="${esc(ally.logo)}" alt="Logo oficial de ${esc(ally.nombre)}" width="56" height="56"></div>`
        : `<div class="sp-modal-logo"><img src="${esc(ally.logo)}" alt="Logo oficial de ${esc(ally.nombre)}" width="140" height="48"></div>`)
      : `<div class="sp-modal-badge" aria-hidden="true">${esc(initials(ally.nombre))}</div>`;

    const extLink = ally.enlace
      ? `<a href="${esc(ally.enlace)}" target="_blank" rel="noopener noreferrer" class="sp-ext-link">${esc(ally.instagram || 'Visitar sitio oficial')} ↗</a>`
      : `<span class="sp-ext-muted">Comercio activo en la red de Barinas</span>`;

    const DINO_URL = 'https://fdgsky.github.io/dino-drivers-web/';
    const orderBox = ally.soloDino
      ? `<div class="sp-app-cta">
           <strong>Traslados y servicios vía DinoDrivers</strong>
           <p>Todo lo relacionado con transporte urbano, traslados o servicios de movilidad se coordina directamente a través de nuestro aliado <strong>DinoDrivers</strong>.</p>
           <div class="sp-app-btns">
             <a href="${DINO_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-ink">Ir a DinoDrivers ↗</a>
             ${ally.enlace && ally.enlace !== DINO_URL ? `<a href="${esc(ally.enlace)}" target="_blank" rel="noopener noreferrer" class="btn btn-sage">Ver sitio del aliado ↗</a>` : ''}
           </div>
         </div>`
      : ally.enDelivery === false
      ? `<div class="sp-app-cta">
           <strong>Aliado oficial en Barinas</strong>
           <p>Este aliado pertenece a nuestra red de medios, plataformas o espacios locales. ¿Necesitas trasladarte hasta allá? Pide tu viaje con <strong>DinoDrivers</strong>.</p>
           <div class="sp-app-btns">
             ${ally.enlace ? `<a href="${esc(ally.enlace)}" target="_blank" rel="noopener noreferrer" class="btn btn-ink">Visitar aliado ↗</a>` : ''}
             <a href="${DINO_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-sage">Ir en DinoDrivers ↗</a>
           </div>
         </div>`
      : `<div class="sp-app-cta">
           <strong>¿Quieres pedir en ${esc(ally.nombre)}?</strong>
           <p>Para pedir delivery de tiendas, comida y marcas locales más rápido y seguir tu motorizado, usa la <strong>App oficial de Rappi Drivers</strong> o cotiza por WhatsApp.</p>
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
      const res = await fetch('./assets/data/aliados.json?v=20261214b', { signal: AbortSignal.timeout(9000) });
      if (!res.ok) return;
      const data = await res.json();
      allies = data.aliados || [];
    } catch (_) {
      return;
    }

    // 1. Populate Hero Mandadito & Delivery Ally Selectors (sorted neatly + Otro)
    const deliveryAllies = allies.filter(a => a.enDelivery !== false);
    document.querySelectorAll('[data-delivery-ally-select]').forEach(sel => {
      const firstTxt = (sel.options[0] && sel.options[0].textContent) || 'Selecciona el negocio o comercio…';
      sel.replaceChildren();
      const def = document.createElement('option');
      def.value = '';
      def.textContent = firstTxt;
      sel.appendChild(def);
      const other = document.createElement('option');
      other.value = '__otro__';
      other.textContent = 'Otro negocio o lugar (escribir nombre)…';
      sel.appendChild(other);
      deliveryAllies.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.nombre;
        opt.textContent = `${a.nombre} · ${a.rubro}`;
        sel.appendChild(opt);
      });
    });

    // 2. Render Classified Sponsors / Aliados Directory with Search + Show More
    const pillsWrap = document.getElementById('sponsorFilterPills');
    const gridWrap = document.getElementById('sponsorsDirectoryGrid');
    if (!pillsWrap || !gridWrap) return;

    // Insert instant search input right before category pills
    let searchEl = document.getElementById('sponsorSearchInput');
    if (!searchEl) {
      const bar = document.createElement('div');
      bar.className = 'sponsor-search-bar';
      bar.innerHTML = `
        <input id="sponsorSearchInput" type="search" placeholder="Buscar entre los ${allies.length} aliados y sponsors de Barinas…" aria-label="Buscar aliado o sponsor en Barinas">
        <span id="sponsorCountBadge" class="sp-count-badge">${allies.length} aliados</span>
      `;
      pillsWrap.parentNode.insertBefore(bar, pillsWrap);
      searchEl = document.getElementById('sponsorSearchInput');
    }
    const countBadge = document.getElementById('sponsorCountBadge');

    let moreWrap = document.getElementById('sponsorMoreWrap');
    if (!moreWrap) {
      moreWrap = document.createElement('div');
      moreWrap.id = 'sponsorMoreWrap';
      moreWrap.className = 'sp-more-wrap';
      gridWrap.parentNode.insertBefore(moreWrap, gridWrap.nextSibling);
    }

    const cats = ['Todos', ...Array.from(new Set(allies.map(a => a.categoria).filter(Boolean)))];
    let activeCat = 'Todos';
    let query = '';
    let expanded = false;

    function norm(t) {
      return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function renderGrid() {
      const q = norm(query.trim());
      const filtered = allies.filter(a => {
        if (activeCat !== 'Todos' && a.categoria !== activeCat) return false;
        if (!q) return true;
        return norm(a.nombre).includes(q) || norm(a.rubro).includes(q) || norm(a.categoria).includes(q) || norm(a.instagram).includes(q);
      });
      if (countBadge) countBadge.textContent = `${filtered.length} ${filtered.length === 1 ? 'aliado' : 'aliados'}`;

      const showAll = expanded || Boolean(q) || activeCat !== 'Todos';
      const visible = showAll ? filtered : filtered.slice(0, PAGE_SIZE);

      gridWrap.replaceChildren();
      visible.forEach((a, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ally-tile sponsor-card';
        const num = String(idx + 1).padStart(2, '0');
        const iconHtml = a.logo
          ? (a.logoTipo === 'avatar'
            ? `<span class="ally-icon ally-icon-avatar"><img src="${esc(a.logo)}" alt="" width="42" height="42" loading="lazy" decoding="async"></span>`
            : `<span class="ally-icon ally-icon-logo"><img src="${esc(a.logo)}" alt="" width="44" height="28" loading="lazy" decoding="async"></span>`)
          : `<span class="ally-icon ally-icon-init" aria-hidden="true">${esc(initials(a.nombre))}</span>`;
        const cardCta = a.soloDino
          ? 'Ir con DinoDrivers ↗'
          : (a.enDelivery === false ? 'Ver info del aliado →' : 'Pedir con Rappi →');
        btn.innerHTML = `
          <div class="ally-top">
            ${iconHtml}
            <span class="ally-num">${num}</span>
          </div>
          <strong>${esc(a.nombre)}</strong>
          <span class="ally-desc">${esc(a.rubro)} · ${esc(a.ciudad || 'Barinas')}</span>
          <span class="sp-card-cta${a.soloDino ? ' sp-card-cta-dino' : ''}">${cardCta}</span>
        `;
        btn.addEventListener('click', () => openSponsorModal(a));
        gridWrap.appendChild(btn);
      });

      const join = document.createElement('a');
      join.href = '#aliados';
      join.className = 'ally-tile ally-tile-cta';
      join.innerHTML = `
        <div class="ally-top">
          <span class="ally-icon" aria-hidden="true">+</span>
          <span class="ally-num">${String(visible.length + 1).padStart(2, '0')}</span>
        </div>
        <strong>Suma tu negocio</strong>
        <span class="ally-desc">Registra tu marca como aliado o sponsor en Barinas</span>
      `;
      gridWrap.appendChild(join);

      moreWrap.replaceChildren();
      if (!showAll && filtered.length > PAGE_SIZE) {
        const rem = filtered.length - PAGE_SIZE;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-ink';
        btn.textContent = `Ver los ${filtered.length} aliados (+${rem} comercios más)`;
        btn.addEventListener('click', () => { expanded = true; renderGrid(); });
        moreWrap.appendChild(btn);
      } else if (expanded && !q && activeCat === 'Todos' && filtered.length > PAGE_SIZE) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-ink';
        btn.textContent = 'Mostrar menos aliados ▴';
        btn.addEventListener('click', () => {
          expanded = false;
          renderGrid();
          document.getElementById('comercios-aliados').scrollIntoView({ behavior: 'smooth' });
        });
        moreWrap.appendChild(btn);
      }
    }

    searchEl.addEventListener('input', () => {
      query = searchEl.value;
      renderGrid();
    });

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
