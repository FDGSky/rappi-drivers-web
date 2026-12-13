(function () {
  const BARINAS = [8.6226, -70.2075];
  const ZONES = [
    { name: 'Alto Barinas', lat: 8.6348, lng: -70.2335 },
    { name: 'Centro de Barinas', lat: 8.6226, lng: -70.2075 },
    { name: 'C.C. Cima', lat: 8.6392, lng: -70.2371 },
    { name: 'C.C. El Dorado', lat: 8.6135, lng: -70.2238 },
    { name: 'La Cinqueña', lat: 8.6061, lng: -70.2329 },
    { name: 'Av. 23 de Enero', lat: 8.6272, lng: -70.2179 }
  ];

  let leafletPromise = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (leafletPromise) return leafletPromise;
    leafletPromise = new Promise((resolve, reject) => {
      if (!document.querySelector('link[data-leaflet-css]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        link.integrity = 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H';
        link.crossOrigin = 'anonymous';
        link.dataset.leafletCss = '1';
        document.head.appendChild(link);
      }
      const sc = document.createElement('script');
      sc.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      sc.integrity = 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH';
      sc.crossOrigin = 'anonymous';
      sc.onload = () => resolve(window.L);
      sc.onerror = reject;
      document.head.appendChild(sc);
    });
    return leafletPromise;
  }

  function ensureDialog() {
    let dlg = document.getElementById('rappiMapDialog');
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'rappiMapDialog';
    dlg.className = 'legal-modal map-modal';
    dlg.setAttribute('closedby', 'any');
    dlg.setAttribute('aria-labelledby', 'mapDialogTitle');
    dlg.innerHTML = `
      <div class="modal-head">
        <h3 id="mapDialogTitle">Marca tu ubicación en el mapa</h3>
        <form method="dialog"><button type="submit" class="modal-close" aria-label="Cerrar mapa">✕</button></form>
      </div>
      <div class="map-toolbar">
        <button type="button" class="map-gps-btn" id="rappiMapGps"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:6px"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>Usar mi GPS</button>
        <div class="map-zones" aria-label="Zonas frecuentes de Barinas">
          ${ZONES.map((z, i) => `<button type="button" class="map-zone-chip" data-z="${i}" aria-pressed="false">${z.name}</button>`).join('')}
        </div>
      </div>
      <div id="rappiMapCanvas" class="map-canvas" role="application" aria-label="Mapa interactivo de Barinas para elegir ubicación"></div>
      <div class="map-footer">
        <div class="map-readout">
          <strong id="rappiMapLabel">Barinas, Venezuela</strong>
          <a id="rappiMapGmapsPreview" href="https://maps.google.com/?q=8.6226,-70.2075" target="_blank" rel="noopener noreferrer">Abrir pin en Google Maps ↗</a>
        </div>
        <button type="button" class="btn btn-wa" id="rappiMapConfirm">Confirmar ubicación</button>
      </div>
    `;
    document.body.appendChild(dlg);
    return dlg;
  }

  let mapInst = null;
  let marker = null;
  let activeInput = null;
  let currentLat = BARINAS[0];
  let currentLng = BARINAS[1];
  let currentLabel = 'Barinas, Venezuela';

  function updatePin(lat, lng, label) {
    currentLat = Number(lat.toFixed(6));
    currentLng = Number(lng.toFixed(6));
    if (label) currentLabel = label;
    if (marker) marker.setLatLng([currentLat, currentLng]);
    const lblEl = document.getElementById('rappiMapLabel');
    const prevEl = document.getElementById('rappiMapGmapsPreview');
    if (lblEl) lblEl.textContent = `${currentLabel} (${currentLat.toFixed(4)}, ${currentLng.toFixed(4)})`;
    if (prevEl) prevEl.href = `https://maps.google.com/?q=${currentLat},${currentLng}`;
  }

  async function reverseLabel(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16`, {
        signal: AbortSignal.timeout(6000)
      });
      if (!res.ok) return;
      const d = await res.json();
      const addr = d.address || {};
      const parts = [addr.road || addr.neighbourhood || addr.suburb, addr.city || addr.town || 'Barinas'].filter(Boolean);
      if (parts.length) updatePin(lat, lng, parts.join(', '));
    } catch (_) {}
  }

  async function openPicker(inputEl) {
    activeInput = inputEl;
    const dlg = ensureDialog();
    if (!dlg.open) dlg.showModal();
    try {
      const L = await loadLeaflet();
      if (!mapInst) {
        mapInst = L.map('rappiMapCanvas', { zoomControl: true }).setView(BARINAS, 14);
        const gTiles = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
          maxZoom: 19,
          attribution: 'Map data © Google'
        });
        gTiles.on('tileerror', () => {
          if (!mapInst._osmFallback) {
            mapInst._osmFallback = true;
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              attribution: '© OpenStreetMap'
            }).addTo(mapInst);
          }
        });
        gTiles.addTo(mapInst);
        marker = L.marker(BARINAS, { draggable: true }).addTo(mapInst);
        const clearZoneSelection = () => {
          dlg.querySelectorAll('.map-zone-chip').forEach(b => {
            b.classList.remove('active');
            b.setAttribute('aria-pressed', 'false');
          });
        };
        mapInst.on('click', (ev) => {
          clearZoneSelection();
          updatePin(ev.latlng.lat, ev.latlng.lng, 'Punto en mapa');
          reverseLabel(ev.latlng.lat, ev.latlng.lng);
        });
        marker.on('dragend', () => {
          clearZoneSelection();
          const pos = marker.getLatLng();
          updatePin(pos.lat, pos.lng, 'Punto en mapa');
          reverseLabel(pos.lat, pos.lng);
        });

        dlg.querySelectorAll('.map-zone-chip').forEach(btn => {
          btn.addEventListener('click', () => {
            const z = ZONES[Number(btn.dataset.z)];
            if (!z) return;
            clearZoneSelection();
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
            mapInst.setView([z.lat, z.lng], 15);
            updatePin(z.lat, z.lng, `${z.name}, Barinas`);
          });
        });

        const gpsBtn = document.getElementById('rappiMapGps');
        const gpsDefaultHtml = gpsBtn ? gpsBtn.innerHTML : 'Usar mi GPS';
        if (gpsBtn) {
          gpsBtn.addEventListener('click', () => {
            if (!navigator.geolocation) {
              document.getElementById('rappiMapLabel').textContent = 'Tu navegador no soporta GPS. Toca el mapa para elegir tu punto.';
              return;
            }
            gpsBtn.textContent = 'Buscando GPS…';
            navigator.geolocation.getCurrentPosition(
              pos => {
                gpsBtn.innerHTML = gpsDefaultHtml;
                clearZoneSelection();
                const { latitude, longitude } = pos.coords;
                mapInst.setView([latitude, longitude], 16);
                updatePin(latitude, longitude, 'Mi ubicación GPS');
                reverseLabel(latitude, longitude);
              },
              () => {
                gpsBtn.innerHTML = gpsDefaultHtml;
                document.getElementById('rappiMapLabel').textContent = 'No se pudo activar el GPS. Toca el mapa para marcar tu punto.';
              },
              { enableHighAccuracy: true, timeout: 8000 }
            );
          });
        }

        const confirmBtn = document.getElementById('rappiMapConfirm');
        if (confirmBtn) {
          confirmBtn.addEventListener('click', () => {
            if (activeInput) {
              const gmaps = `https://maps.google.com/?q=${currentLat},${currentLng}`;
              activeInput.value = currentLabel;
              activeInput.dataset.gmapsUrl = gmaps;
              activeInput.classList.remove('is-invalid');
              activeInput.dispatchEvent(new Event('input', { bubbles: true }));
              const box = activeInput.closest('.input-box');
              if (box) box.classList.add('has-map-pin');
              document.cookie = `rappi_last_loc=${encodeURIComponent(currentLabel)}; Max-Age=15552000; Path=/; SameSite=Lax`;
            }
            dlg.close();
          });
        }
      }
      setTimeout(() => mapInst && mapInst.invalidateSize(), 180);
    } catch (_) {
      document.getElementById('rappiMapLabel').textContent = 'No se pudo cargar el mapa interactivo. Puedes escribir tu dirección manualmente.';
    }
  }

  window.rappiBuildMapsLink = function (inputEl) {
    if (!inputEl) return '';
    if (inputEl.dataset.gmapsUrl) return inputEl.dataset.gmapsUrl;
    const val = (inputEl.value || '').trim();
    if (!val) return '';
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(val + ', Barinas, Venezuela')}`;
  };

  function bindTriggers() {
    document.querySelectorAll('[data-open-map]').forEach(btn => {
      const target = document.getElementById(btn.dataset.openMap);
      if (!target) return;
      target.addEventListener('input', () => {
        if (target.dataset.gmapsUrl && target.value.trim() !== currentLabel) {
          delete target.dataset.gmapsUrl;
          const box = target.closest('.input-box');
          if (box) box.classList.remove('has-map-pin');
        }
      });
      btn.addEventListener('click', () => openPicker(target));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindTriggers);
  else bindTriggers();
})();
