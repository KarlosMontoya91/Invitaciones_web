/* ==========================================================================
   EVIA — Interactive Modules
   1. Real Free Ollama AI Designer Studio (+ Smart Local NLP Fallback + Photo Upload)
   2. 5-Category x 5-Template Dynamic HTML Gallery + Iframe Preview Modal
   3. Dynamic Real Scannable QR Code Generator + PNG Download (Chapter 03)
   4. Save the Date 4-Style Sticky Phone Controller
   5. Live Functional RSVP Dashboard synced with EviaRSVP (Chapter 04)
   6. Quote Modal ("Cotizar ahora"), FAQ Accordion & Floating Chat
   ========================================================================== */

(function () {
  'use strict';

  const CAT = window.EVIA_CATALOG;
  const RSVP = window.EviaRSVP;

  const OLIVE_BRANCH_SVG = `
    <svg class="ai-cover-olive" viewBox="0 0 220 250" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g stroke="#b8914a" stroke-width="1.35" stroke-linecap="round">
        <path d="M22 195 C14 145, 16 90, 42 42" />
        <ellipse cx="14" cy="166" rx="9" ry="3.8" transform="rotate(-38 14 166)" fill="#c8a862" fill-opacity="0.55" />
        <ellipse cx="29" cy="154" rx="8.5" ry="3.5" transform="rotate(28 29 154)" fill="#8d9d74" fill-opacity="0.52" />
        <ellipse cx="12" cy="130" rx="9.5" ry="3.8" transform="rotate(-32 12 130)" fill="#8d9d74" fill-opacity="0.58" />
        <ellipse cx="28" cy="116" rx="8.5" ry="3.5" transform="rotate(24 28 116)" fill="#c8a862" fill-opacity="0.55" />
        <ellipse cx="16" cy="92" rx="9" ry="3.6" transform="rotate(-24 16 92)" fill="#c8a862" fill-opacity="0.6" />
        <ellipse cx="33" cy="76" rx="8.5" ry="3.4" transform="rotate(22 33 76)" fill="#8d9d74" fill-opacity="0.55" />
        <path d="M198 195 C206 145, 204 90, 178 42" />
        <ellipse cx="206" cy="166" rx="9" ry="3.8" transform="rotate(38 206 166)" fill="#c8a862" fill-opacity="0.55" />
        <ellipse cx="191" cy="154" rx="8.5" ry="3.5" transform="rotate(-28 191 154)" fill="#8d9d74" fill-opacity="0.52" />
        <ellipse cx="208" cy="130" rx="9.5" ry="3.8" transform="rotate(32 208 130)" fill="#8d9d74" fill-opacity="0.58" />
        <ellipse cx="192" cy="116" rx="8.5" ry="3.5" transform="rotate(-24 192 116)" fill="#c8a862" fill-opacity="0.55" />
        <ellipse cx="204" cy="92" rx="9" ry="3.6" transform="rotate(24 204 92)" fill="#c8a862" fill-opacity="0.6" />
        <ellipse cx="187" cy="76" rx="8.5" ry="3.4" transform="rotate(-22 187 76)" fill="#8d9d74" fill-opacity="0.55" />
      </g>
    </svg>
  `;

  // ========================================================================
  // 1. REAL OLLAMA + SMART LOCAL AI DESIGNER STUDIO (Chapter 01)
  // ========================================================================
  const AIStudio = (function () {
    const feed = document.getElementById('aiChatFeed');
    const previewStage = document.getElementById('aiPreviewStage');
    const form = document.getElementById('aiChatForm');
    const input = document.getElementById('aiChatInput');
    const uploadInput = document.getElementById('aiPhotoUpload');
    const replayBtn = document.getElementById('aiReplayBtn');
    const sendToQuoteBtn = document.getElementById('aiSendToQuoteBtn');
    const tabs = document.querySelectorAll('.ai-preview-tab');

    // Ollama UI elements
    const ollamaDot = document.getElementById('ollamaDot');
    const ollamaStatusText = document.getElementById('ollamaStatusText');
    const ollamaConfigToggle = document.getElementById('ollamaConfigToggle');
    const ollamaConfigPanel = document.getElementById('ollamaConfigPanel');
    const ollamaEndpointInput = document.getElementById('ollamaEndpointInput');
    const ollamaModelSelect = document.getElementById('ollamaModelSelect');
    const ollamaTestBtn = document.getElementById('ollamaTestBtn');

    let ollamaConnected = false;
    let timers = [];
    let hasPlayed = false;
    let previewMode = 'cover';
    let versions = [];
    let activeVerIdx = -1;

    // Current editable live cover state
    let coverState = {
      kicker: 'NOS CASAMOS',
      title: 'Camila & Mateo',
      date: '18 · 09 · 2027',
      image: 'assets/images/hero-evento-principal.jpg',
      hasOlive: false,
      swatch: CAT.aiSwatches[0]
    };

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function later(ms, fn) {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function scrollFeed() {
      if (feed) feed.scrollTop = feed.scrollHeight;
    }

    function removeTyping() {
      const el = feed && feed.querySelector('.typing-dots');
      if (el) el.remove();
    }

    function showTyping() {
      removeTyping();
      const div = document.createElement('div');
      div.className = 'typing-dots';
      div.innerHTML = '<span></span><span></span><span></span>';
      feed.appendChild(div);
      scrollFeed();
    }

    function appendMsg(role, html) {
      removeTyping();
      const div = document.createElement('div');
      div.className = `chat-msg chat-msg--${role}`;
      div.innerHTML = html;
      feed.appendChild(div);
      scrollFeed();
      return div;
    }

    function appendChips(labels) {
      const wrap = document.createElement('div');
      wrap.className = 'chat-chips';
      labels.forEach((lbl) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chat-chip';
        btn.textContent = lbl;
        btn.addEventListener('click', () => handleUserMessage(lbl));
        wrap.appendChild(btn);
      });
      feed.appendChild(wrap);
      scrollFeed();
    }

    // Check real local Ollama server (http://localhost:11434/api/tags)
    async function checkOllamaConnection() {
      const endpoint = (ollamaEndpointInput ? ollamaEndpointInput.value.trim() : 'http://localhost:11434').replace(/\/$/, '');
      try {
        const ctrl = new AbortController();
        const timeout = setTimeout(() => ctrl.abort(), 2200);
        const res = await fetch(`${endpoint}/api/tags`, { signal: ctrl.signal });
        clearTimeout(timeout);
        if (!res.ok) throw new Error('offline');
        const data = await res.json();
        const models = Array.isArray(data.models) ? data.models : [];
        if (models.length && ollamaModelSelect) {
          ollamaModelSelect.innerHTML = models
            .map((m) => `<option value="${m.name}">${m.name}</option>`)
            .join('');
        }
        ollamaConnected = true;
        if (ollamaDot) ollamaDot.classList.add('is-online');
        if (ollamaStatusText) {
          ollamaStatusText.textContent = `Ollama conectado (${ollamaModelSelect ? ollamaModelSelect.value : 'local'})`;
        }
      } catch (_) {
        ollamaConnected = false;
        if (ollamaDot) ollamaDot.classList.remove('is-online');
        if (ollamaStatusText) {
          ollamaStatusText.textContent = 'Modo Asistente Inteligente Local (conecta Ollama cuando quieras)';
        }
      }
    }

    // Call real Ollama /api/chat with strict JSON design instructions
    async function askOllamaForCover(userPrompt) {
      const endpoint = (ollamaEndpointInput ? ollamaEndpointInput.value.trim() : 'http://localhost:11434').replace(/\/$/, '');
      const model = ollamaModelSelect ? ollamaModelSelect.value : 'llama3.2';
      const systemPrompt = `Eres un diseñador creativo de invitaciones digitales en español para Evia.
Responde SIEMPRE SOLO con un JSON válido (sin markdown ni texto extra) con esta estructura:
{
  "reply": "respuesta amable y breve en español (máx 2 frases) explicando el diseño creado",
  "kicker": "encabezado corto en mayúsculas ej. NOS CASAMOS, MIS XV AÑOS, HAPPY BIRTHDAY, MI BAUTIZO, BABY SHOWER",
  "title": "nombre o pareja protagonista ej. Sofía & Diego o Valentina",
  "date": "fecha elegante ej. 20 · 05 · 2027",
  "category": "boda | xv | cumple | bautizo | baby",
  "themeColor": "gold | pink | olive | dark",
  "hasOlive": true o false
}`;

      const res = await fetch(`${endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          format: 'json',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Diseño actual: ${JSON.stringify(coverState)}. Petición del cliente: ${userPrompt}` }
          ]
        })
      });
      if (!res.ok) throw new Error('Ollama error');
      const json = await res.json();
      const rawContent = json.message && json.message.content ? json.message.content : '';
      return JSON.parse(rawContent);
    }

    // Built-in intelligent Spanish NLP parser when Ollama is offline
    function parsePromptLocally(prompt) {
      const lower = prompt.toLowerCase();
      const next = Object.assign({}, coverState);
      let reply = '¡Listo! Actualicé tu portada en vivo con el estilo que me pediste. ¿Te gustaría cambiar los colores o agregar un detalle?';

      if (lower.includes('xv') || lower.includes('quince') || lower.includes('15')) {
        next.kicker = 'MIS XV AÑOS';
        next.image = next.image.startsWith('data:') ? next.image : 'assets/images/xv-rosa-imperial.jpg';
        next.title = extractName(prompt) || 'Valentina';
        reply = `¡Qué emoción! Diseñé una portada elegante de XV Años para ${next.title} con arco luminoso.`;
      } else if (lower.includes('cumple') || lower.includes('años') || lower.includes('fiesta') || lower.includes('30') || lower.includes('25')) {
        next.kicker = 'CELEBREMOS';
        next.image = next.image.startsWith('data:') ? next.image : 'assets/images/cumple-fiesta-vip.jpg';
        next.title = extractName(prompt) || 'Diego · 30';
        reply = `¡A celebrar en grande! Armé una portada VIP para el cumpleaños de ${next.title}.`;
      } else if (lower.includes('bautizo')) {
        next.kicker = 'MI BAUTIZO';
        next.image = next.image.startsWith('data:') ? next.image : 'assets/images/bautizo-luz-angelical.jpg';
        next.title = extractName(prompt) || 'Lucas';
        reply = `¡Hermoso momento! Preparé una portada llena de luz y paz para el bautizo de ${next.title}.`;
      } else if (lower.includes('baby') || lower.includes('bebé') || lower.includes('bebe')) {
        next.kicker = 'BABY SHOWER';
        next.image = next.image.startsWith('data:') ? next.image : 'assets/images/baby-shower-osito-nubes.jpg';
        next.title = extractName(prompt) || 'Baby Leo';
        reply = `¡Qué ternura! Creé una portada cálida y dulce para el Baby Shower de ${next.title}.`;
      } else if (lower.includes('boda') || lower.includes('casamos')) {
        next.kicker = 'NOS CASAMOS';
        next.image = next.image.startsWith('data:') ? next.image : 'assets/images/hero-evento-principal.jpg';
        next.title = extractName(prompt) || 'Camila & Mateo';
        reply = `¡Muchas felicidades! Creé una portada editorial de boda para ${next.title}.`;
      } else {
        const maybeName = extractName(prompt);
        if (maybeName) next.title = maybeName;
      }

      if (lower.includes('rosa') || lower.includes('magenta') || lower.includes('fucsia')) {
        next.swatch = CAT.aiSwatches[1];
      } else if (lower.includes('olivo') || lower.includes('verde') || lower.includes('rama') || lower.includes('botánic')) {
        next.swatch = CAT.aiSwatches[2];
        next.hasOlive = true;
        reply = '¡Listo! Agregué ramas de olivo doradas alrededor del arco y ajusté la paleta natural.';
      } else if (lower.includes('noche') || lower.includes('negro') || lower.includes('oscuro') || lower.includes('vip')) {
        next.swatch = CAT.aiSwatches[3];
      } else if (lower.includes('dorado') || lower.includes('oro') || lower.includes('crema')) {
        next.swatch = CAT.aiSwatches[0];
      }

      const dateMatch = prompt.match(/(\d{1,2}\s+de\s+[a-záéíóú]+(?:\s+de\s+\d{4})?|\d{1,2}[\/\.\-]\d{1,2}[\/\.\-]\d{2,4})/i);
      if (dateMatch) {
        next.date = dateMatch[0].toUpperCase();
      }

      return { state: next, reply };
    }

    function extractName(text) {
      const m = text.match(/(?:de|para|:)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s*(?:y|&)\s*[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)/);
      return m ? m[1].replace(/\s+y\s+/i, ' & ') : null;
    }

    function pushVersionAndRender(state) {
      coverState = Object.assign({}, state);
      versions.push(Object.assign({}, coverState));
      if (versions.length > 4) versions.shift();
      activeVerIdx = versions.length - 1;
      renderCover(activeVerIdx);
    }

    function renderEmptyPreview() {
      versions = [];
      activeVerIdx = -1;
      previewStage.innerHTML = `
        <div class="ai-preview-empty">
          <i data-lucide="sparkles" style="width:22px;height:22px;color:#d6a7bc;margin-bottom:10px;"></i>
          <p>Aquí nacerá tu portada en vivo.<br />Cuéntame qué celebran o sube una foto.</p>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
    }

    function renderSkeleton() {
      previewStage.innerHTML = `
        <div class="ai-preview-skeleton">
          <i data-lucide="wand-2" style="width:22px;height:22px;"></i>
          <span>${ollamaConnected ? 'Ollama generando portada...' : 'Diseñando portada...'}</span>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
    }

    function renderCover(verIndex) {
      const st = versions[verIndex] || coverState;
      const sw = st.swatch || CAT.aiSwatches[0];

      const coverHtml = `
        <div class="ai-cover-card ${st.hasOlive ? 'has-olive' : ''}"
             style="--cover-bg:${sw.bg};--cover-accent:${sw.accent};--cover-ink:${sw.hex};">
          <div class="ai-cover-card__top">${st.kicker}</div>
          <div class="ai-cover-card__arch-wrap">
            ${OLIVE_BRANCH_SVG}
            <div class="ai-cover-card__arch">
              <img src="${st.image}" alt="Portada generada con IA" />
            </div>
          </div>
          <div style="text-align:center;">
            <div class="ai-cover-card__names">${st.title}</div>
            <div class="ai-cover-card__date">${st.date}</div>
          </div>
        </div>
      `;

      const thumbsHtml = versions
        .map(
          (v, idx) => `
          <button class="ai-version-thumb ${idx === verIndex ? 'is-active' : ''}" data-ver-idx="${idx}" type="button" title="Versión ${idx + 1}">
            <img src="${v.image}" alt="Versión ${idx + 1}" />
          </button>
        `
        )
        .join('');

      const versionControls = `
        <div class="ai-version-bar">
          ${thumbsHtml}
          <span class="ai-version-label">Versión ${verIndex + 1} de ${versions.length}</span>
        </div>
      `;

      if (previewMode === 'phone') {
        previewStage.innerHTML = `
          <div style="width:236px;padding:8px;border-radius:34px;background:#16131c;box-shadow:0 20px 44px rgba(24,16,32,0.22);">
            <div style="border-radius:26px;overflow:hidden;background:${sw.bg};">${coverHtml}</div>
          </div>
          ${versionControls}
        `;
      } else {
        previewStage.innerHTML = `${coverHtml}${versionControls}`;
      }

      previewStage.querySelectorAll('[data-ver-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeVerIdx = Number(btn.dataset.verIdx);
          coverState = Object.assign({}, versions[activeVerIdx]);
          renderCover(activeVerIdx);
        });
      });
    }

    async function handleUserMessage(text) {
      if (!text || !text.trim()) return;
      clearTimers();
      appendMsg('user', text);
      showTyping();
      renderSkeleton();

      if (ollamaConnected) {
        try {
          const ai = await askOllamaForCover(text);
          const colorMap = { gold: 0, pink: 1, olive: 2, dark: 3 };
          const imgMap = {
            boda: 'assets/images/hero-evento-principal.jpg',
            xv: 'assets/images/xv-rosa-imperial.jpg',
            cumple: 'assets/images/cumple-fiesta-vip.jpg',
            bautizo: 'assets/images/bautizo-luz-angelical.jpg',
            baby: 'assets/images/baby-shower-osito-nubes.jpg'
          };
          const nextState = {
            kicker: ai.kicker || coverState.kicker,
            title: ai.title || coverState.title,
            date: ai.date || coverState.date,
            image: coverState.image.startsWith('data:') ? coverState.image : (imgMap[ai.category] || coverState.image),
            hasOlive: Boolean(ai.hasOlive),
            swatch: CAT.aiSwatches[colorMap[ai.themeColor] ?? 0]
          };
          appendMsg('bot', ai.reply || '¡Listo! Aquí tienes tu propuesta creada con Ollama.');
          pushVersionAndRender(nextState);
          return;
        } catch (_) {
          // Graceful fallback to local parser if Ollama request fails
        }
      }

      later(650, () => {
        const res = parsePromptLocally(text);
        appendMsg('bot', res.reply);
        pushVersionAndRender(res.state);
      });
    }

    function playDemo() {
      if (!feed || !previewStage) return;
      clearTimers();
      hasPlayed = true;
      feed.innerHTML = '';
      renderEmptyPreview();
      coverState = {
        kicker: 'NOS CASAMOS',
        title: 'Camila & Mateo',
        date: '18 · 09 · 2027',
        image: 'assets/images/hero-evento-principal.jpg',
        hasOlive: false,
        swatch: CAT.aiSwatches[0]
      };

      appendMsg('bot', '¡Hola! Soy tu diseñador creativo con IA. Cuéntame qué celebran: ¿boda, XV años, cumpleaños, bautizo o baby shower?');
      appendChips(['XV años de Valentina en rosa', 'Cumpleaños 30 VIP noche', 'Boda de Camila y Mateo']);

      later(1100, () => {
        appendMsg('user', 'Es nuestra boda: Camila y Mateo, el 18 de septiembre');
        showTyping();
      });

      later(2150, () => {
        const thumb = document.createElement('div');
        thumb.className = 'chat-photo-thumb';
        thumb.innerHTML = '<img src="assets/images/hero-evento-principal.jpg" alt="Foto personalizada" />';
        feed.appendChild(thumb);
        appendMsg('user', 'Esta es nuestra foto favorita');
        showTyping();
      });

      later(3350, () => {
        const swatchHtml = CAT.aiSwatches
          .map((s, i) => `<button type="button" class="chat-swatch ${i === 0 ? 'is-selected' : ''}" data-swatch-idx="${i}" style="background:${s.accent};" title="${s.name}"></button>`)
          .join('');
        const msg = appendMsg(
          'bot',
          `¡Foto espectacular! Toca cualquier tono para cambiar el estilo en vivo:<div class="chat-swatches">${swatchHtml}</div>`
        );
        msg.querySelectorAll('.chat-swatch').forEach((btn) => {
          btn.addEventListener('click', () => {
            msg.querySelectorAll('.chat-swatch').forEach((b) => b.classList.remove('is-selected'));
            btn.classList.add('is-selected');
            coverState.swatch = CAT.aiSwatches[Number(btn.dataset.swatchIdx)];
            if (versions.length) {
              versions[activeVerIdx].swatch = coverState.swatch;
              renderCover(activeVerIdx);
            }
          });
        });
      });

      later(4650, () => {
        renderSkeleton();
        const card = document.createElement('div');
        card.className = 'chat-status-card';
        card.innerHTML = `
          <div class="chat-status-card__title">Diseñando tu portada en tiempo real</div>
          <div class="chat-status-step is-done"><span class="chat-status-step__dot">✓</span> Encuadre editorial en arco</div>
          <div class="chat-status-step is-done"><span class="chat-status-step__dot">✓</span> Tipografía y paleta armónica</div>
        `;
        feed.appendChild(card);
        scrollFeed();
      });

      later(5750, () => {
        pushVersionAndRender(Object.assign({}, coverState, { hasOlive: false }));
        appendMsg('bot', '¡Aquí tienes la primera versión! ¿Quieres agregar ramas de olivo o probar otro evento?');
      });

      later(7100, () => {
        appendMsg('user', 'Agrégale ramas de olivo doradas alrededor del arco');
        showTyping();
      });

      later(8200, () => {
        pushVersionAndRender(Object.assign({}, coverState, { hasOlive: true }));
        appendMsg('bot', '¡Listo! Ahora prueba escribirme cualquier evento abajo o sube tu propia foto con el clip 📎.');
      });
    }

    // Event bindings
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = input.value;
        input.value = '';
        handleUserMessage(val);
      });
    }

    if (uploadInput) {
      uploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          clearTimers();
          const thumb = document.createElement('div');
          thumb.className = 'chat-photo-thumb';
          thumb.innerHTML = `<img src="${reader.result}" alt="Tu foto" />`;
          feed.appendChild(thumb);
          appendMsg('user', 'Subí mi propia foto');
          appendMsg('bot', '¡Increíble foto! Ya la integré en tu portada personalizada.');
          pushVersionAndRender(Object.assign({}, coverState, { image: reader.result }));
        };
        reader.readAsDataURL(file);
      });
    }

    if (replayBtn) replayBtn.addEventListener('click', playDemo);
    if (ollamaConfigToggle && ollamaConfigPanel) {
      ollamaConfigToggle.addEventListener('click', () => ollamaConfigPanel.classList.toggle('is-open'));
    }
    if (ollamaTestBtn) ollamaTestBtn.addEventListener('click', checkOllamaConnection);

    if (sendToQuoteBtn) {
      sendToQuoteBtn.addEventListener('click', () => {
        openQuoteModal('Esencial ($2,500)', `Portada IA: ${coverState.kicker} — ${coverState.title} (${coverState.date})`);
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.remove('is-active'));
        tab.classList.add('is-active');
        previewMode = tab.dataset.previewMode;
        if (versions.length) renderCover(activeVerIdx);
      });
    });

    // Initial state & background Ollama check
    checkOllamaConnection();
    appendMsg('bot', '¡Hola! Cuéntame de tu evento (boda, XV años, cumpleaños, bautizo o baby shower) y creo tu portada en vivo.');
    appendChips(['XV años de Valentina en rosa', 'Cumpleaños 30 VIP noche', 'Bautizo de Lucas']);

    return {
      playOnce: () => { if (!hasPlayed) playDemo(); },
      replay: playDemo
    };
  })();

  window.FesteaAIStudio = AIStudio;

  // ========================================================================
  // 2. 5-CATEGORY x 5-TEMPLATE DYNAMIC HTML GALLERY + IFRAME MODAL
  // ========================================================================
  const catTabsEl = document.getElementById('tplCategoryTabs');
  const templatesGrid = document.getElementById('templatesGrid');
  const tplModalBackdrop = document.getElementById('templateModalBackdrop');
  const tplModalTitle = document.getElementById('tplModalTitle');
  const tplModalIframe = document.getElementById('tplModalIframe');
  const tplModalOpenNewTab = document.getElementById('tplModalOpenNewTab');
  const tplModalEditCrmBtn = document.getElementById('tplModalEditCrmBtn');
  const tplModalQuoteBtn = document.getElementById('tplModalQuoteBtn');
  const closeTplBtn = document.getElementById('closeTemplateModalBtn');

  let activeCategory = 'boda';
  let activePreviewTpl = null;

  function buildTemplateThumbHtml(tpl) {
    if (tpl.cardStyle === 'split-olive') {
      return `
        <div class="tpl-minimal-olive" style="background:${tpl.bg};color:${tpl.ink};">
          <img src="${tpl.image}" alt="${tpl.name}" class="tpl-minimal-olive__photo" loading="lazy" />
          <div class="tpl-minimal-olive__text">
            <span class="tpl-minimal-olive__kicker" style="color:${tpl.accent};">${tpl.kicker}</span>
            <div class="tpl-minimal-olive__names">${tpl.title}</div>
            <div class="tpl-minimal-olive__date" style="color:${tpl.accent};">${tpl.dateText}</div>
          </div>
        </div>
      `;
    }
    if (tpl.cardStyle === 'vino-gold') {
      return `
        <div class="tpl-vino-gold" style="background:linear-gradient(180deg, ${tpl.bg} 0%, ${tpl.bg} 44%, ${tpl.accent} 44%, #2c0913 100%);">
          <div class="tpl-vino-gold__arch"><img src="${tpl.image}" alt="${tpl.name}" loading="lazy" /></div>
          <div class="tpl-vino-gold__names">${tpl.title}</div>
          <div class="tpl-vino-gold__month">${tpl.dateText}</div>
        </div>
      `;
    }
    if (tpl.cardStyle === 'marco-champagne') {
      return `
        <div class="tpl-marco-champagne" style="background:${tpl.bg};color:${tpl.ink};">
          <div class="tpl-marco-champagne__inner" style="border-color:${tpl.accent};">
            <img src="${tpl.image}" alt="${tpl.name}" class="tpl-marco-champagne__thumb" style="border-color:${tpl.accent};" loading="lazy" />
            <div class="tpl-marco-champagne__names">${tpl.title}</div>
            <div class="tpl-marco-champagne__date" style="color:${tpl.accent};">${tpl.dateText}</div>
          </div>
        </div>
      `;
    }
    if (tpl.cardStyle === 'dark-luxury') {
      return `
        <div class="tpl-dark-luxury">
          <img src="${tpl.image}" alt="${tpl.name}" loading="lazy" />
          <div class="tpl-dark-luxury__overlay">
            <div class="tpl-retrato-eterno__names">${tpl.title}</div>
            <div class="tpl-retrato-eterno__sub">${tpl.dateText}</div>
          </div>
        </div>
      `;
    }
    if (tpl.cardStyle === 'magazine') {
      return `
        <div class="tpl-editorial-novios">
          <img src="${tpl.image}" alt="${tpl.name}" loading="lazy" />
          <div class="tpl-editorial-novios__overlay">
            <div class="tpl-editorial-novios__mag">${tpl.kicker}</div>
            <div class="tpl-editorial-novios__names">${tpl.title}</div>
          </div>
        </div>
      `;
    }
    return `
      <div class="tpl-retrato-eterno">
        <img src="${tpl.image}" alt="${tpl.name}" loading="lazy" />
        <div class="tpl-retrato-eterno__overlay">
          <div class="tpl-retrato-eterno__names">${tpl.title}</div>
          <div class="tpl-retrato-eterno__sub">${tpl.dateText}</div>
        </div>
      </div>
    `;
  }

  function renderCategoryTabs() {
    if (!catTabsEl) return;
    catTabsEl.innerHTML = CAT.categories
      .map((c) => {
        const count = CAT.templates.filter((t) => t.category === c.id).length;
        return `
          <button class="tpl-cat-tab ${c.id === activeCategory ? 'is-active' : ''}" data-cat-tab="${c.id}" type="button" role="tab">
            <span>${c.emoji}</span>
            <span>${c.label} (${count})</span>
          </button>
        `;
      })
      .join('');

    catTabsEl.querySelectorAll('[data-cat-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.catTab;
        renderCategoryTabs();
        renderTemplatesGrid();
      });
    });
  }

  function renderTemplatesGrid() {
    if (!templatesGrid) return;
    const list = CAT.templates.filter((t) => t.category === activeCategory);
    templatesGrid.innerHTML = list
      .map(
        (tpl) => `
        <button class="template-card" data-open-template="${tpl.id}" type="button">
          <div class="template-card__frame">
            ${buildTemplateThumbHtml(tpl)}
            <span class="template-card__open-pill">Abrir demo</span>
          </div>
          <span class="template-card__name">${tpl.name}</span>
          <span class="template-card__type">${tpl.categoryLabel} · HTML interactivo</span>
        </button>
      `
      )
      .join('');
  }

  function openTemplateModal(templateId, extraQuery) {
    const tpl = CAT.templates.find((t) => t.id === templateId) || CAT.templates[0];
    activePreviewTpl = tpl;
    const url = tpl.file + (extraQuery ? `?${extraQuery}` : '');
    tplModalTitle.textContent = `${tpl.name} (${tpl.categoryLabel})`;
    tplModalIframe.src = url;
    tplModalOpenNewTab.href = url;
    tplModalEditCrmBtn.href = `crm.html?tpl=${encodeURIComponent(tpl.id)}`;
    tplModalBackdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeTemplateModal() {
    tplModalBackdrop.classList.remove('is-open');
    tplModalIframe.src = 'about:blank';
    document.body.style.overflow = '';
  }

  if (closeTplBtn) closeTplBtn.addEventListener('click', closeTemplateModal);
  if (tplModalBackdrop) {
    tplModalBackdrop.addEventListener('click', (e) => {
      if (e.target === tplModalBackdrop) closeTemplateModal();
    });
  }
  if (tplModalQuoteBtn) {
    tplModalQuoteBtn.addEventListener('click', () => {
      const name = activePreviewTpl ? `${activePreviewTpl.name} (${activePreviewTpl.categoryLabel})` : '';
      closeTemplateModal();
      openQuoteModal('Esencial ($2,500)', `Me gustó la plantilla: ${name}`);
    });
  }

  // ========================================================================
  // 3. DYNAMIC REAL SCANNABLE QR CODE GENERATOR + PNG DOWNLOAD (Chapter 03)
  // ========================================================================
  const qrBox = document.getElementById('landingQrBox');
  const qrSlugInput = document.getElementById('landingQrSlugInput');
  const qrDownloadBtn = document.getElementById('landingQrDownloadBtn');
  const waDynamicLink = document.getElementById('waDynamicLink');

  function updateLandingQR() {
    if (!qrBox) return;
    const rawSlug = (qrSlugInput ? qrSlugInput.value : 'camila-y-mateo')
      .toLowerCase()
      .replace(/[^a-z0-9\-]+/g, '-')
      .replace(/^-|-$/g, '') || 'mi-evento';

    if (waDynamicLink) waDynamicLink.textContent = `evia.mx/invitacion/${rawSlug}`;
    const baseDir = window.location.href.replace(/index\.html.*$/i, '').replace(/#.*$/, '');
    const targetUrl = `${baseDir}invitaciones/boda/editorial-minimal-olivo.html?evento=${encodeURIComponent(rawSlug)}`;

    qrBox.innerHTML = '';
    if (typeof window.QRCode !== 'undefined') {
      new window.QRCode(qrBox, {
        text: targetUrl,
        width: 132,
        height: 132,
        colorDark: '#18141f',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      qrBox.innerHTML = '<span style="font-size:0.7rem;color:var(--ink-400);text-align:center;">QR dinámico activo</span>';
    }
  }

  if (qrSlugInput) qrSlugInput.addEventListener('input', updateLandingQR);
  if (qrDownloadBtn) {
    qrDownloadBtn.addEventListener('click', () => {
      const canvas = qrBox && qrBox.querySelector('canvas');
      const img = qrBox && qrBox.querySelector('img');
      const dataUrl = canvas ? canvas.toDataURL('image/png') : (img ? img.src : '');
      if (!dataUrl) return;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `qr-${(qrSlugInput ? qrSlugInput.value : 'invitacion') || 'evento'}.png`;
      a.click();
    });
  }

  // ========================================================================
  // 4. SAVE THE DATE 4-STYLE STICKY PHONE CONTROLLER
  // ========================================================================
  const SaveTheDateController = (function () {
    const screen = document.getElementById('stdPhoneScreen');
    const toast = document.getElementById('stdCalendarToast');
    const stylePills = document.querySelectorAll('[data-std-style]');
    const stepItems = document.querySelectorAll('[data-std-step]');
    const quickTourBtn = document.getElementById('stdQuickTourBtn');

    let currentStyle = 'calendario';
    let currentStep = 1;

    function buildCalendarGridHtml() {
      const dows = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
      let cells = dows.map((d) => `<span class="std-mini-cal__dow">${d}</span>`).join('');
      cells += '<span></span>';
      for (let day = 1; day <= 28; day++) {
        cells += `<span class="std-mini-cal__day ${day === 18 ? 'is-target' : ''}">${day}</span>`;
      }
      return `<div class="std-mini-cal"><div class="std-mini-cal__month">Febrero 2027</div><div class="std-mini-cal__grid">${cells}</div></div>`;
    }

    function render() {
      if (!screen) return;
      const cfg = CAT.saveTheDateStyles[currentStyle] || CAT.saveTheDateStyles.calendario;
      const isRevealed = currentStep === 4;

      let middleContent = '';
      if (isRevealed) {
        middleContent = `
          <div class="std-revealed-badge">✨ ¡Ya está la invitación completa!</div>
          <div class="std-subtitle" style="font-size:0.96rem;">${cfg.subtitle}</div>
          <div class="std-countdown-mini" style="margin:8px 0;">
            <div><div class="std-cd-num">${cfg.countdown.d}</div><div class="std-cd-lbl">Días</div></div>
            <div><div class="std-cd-num">${cfg.countdown.h}</div><div class="std-cd-lbl">Hrs</div></div>
            <div><div class="std-cd-num">${cfg.countdown.m}</div><div class="std-cd-lbl">Min</div></div>
            <div><div class="std-cd-num">${cfg.countdown.s}</div><div class="std-cd-lbl">Seg</div></div>
          </div>
          <div style="font-family:var(--font-sans);font-size:0.56rem;color:#6f5f4d;">Sábado · 7:00 PM · Hacienda Santa Lucía</div>
        `;
      } else if (currentStyle === 'editorial') {
        middleContent = `
          <div class="inv-micro-caps">SAVE THE DATE</div>
          <div class="std-subtitle">${cfg.subtitle}</div>
          <div class="std-editorial-nums">18 · 09 · 27</div>
          <div class="std-countdown-mini">
            <div><div class="std-cd-num">${cfg.countdown.d}</div><div class="std-cd-lbl">Días</div></div>
            <div><div class="std-cd-num">${cfg.countdown.h}</div><div class="std-cd-lbl">Hrs</div></div>
            <div><div class="std-cd-num">${cfg.countdown.m}</div><div class="std-cd-lbl">Min</div></div>
            <div><div class="std-cd-num">${cfg.countdown.s}</div><div class="std-cd-lbl">Seg</div></div>
          </div>
        `;
      } else if (currentStyle === 'clasico') {
        middleContent = `
          <div class="std-script-title">Save the Date</div>
          <div class="std-subtitle">${cfg.subtitle}</div>
          <div class="std-clasico-box">
            <div style="font-family:var(--font-sans);font-size:0.54rem;letter-spacing:0.18em;color:#966b2f;">DOMINGO</div>
            <div style="font-family:var(--font-serif);font-size:1.3rem;font-weight:700;">16 de Mayo · 2027</div>
          </div>
          <div class="std-countdown-mini">
            <div><div class="std-cd-num">${cfg.countdown.d}</div><div class="std-cd-lbl">Días</div></div>
            <div><div class="std-cd-num">${cfg.countdown.h}</div><div class="std-cd-lbl">Hrs</div></div>
            <div><div class="std-cd-num">${cfg.countdown.m}</div><div class="std-cd-lbl">Min</div></div>
            <div><div class="std-cd-num">${cfg.countdown.s}</div><div class="std-cd-lbl">Seg</div></div>
          </div>
        `;
      } else if (currentStyle === 'tarjeta') {
        middleContent = `
          <div class="std-tarjeta-box">
            <div class="std-script-title" style="font-size:1.4rem;">Save the Date</div>
            <div class="std-subtitle">${cfg.subtitle}</div>
            <div style="font-family:var(--font-sans);font-size:0.64rem;font-weight:700;color:#966b2f;margin-top:6px;">05 · JUNIO · 2027</div>
          </div>
          <div class="std-countdown-mini">
            <div><div class="std-cd-num">${cfg.countdown.d}</div><div class="std-cd-lbl">Días</div></div>
            <div><div class="std-cd-num">${cfg.countdown.h}</div><div class="std-cd-lbl">Hrs</div></div>
            <div><div class="std-cd-num">${cfg.countdown.m}</div><div class="std-cd-lbl">Min</div></div>
            <div><div class="std-cd-num">${cfg.countdown.s}</div><div class="std-cd-lbl">Seg</div></div>
          </div>
        `;
      } else {
        middleContent = `
          <div><div class="std-script-title">Save the Date</div><div class="std-subtitle">${cfg.subtitle}</div></div>
          ${buildCalendarGridHtml()}
          <div class="std-countdown-mini">
            <div><div class="std-cd-num">${cfg.countdown.d}</div><div class="std-cd-lbl">Días</div></div>
            <div><div class="std-cd-num">${cfg.countdown.h}</div><div class="std-cd-lbl">Hrs</div></div>
            <div><div class="std-cd-num">${cfg.countdown.m}</div><div class="std-cd-lbl">Min</div></div>
            <div><div class="std-cd-num">${cfg.countdown.s}</div><div class="std-cd-lbl">Seg</div></div>
          </div>
        `;
      }

      const btnLabel = isRevealed ? 'Abrir invitación completa' : 'Agregar a mi calendario';
      screen.innerHTML = `
        <div class="std-screen-hero">
          <img src="${cfg.image}" alt="${cfg.subtitle}" />
          <div class="std-screen-hero__overlay">
            <div class="std-screen-hero__name">${cfg.title}</div>
            <div class="std-screen-hero__date-chip">${cfg.dateChip}</div>
          </div>
        </div>
        <div class="std-screen-body">
          ${middleContent}
          <button type="button" class="std-action-btn ${cfg.btnClass}" id="stdPhoneCtaBtn">
            <i data-lucide="${isRevealed ? 'sparkles' : 'calendar-plus'}" style="width:13px;height:13px;"></i>
            <span>${btnLabel}</span>
          </button>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();

      const phoneBtn = document.getElementById('stdPhoneCtaBtn');
      if (phoneBtn) {
        phoneBtn.addEventListener('click', () => {
          if (isRevealed) {
            openTemplateModal('xv-gala-dorada');
          } else {
            showToast(true);
            setTimeout(() => showToast(false), 2400);
          }
        });
      }
    }

    function showToast(visible) {
      if (toast) toast.classList.toggle('is-shown', visible);
    }

    function setStep(step) {
      currentStep = step;
      stepItems.forEach((el) => el.classList.toggle('is-active', Number(el.dataset.stdStep) === step));
      showToast(step === 3);
      render();
    }

    function setStyle(styleId) {
      currentStyle = styleId;
      stylePills.forEach((p) => p.classList.toggle('is-active', p.dataset.stdStyle === styleId));
      if (currentStep === 4) currentStep = 2;
      render();
    }

    stylePills.forEach((pill) => pill.addEventListener('click', () => setStyle(pill.dataset.stdStyle)));
    stepItems.forEach((item) => item.addEventListener('click', () => setStep(Number(item.dataset.stdStep))));

    if (quickTourBtn) {
      quickTourBtn.addEventListener('click', () => {
        setStep(1); setStyle('calendario');
        setTimeout(() => { setStep(2); setStyle('editorial'); }, 1200);
        setTimeout(() => { setStyle('calendario'); setStep(3); }, 2600);
        setTimeout(() => { setStep(4); }, 4200);
      });
    }

    render();
    return { setStep, setStyle };
  })();

  window.FesteaSTD = SaveTheDateController;

  // ========================================================================
  // 5. LIVE FUNCTIONAL RSVP DASHBOARD (Synced with EviaRSVP — Chapter 04)
  // ========================================================================
  const RSVPDashboard = (function () {
    const numEl = document.getElementById('rsvpLiveNumber');
    const barYes = document.getElementById('rsvpBarYes');
    const barMaybe = document.getElementById('rsvpBarMaybe');
    const barNo = document.getElementById('rsvpBarNo');
    const feedEl = document.getElementById('rsvpFeedList');
    const quickForm = document.getElementById('landingQuickRsvpForm');
    const quotaToast = document.getElementById('quotaPreviewToast');

    function renderLive() {
      if (!feedEl || !RSVP) return;
      const list = RSVP.getRsvps('demo-evia', true);
      const sum = RSVP.summarizeRsvps(list);

      if (numEl) numEl.textContent = String(sum.yesPeople);
      if (barYes) barYes.style.width = `${sum.yesPct}%`;
      if (barMaybe) barMaybe.style.width = `${sum.maybePct}%`;
      if (barNo) barNo.style.width = `${sum.noPct}%`;

      feedEl.innerHTML = list
        .slice(0, 6)
        .map((ev) => {
          const badge =
            ev.status === 'yes' ? `Viene · ${ev.guests}` :
            ev.status === 'maybe' ? `Tal vez · ${ev.guests}` : 'No puede';
          return `
            <div class="rsvp-row">
              <div>
                <div class="rsvp-row__name">${ev.name}</div>
                ${ev.message ? `<div class="rsvp-row__msg">"${ev.message}"</div>` : ''}
              </div>
              <span class="rsvp-pill rsvp-pill--${ev.status}">${badge}</span>
            </div>
          `;
        })
        .join('');
    }

    if (quickForm) {
      quickForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('quickRsvpName').value.trim();
        const sel = document.getElementById('quickRsvpStatus').value;
        const status = sel === 'yes' || sel === 'yes4' ? 'yes' : sel;
        const guests = sel === 'yes4' ? 4 : sel === 'no' ? 0 : 2;
        if (!name || !RSVP) return;
        await RSVP.submitRsvp('demo-evia', {
          name,
          status,
          guests,
          message: 'Confirmación registrada en vivo ✨'
        });
        quickForm.reset();
        renderLive();
      });
    }

    // Quota pills open a REAL live demo invitation enforcing that exact guest seat limit!
    document.querySelectorAll('[data-quota-seats]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const seats = Number(btn.dataset.quotaSeats);
        if (quotaToast) {
          quotaToast.innerHTML = `
            <strong>Link con cupo de ${seats} ${seats === 1 ? 'lugar' : 'lugares'} listo:</strong><br />
            <button type="button" class="ai-studio-cta__link" id="openQuotaDemoLink" style="margin-top:4px;">
              Abrir invitación demo con límite de ${seats} personas →
            </button>
          `;
          quotaToast.classList.add('is-shown');
          const openBtn = document.getElementById('openQuotaDemoLink');
          if (openBtn) {
            openBtn.addEventListener('click', () => {
              openTemplateModal('boda-editorial-minimal-olivo', `p=${seats}&eventId=demo-evia`);
            });
          }
        }
      });
    });

    if (RSVP) RSVP.subscribe(renderLive);
    renderLive();

    return { playOnce: renderLive };
  })();

  window.FesteaRSVP = RSVPDashboard;

  // ========================================================================
  // 6. QUOTE MODAL ("Cotizar ahora"), FAQ ACCORDION & FLOATING CHAT
  // ========================================================================
  const quoteBackdrop = document.getElementById('quoteModalBackdrop');
  const closeQuoteBtn = document.getElementById('closeQuoteModalBtn');
  const quoteForm = document.getElementById('quoteForm');
  const qPlan = document.getElementById('qPlan');
  const qNotes = document.getElementById('qNotes');
  const quoteSuccess = document.getElementById('quoteSuccessMsg');

  function openQuoteModal(planValue, prefillNotes) {
    if (!quoteBackdrop) return;
    if (quoteSuccess) quoteSuccess.style.display = 'none';
    if (planValue && qPlan) qPlan.value = planValue;
    if (qNotes) qNotes.value = prefillNotes || '';
    quoteBackdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeQuoteModal() {
    if (!quoteBackdrop) return;
    quoteBackdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  if (closeQuoteBtn) closeQuoteBtn.addEventListener('click', closeQuoteModal);
  if (quoteBackdrop) {
    quoteBackdrop.addEventListener('click', (e) => {
      if (e.target === quoteBackdrop) closeQuoteModal();
    });
  }

  if (quoteForm) {
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const evType = document.getElementById('qEventType').value;
      const plan = qPlan.value;
      const name = document.getElementById('qName').value.trim();
      const date = document.getElementById('qDate').value || 'Por definir';
      const notes = qNotes.value.trim();

      const msg = `¡Hola! Soy ${name}. Quiero cotizar una invitación digital Evia:\n• Evento: ${evType}\n• Paquete: ${plan}\n• Fecha estimada: ${date}${notes ? `\n• Notas: ${notes}` : ''}`;
      const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;

      quoteSuccess.innerHTML = `
        ✨ ¡Cotización lista para ${name}!<br />
        <a href="${waUrl}" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;color:#15803d;text-decoration:underline;font-weight:700;">
          Abrir WhatsApp con mi cotización →
        </a>
      `;
      quoteSuccess.style.display = 'block';
    });
  }

  // FAQ Accordion
  function renderFAQ() {
    const list = document.getElementById('faqList');
    if (!list) return;
    list.innerHTML = CAT.faqs
      .map(
        (item, idx) => `
        <div class="faq-item ${idx === 0 ? 'is-open' : ''}">
          <button class="faq-trigger" type="button" aria-expanded="${idx === 0 ? 'true' : 'false'}">
            <span>${item.q}</span>
            <span class="faq-icon" aria-hidden="true"><i data-lucide="plus" style="width:18px;height:18px;"></i></span>
          </button>
          <div class="faq-panel">
            <div class="faq-panel__inner"><p class="faq-panel__text">${item.a}</p></div>
          </div>
        </div>
      `
      )
      .join('');

    list.querySelectorAll('.faq-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const parent = trigger.closest('.faq-item');
        const wasOpen = parent.classList.contains('is-open');
        list.querySelectorAll('.faq-item').forEach((it) => {
          it.classList.remove('is-open');
          it.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          parent.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  // Delegated clicks across the page
  document.addEventListener('click', (e) => {
    const quoteBtn = e.target.closest('[data-open-quote]');
    if (quoteBtn) {
      e.preventDefault();
      openQuoteModal(quoteBtn.dataset.openQuote);
      return;
    }
    const tplBtn = e.target.closest('[data-open-template]');
    if (tplBtn) {
      e.preventDefault();
      openTemplateModal(tplBtn.dataset.openTemplate);
      return;
    }
    const jumpCat = e.target.closest('[data-jump-cat]');
    if (jumpCat) {
      activeCategory = jumpCat.dataset.jumpCat;
      renderCategoryTabs();
      renderTemplatesGrid();
    }
  });

  // Floating Chat Popover
  const chatBtn = document.getElementById('floatingChatBtn');
  const chatPop = document.getElementById('chatPopover');
  const closeChatPop = document.getElementById('closeChatPopoverBtn');
  const supportReplyBox = document.getElementById('supportReplyBox');

  if (chatBtn && chatPop) chatBtn.addEventListener('click', () => chatPop.classList.toggle('is-open'));
  if (closeChatPop && chatPop) closeChatPop.addEventListener('click', () => chatPop.classList.remove('is-open'));
  document.querySelectorAll('[data-support-reply]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (supportReplyBox) {
        supportReplyBox.innerHTML = `<div class="chat-msg chat-msg--bot" style="max-width:100%;background:var(--pink-soft);">${chip.dataset.supportReply}</div>`;
      }
    });
  });

  // Bento Editor color dots
  const bentoNames = document.getElementById('bentoEditorNames');
  document.querySelectorAll('[data-editor-color]').forEach((dot) => {
    dot.addEventListener('click', () => {
      if (bentoNames) bentoNames.style.color = dot.dataset.editorColor;
    });
  });

  // Live ticking seconds in Hero phone
  let liveSec = 20;
  setInterval(() => {
    liveSec = liveSec > 0 ? liveSec - 1 : 59;
    const heroSec = document.getElementById('heroPhoneSec');
    if (heroSec) heroSec.textContent = String(liveSec).padStart(2, '0');
  }, 1000);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeTemplateModal();
      closeQuoteModal();
      if (chatPop) chatPop.classList.remove('is-open');
    }
  });

  // Initialize Gallery, FAQ & Dynamic QR
  renderCategoryTabs();
  renderTemplatesGrid();
  renderFAQ();
  window.addEventListener('load', updateLandingQR);
  setTimeout(updateLandingQR, 200);
})();
