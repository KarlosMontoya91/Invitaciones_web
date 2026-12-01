/* ==========================================================================
   EVIA — Ultra-Premium Standalone Invitation Template Engine JS
   Powers all 25 standalone HTML templates in /invitaciones/
   - Atmospheric Mist / Smoke Canvas FX
   - Theme Particles (petals, gold-dust, butterflies, confetti, stars)
   - Web Audio Synthesized Ambient Music per event mood
   - Dynamic CRM Override (?cfg=, ?eventId=, ?p=quota)
   - Live Countdown, Lightbox Gallery & Functional Live RSVP
   ========================================================================== */

(function () {
  'use strict';

  function resolveAssetPath(path) {
    if (!path) return '';
    if (/^(https?:|data:|blob:|\/|\.\.)/.test(path)) return path;
    // Standalone HTML templates live in invitaciones/<categoria>/<file>.html -> ../../
    return '../../' + path.replace(/^\.?\//, '');
  }

  function mergeInvitationConfig() {
    const base = Object.assign({}, window.INVITATION_DEFAULTS || {});
    const params = new URLSearchParams(window.location.search);

    // 1. Load from local CRM eventId if present
    const eventId = params.get('eventId');
    if (eventId && window.EviaRSVP) {
      const saved = window.EviaRSVP.getEventById(eventId);
      if (saved) {
        Object.assign(base, saved);
        base.eventId = saved.id;
      }
    }

    // 2. Load from URL compressed ?cfg= override (shareable customized link!)
    const cfgParam = params.get('cfg');
    if (cfgParam && window.EviaRSVP) {
      const decoded = window.EviaRSVP.decodeConfig(cfgParam);
      if (decoded && typeof decoded === 'object') {
        Object.assign(base, decoded);
      }
    }

    // 3. Individual quick query overrides (?p=cupo, ?guest=Nombre)
    const quotaParam = Number(params.get('p'));
    if (quotaParam > 0) base.maxGuests = quotaParam;
    const guestName = params.get('invitado');
    if (guestName) base.guestGreeting = guestName;
    if (!base.eventId) base.eventId = base.id || 'demo-evia';

    return base;
  }

  // ========================================================================
  // DUAL MUSIC ENGINE: Custom Uploaded Audio (MP3/WAV/M4A) + 5 Predefined Melodies
  // ========================================================================
  const MusicPlayer = (function () {
    let ctx = null;
    let timer = null;
    let playing = false;
    let audioEl = null;
    let customObjectUrl = null;

    const SCALES = {
      romantic: [261.63, 329.63, 392.0, 493.88, 523.25, 440.0, 349.23, 392.0],
      waltz: [293.66, 369.99, 440.0, 587.33, 493.88, 369.99, 329.63, 440.0],
      party: [329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0],
      lullaby: [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0],
      classic: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 246.94, 329.63]
    };

    function playNote(freq, mood) {
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = mood === 'party' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.6);
    }

    function setCustomSource(url) {
      if (customObjectUrl && customObjectUrl !== url) {
        try { URL.revokeObjectURL(customObjectUrl); } catch (_) {}
      }
      customObjectUrl = url;
      if (!audioEl) {
        audioEl = new Audio();
        audioEl.loop = true;
        audioEl.preload = 'auto';
      }
      audioEl.src = url;
    }

    function start(mood, useCustom) {
      stop();
      if (useCustom && audioEl && audioEl.src) {
        playing = true;
        audioEl.play().catch(() => { playing = false; });
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!ctx) ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume();
        playing = true;
        const notes = SCALES[mood] || SCALES.romantic;
        let step = 0;
        const beat = mood === 'party' ? 460 : mood === 'lullaby' ? 760 : mood === 'classic' ? 680 : 620;
        const loop = () => {
          if (!playing) return;
          playNote(notes[step % notes.length], mood);
          step++;
          timer = setTimeout(loop, beat);
        };
        loop();
      } catch (_) {
        playing = false;
      }
    }

    function stop() {
      playing = false;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (audioEl) {
        try { audioEl.pause(); } catch (_) {}
      }
    }

    return {
      setCustomSource,
      toggle(mood, useCustom) {
        if (playing) stop();
        else start(mood, useCustom);
        return playing;
      },
      start,
      stop,
      isPlaying: () => playing
    };
  })();

  // ========================================================================
  // REAL-TIME SOFT SMOKE / MIST CANVAS FX
  // ========================================================================
  function startMistCanvas(canvas, accentHex, isDark) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const puffs = Array.from({ length: 12 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 120 + Math.random() * 190,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.25,
      alpha: 0.06 + Math.random() * 0.08
    }));

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      puffs.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y + p.r < 0) {
          p.y = canvas.height + p.r;
          p.x = Math.random() * canvas.width;
        }
        if (p.x - p.r > canvas.width) p.x = -p.r;
        if (p.x + p.r < 0) p.x = canvas.width + p.r;

        const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
        if (isDark) {
          g.addColorStop(0, `rgba(218, 184, 128, ${p.alpha * 1.15})`);
          g.addColorStop(1, 'rgba(218, 184, 128, 0)');
        } else {
          g.addColorStop(0, `rgba(255, 250, 245, ${p.alpha * 2.1})`);
          g.addColorStop(1, 'rgba(255, 250, 245, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(draw);
    }
    draw();
  }

  // ========================================================================
  // FLOATING ATMOSPHERIC PARTICLES (Petals, Stardust, Confetti, Butterflies)
  // ========================================================================
  function createParticleSystem(canvas, type, accentHex) {
    if (!canvas) return { burst: () => {} };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { burst: () => {} };

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const particles = [];

    function spawn(count, isBurst) {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: isBurst ? canvas.width * 0.5 + (Math.random() - 0.5) * 160 : Math.random() * canvas.width,
          y: isBurst ? canvas.height * 0.45 + (Math.random() - 0.5) * 100 : -20 - Math.random() * canvas.height,
          vx: isBurst ? (Math.random() - 0.5) * 3.8 : (Math.random() - 0.5) * 0.65,
          vy: isBurst ? -1.5 - Math.random() * 2.8 : 0.45 + Math.random() * 0.9,
          gravity: isBurst ? 0.045 : 0,
          size: type === 'stardust' ? 2 + Math.random() * 3.2 : 5 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.04,
          alpha: 0.55 + Math.random() * 0.4,
          hueShift: Math.random()
        });
      }
    }

    spawn(24, false);

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += p.gravity;
        p.x += p.vx + Math.sin(p.rot) * 0.35;
        p.y += p.vy;
        p.rot += p.vrot;

        if (p.gravity > 0) {
          p.alpha -= 0.006;
          if (p.alpha <= 0) {
            particles.splice(i, 1);
            continue;
          }
        } else if (p.y > canvas.height + 24) {
          p.y = -18;
          p.x = Math.random() * canvas.width;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.alpha);

        if (type === 'stardust') {
          ctx.fillStyle = p.hueShift > 0.4 ? '#f3d285' : '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (type === 'confetti') {
          const colors = ['#f3c969', '#e81c6e', '#38bdf8', '#ffffff', accentHex || '#c59b57'];
          ctx.fillStyle = colors[Math.floor(p.hueShift * colors.length)];
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
        } else {
          // Soft botanical petal / olive leaf
          ctx.fillStyle = p.hueShift > 0.5 ? (accentHex || '#c59b57') : '#d8c5a3';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.46, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      requestAnimationFrame(draw);
    }
    draw();

    return {
      burst() {
        spawn(34, true);
      }
    };
  }

  // ========================================================================
  // RENDER COMPLETE PREMIUM INVITATION PAGE
  // ========================================================================
  function mountInvitation() {
    const cfg = mergeInvitationConfig();
    document.title = `${cfg.title || 'Invitación Digital'} — Evia`;

    // Apply CSS theme custom properties
    const root = document.documentElement;
    if (cfg.bg) root.style.setProperty('--t-bg', cfg.bg);
    if (cfg.surface) root.style.setProperty('--t-surface', cfg.surface);
    if (cfg.ink) root.style.setProperty('--t-ink', cfg.ink);
    if (cfg.muted) root.style.setProperty('--t-muted', cfg.muted);
    if (cfg.accent) root.style.setProperty('--t-accent', cfg.accent);
    if (cfg.accent2) root.style.setProperty('--t-accent-2', cfg.accent2);
    if (cfg.dark) document.body.classList.add('theme-dark');

    document.body.classList.add('is-locked');

    const heroImg = resolveAssetPath(cfg.image);
    const imgPos = cfg.imagePosition || 'center 20%';
    const showGallery = cfg.showGallery !== undefined ? Boolean(cfg.showGallery) : true;
    const rawGallery = Array.isArray(cfg.gallery) ? cfg.gallery : (cfg.image ? [cfg.image] : []);
    const galleryImgs = rawGallery.map(resolveAssetPath);
    const musicMode = cfg.musicMode || 'preset'; // 'preset' | 'custom' | 'none'
    const openingStyle = cfg.openingStyle || 'envelope'; // 'envelope' | 'curtain' | 'crest'
    const isSplitHero = cfg.heroLayout === 'arch';
    const maxGuests = Number(cfg.maxGuests) || 4;

    const showMaps = cfg.useMaps !== undefined ? Boolean(cfg.useMaps) : true;
    const showWaze = cfg.useWaze !== undefined ? Boolean(cfg.useWaze) : true;
    const mapsUrl = (cfg.mapsUrl && cfg.mapsUrl.trim())
      ? cfg.mapsUrl.trim()
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          (cfg.venue || '') + ' ' + (cfg.address || '')
        )}`;
    const wazeUrl = (cfg.wazeUrl && cfg.wazeUrl.trim())
      ? cfg.wazeUrl.trim()
      : `https://waze.com/ul?q=${encodeURIComponent(
          (cfg.venue || '') + ' ' + (cfg.address || '')
        )}`;

    // Splash visual widget
    let splashWidget = '';
    if (openingStyle === 'envelope') {
      splashWidget = `
        <div class="splash-envelope" id="splashTrigger" role="button" tabindex="0" aria-label="Abrir sobre de invitación">
          <div class="splash-env-back"></div>
          <div class="splash-env-liner"></div>
          <div class="splash-env-card">
            <div style="font-size:0.56rem;letter-spacing:0.22em;text-transform:uppercase;color:var(--t-accent);font-weight:700;">${cfg.kicker || 'ESTÁS INVITADO'}</div>
            <div style="font-family:var(--t-font-display);font-size:1.75rem;color:var(--t-ink);margin-top:4px;">${cfg.title}</div>
          </div>
          <div class="splash-env-left"></div>
          <div class="splash-env-right"></div>
          <div class="splash-env-bottom"></div>
          <div class="splash-env-flap">
            <div class="splash-env-flap__front"></div>
            <div class="splash-env-flap__back"></div>
          </div>
          <div class="splash-wax-seal">${cfg.monogram || 'E'}</div>
        </div>
      `;
    } else {
      splashWidget = `
        <button type="button" class="splash-crest-btn" id="splashTrigger" aria-label="Abrir invitación">
          ${cfg.monogram || '✦'}
        </button>
      `;
    }

    const itineraryHtml = (cfg.itinerary || [])
      .map(
        (it) => `
        <div class="inv-timeline-row">
          <div class="inv-timeline-dot">✦</div>
          <div>
            <div style="font-size:0.68rem;font-weight:700;letter-spacing:0.12em;color:var(--t-accent);">${it.time}</div>
            <div class="inv-card__name" style="font-size:1rem;">${it.title}</div>
            <div style="font-size:0.78rem;color:var(--t-muted);">${it.place}</div>
          </div>
        </div>
      `
      )
      .join('');

    const hostsBlockHtml = cfg.hosts && cfg.hosts.length
      ? `
        <article class="inv-card">
          <h2 class="inv-card__script">${cfg.hostsHeading || 'Con el cariño de'}</h2>
          <p class="inv-card__serif" style="margin-bottom:14px;">${cfg.quote || 'Acompáñanos a celebrar un capítulo inolvidable junto a las personas que más queremos.'}</p>
          ${cfg.hosts
            .map(
              (group) => `
              <div style="margin-top:12px;">
                <div class="inv-card__eyebrow">${group.label}</div>
                ${group.names.map((n) => `<div class="inv-card__name">${n}</div>`).join('')}
              </div>
            `
            )
            .join('')}
        </article>
      `
      : '';

    const heroMarkup = isSplitHero
      ? `
        <header class="inv-hero inv-hero--split" id="invHero">
          <div class="inv-hero__content">
            <div class="inv-hero__kicker" style="color:var(--t-accent);">${cfg.kicker || 'CELEBREMOS JUNTOS'}</div>
            <div class="inv-hero__arch-frame">
              <img src="${heroImg}" alt="${cfg.title}" style="object-fit:cover;object-position:${imgPos};" />
            </div>
            <h1 class="inv-hero__title">${cfg.title}</h1>
            <div class="inv-hero__date-pill">${cfg.dateText}</div>
            ${cfg.maxGuests ? `<div><span class="inv-quota-ribbon">🎟️ Invitación válida para ${maxGuests} ${maxGuests === 1 ? 'persona' : 'personas'}</span></div>` : ''}
          </div>
        </header>
      `
      : `
        <header class="inv-hero" id="invHero">
          <img src="${heroImg}" alt="${cfg.title}" class="inv-hero__bg" style="object-fit:cover;object-position:${imgPos};" />
          <div class="inv-hero__scrim"></div>
          <div class="inv-hero__content">
            <div class="inv-hero__kicker">${cfg.kicker || 'CELEBREMOS JUNTOS'}</div>
            ${cfg.guestGreeting ? `<div class="inv-quota-ribbon">Especialmente para ${cfg.guestGreeting}</div>` : ''}
          </div>
          <div class="inv-hero__content">
            <h1 class="inv-hero__title">${cfg.title}</h1>
            <div class="inv-hero__date-pill">${cfg.dateText}</div>
            ${cfg.maxGuests ? `<div><span class="inv-quota-ribbon">🎟️ Pase reservado · ${maxGuests} ${maxGuests === 1 ? 'lugar' : 'lugares'}</span></div>` : ''}
          </div>
        </header>
      `;

    const guestOptions = Array.from({ length: maxGuests }, (_, i) => {
      const n = i + 1;
      return `<option value="${n}">${n} ${n === 1 ? 'persona' : 'personas'}</option>`;
    }).join('');

    document.body.innerHTML = `
      <canvas class="fx-mist-canvas" id="fxMistCanvas"></canvas>
      <canvas class="fx-particles-canvas" id="fxParticlesCanvas"></canvas>

      <!-- PREMIUM SPLASH SCREEN -->
      <div class="inv-splash ${cfg.dark ? 'is-dark' : ''}" id="invSplash">
        <div class="splash-smoke-orb splash-smoke-orb--1"></div>
        <div class="splash-smoke-orb splash-smoke-orb--2"></div>
        ${openingStyle === 'curtain' ? '<div class="splash-curtains"><div class="splash-curtain-half splash-curtain-half--left"></div><div class="splash-curtain-half splash-curtain-half--right"></div></div>' : ''}
        <div class="splash-kicker">${cfg.kicker || 'TIENES UNA INVITACIÓN'}</div>
        <div class="splash-names">${cfg.title}</div>
        ${splashWidget}
        <div class="splash-tap-hint">${musicMode === 'none' ? '✦ TOCA PARA ABRIR ✦' : '✦ TOCA PARA ABRIR CON MÚSICA ✦'}</div>
      </div>

      <!-- MAIN INVITATION -->
      <main class="inv-shell">
        ${heroMarkup}

        <div class="inv-body">
          ${hostsBlockHtml}

          <!-- Countdown -->
          <article class="inv-card">
            <div class="inv-card__eyebrow">CUENTA REGRESIVA</div>
            <h2 class="inv-card__script">Falta muy poco</h2>
            <div class="inv-cd-grid">
              <div class="inv-cd-cell"><div class="inv-cd-num" id="cdDays">00</div><div class="inv-cd-lbl">Días</div></div>
              <div class="inv-cd-cell"><div class="inv-cd-num" id="cdHours">00</div><div class="inv-cd-lbl">Horas</div></div>
              <div class="inv-cd-cell"><div class="inv-cd-num" id="cdMins">00</div><div class="inv-cd-lbl">Min</div></div>
              <div class="inv-cd-cell"><div class="inv-cd-num" id="cdSecs">00</div><div class="inv-cd-lbl">Seg</div></div>
            </div>
          </article>

          <!-- Venue & Location -->
          <article class="inv-card">
            <div class="inv-card__eyebrow">DÓNDE Y CUÁNDO</div>
            <h2 class="inv-card__script">Ubicación</h2>
            <div class="inv-card__name">${cfg.venue || ''}</div>
            ${cfg.address ? `<p class="inv-card__serif" style="margin-top:4px;">${cfg.address}</p>` : ''}
            <p style="font-size:0.8rem;color:var(--t-accent);font-weight:700;margin-top:8px;">${cfg.fullDate || cfg.dateText}</p>
            ${cfg.dressCode ? `<p style="font-size:0.78rem;color:var(--t-muted);margin-top:8px;"><strong>Código de vestimenta:</strong> ${cfg.dressCode}</p>` : ''}
            ${(showMaps || showWaze) ? `
            <div class="inv-btn-row">
              ${showMaps ? `<a class="inv-btn" href="${mapsUrl}" target="_blank" rel="noopener">📍 Google Maps</a>` : ''}
              ${showWaze ? `<a class="inv-btn ${showMaps ? 'inv-btn--outline' : ''}" href="${wazeUrl}" target="_blank" rel="noopener">🚗 Ir con Waze</a>` : ''}
            </div>
            ` : ''}
          </article>

          <!-- Itinerary -->
          ${itineraryHtml ? `
          <article class="inv-card">
            <div class="inv-card__eyebrow">PROGRAMA DEL EVENTO</div>
            <h2 class="inv-card__script">Itinerario</h2>
            <div class="inv-timeline-list">${itineraryHtml}</div>
          </article>
          ` : ''}

          <!-- Gallery -->
          ${(showGallery && galleryImgs.length) ? `
          <article class="inv-card">
            <div class="inv-card__eyebrow">MOMENTOS</div>
            <h2 class="inv-card__script">Galería</h2>
            <div class="inv-gallery" id="invGalleryGrid">
              ${galleryImgs.map((src, i) => `<img src="${src}" alt="Foto ${i + 1}" loading="lazy" />`).join('')}
            </div>
          </article>
          ` : ''}

          <!-- Gifts & Envelope Shower -->
          <article class="inv-card">
            <div class="inv-card__eyebrow">SUGERENCIA DE REGALO</div>
            <h2 class="inv-card__script">Mesa de regalos</h2>
            <p class="inv-card__serif">${cfg.giftText || 'Tu presencia es el regalo más especial. Si deseas tener un detalle con nosotros, contaremos con lluvia de sobres el día del evento.'}</p>
            ${cfg.clabe ? `
              <div style="margin-top:12px;padding:10px 12px;border-radius:12px;background:var(--t-bg);border:1px solid var(--t-border);font-size:0.76rem;">
                <strong>Transferencia / CLABE:</strong><br />
                <span id="clabeNum">${cfg.clabe}</span>
                <div style="margin-top:8px;">
                  <button type="button" class="inv-btn inv-btn--outline" id="copyClabeBtn" style="padding:6px 14px;font-size:0.7rem;">Copiar CLABE</button>
                </div>
              </div>
            ` : ''}
          </article>

          <!-- LIVE FUNCTIONAL RSVP FORM -->
          <article class="inv-card" id="rsvpSection">
            <div class="inv-card__eyebrow">CONFIRMACIÓN EN VIVO</div>
            <h2 class="inv-card__script">Confirma tu asistencia</h2>
            <p class="inv-card__serif">Por favor confírmanos tu asistencia para reservar tu lugar.</p>
            <form class="inv-form" id="tplRsvpForm">
              <div>
                <label for="rsvpName">Nombre completo</label>
                <input id="rsvpName" type="text" required placeholder="Ej. Mariana y Carlos" value="${cfg.guestGreeting || ''}" />
              </div>
              <div>
                <label>¿Nos acompañas?</label>
                <div class="inv-status-grid">
                  <button type="button" class="inv-status-btn is-selected" data-status="yes">✓ Sí asistiré</button>
                  <button type="button" class="inv-status-btn" data-status="maybe">⏳ Tal vez</button>
                  <button type="button" class="inv-status-btn" data-status="no">✕ No podré</button>
                </div>
              </div>
              <div id="guestsSelectWrap">
                <label for="rsvpGuests">Número de personas (máx. ${maxGuests})</label>
                <select id="rsvpGuests">${guestOptions}</select>
              </div>
              <div>
                <label for="rsvpMsg">Mensaje o dedicatoria (opcional)</label>
                <textarea id="rsvpMsg" rows="2" placeholder="Escribe tus buenos deseos..."></textarea>
              </div>
              <button type="submit" class="inv-btn" style="width:100%;padding:13px;">Confirmar asistencia</button>
              <div class="inv-rsvp-alert" id="rsvpSuccessBox"></div>
            </form>
          </article>

          <p style="text-align:center;font-size:0.7rem;color:var(--t-muted);opacity:0.75;padding-top:10px;">
            Creado con amor · Invitación Digital Interactiva
          </p>
        </div>
      </main>

      <!-- Floating Music Toggle -->
      ${musicMode !== 'none' ? `
      <button type="button" class="inv-music-fab" id="musicFabBtn" aria-label="Activar o pausar música">
        <span class="inv-eq-bars"><span></span><span></span><span></span></span>
        <span id="musicFabLabel">${cfg.songTitle || 'Música'}</span>
      </button>
      ` : ''}

      <!-- Gallery Lightbox -->
      <div class="inv-lightbox" id="invLightbox" role="dialog" aria-label="Vista ampliada">
        <img id="invLightboxImg" src="" alt="Foto ampliada" />
      </div>
    `;

    // Preload custom audio from IndexedDB (if musicMode === 'custom')
    let customAudioReady = false;
    if (musicMode === 'custom') {
      if (cfg.customAudioUrl) {
        MusicPlayer.setCustomSource(cfg.customAudioUrl);
        customAudioReady = true;
      } else if (window.EviaRSVP && window.EviaRSVP.getAudio) {
        window.EviaRSVP.getAudio(cfg.eventId).then((rec) => {
          if (rec && rec.blob) {
            const objUrl = URL.createObjectURL(rec.blob);
            MusicPlayer.setCustomSource(objUrl);
            customAudioReady = true;
          }
        });
      }
    }

    // Initialize Mist + Particle Canvases
    startMistCanvas(document.getElementById('fxMistCanvas'), cfg.accent, cfg.dark);
    const particles = createParticleSystem(
      document.getElementById('fxParticlesCanvas'),
      cfg.particles || 'petals',
      cfg.accent
    );

    // Opening Ritual Trigger
    const splash = document.getElementById('invSplash');
    const trigger = document.getElementById('splashTrigger');
    const musicFab = document.getElementById('musicFabBtn');
    const musicLabel = document.getElementById('musicFabLabel');
    const hero = document.getElementById('invHero');

    function openInvitation() {
      if (trigger.classList.contains('is-opening')) return;
      trigger.classList.add('is-opening');
      particles.burst();

      // Start selected music (custom uploaded file OR predefined melody) on user gesture
      if (musicMode !== 'none') {
        MusicPlayer.start(cfg.musicMood || 'romantic', musicMode === 'custom' && customAudioReady);
        if (musicFab) {
          musicFab.classList.add('is-playing');
          musicLabel.textContent = cfg.songTitle || 'Sonando';
        }
      }

      const delay = openingStyle === 'envelope' ? 880 : 320;
      setTimeout(() => {
        splash.classList.add('is-closing');
        document.body.classList.remove('is-locked');
        if (hero) hero.classList.add('is-revealed');
        setTimeout(() => splash.remove(), 900);
      }, delay);
    }

    if (trigger) {
      trigger.addEventListener('click', openInvitation);
      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') openInvitation();
      });
    }

    // Music Toggle Button
    if (musicFab) {
      musicFab.addEventListener('click', () => {
        const nowPlaying = MusicPlayer.toggle(cfg.musicMood || 'romantic', musicMode === 'custom' && customAudioReady);
        musicFab.classList.toggle('is-playing', nowPlaying);
        musicLabel.textContent = nowPlaying ? (cfg.songTitle || 'Sonando') : 'Música';
      });
    }

    // Scroll Reveal Observer for Editorial Cards
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-inview');
            observer.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    document.querySelectorAll('.inv-card').forEach((card) => observer.observe(card));

    // Live Countdown Ticker
    const targetMs = cfg.targetDateISO
      ? new Date(cfg.targetDateISO).getTime()
      : Date.now() + 92 * 86400000 + 14 * 3600000;

    function updateCountdown() {
      const diff = Math.max(0, targetMs - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const elD = document.getElementById('cdDays');
      if (elD) {
        elD.textContent = String(d).padStart(2, '0');
        document.getElementById('cdHours').textContent = String(h).padStart(2, '0');
        document.getElementById('cdMins').textContent = String(m).padStart(2, '0');
        document.getElementById('cdSecs').textContent = String(s).padStart(2, '0');
      }
    }
    updateCountdown();
    setInterval(updateCountdown, 1000);

    // Lightbox
    const lightbox = document.getElementById('invLightbox');
    const lightboxImg = document.getElementById('invLightboxImg');
    document.querySelectorAll('#invGalleryGrid img').forEach((img) => {
      img.addEventListener('click', () => {
        lightboxImg.src = img.src;
        lightbox.classList.add('is-open');
      });
    });
    if (lightbox) {
      lightbox.addEventListener('click', () => lightbox.classList.remove('is-open'));
    }

    // Copy CLABE
    const copyClabeBtn = document.getElementById('copyClabeBtn');
    if (copyClabeBtn) {
      copyClabeBtn.addEventListener('click', () => {
        navigator.clipboard && navigator.clipboard.writeText(cfg.clabe || '');
        copyClabeBtn.textContent = '✓ ¡Copiada!';
        setTimeout(() => { copyClabeBtn.textContent = 'Copiar CLABE'; }, 1800);
      });
    }

    // Functional Live RSVP Form Submission
    const rsvpForm = document.getElementById('tplRsvpForm');
    const statusBtns = document.querySelectorAll('.inv-status-btn');
    const guestsWrap = document.getElementById('guestsSelectWrap');
    const successBox = document.getElementById('rsvpSuccessBox');
    let selectedStatus = 'yes';

    statusBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        statusBtns.forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        selectedStatus = btn.dataset.status;
        if (guestsWrap) guestsWrap.style.display = selectedStatus === 'no' ? 'none' : 'block';
      });
    });

    if (rsvpForm) {
      rsvpForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('rsvpName').value.trim();
        const guests = selectedStatus === 'no' ? 0 : Number(document.getElementById('rsvpGuests').value) || 1;
        const message = document.getElementById('rsvpMsg').value.trim();

        if (window.EviaRSVP) {
          await window.EviaRSVP.submitRsvp(
            cfg.eventId,
            { name, status: selectedStatus, guests, message },
            cfg.sheetUrl || ''
          );
          // Also mirror demo submissions to 'demo-evia' so the main landing live widget updates immediately!
          if (cfg.eventId !== 'demo-evia' && !cfg.isCustomClientEvent) {
            await window.EviaRSVP.submitRsvp('demo-evia', { name, status: selectedStatus, guests, message });
          }
        }

        particles.burst();
        const waText = encodeURIComponent(
          `¡Hola! Confirmo para ${cfg.title}: ${name} (${selectedStatus === 'yes' ? `Sí asisto · ${guests} personas` : selectedStatus === 'maybe' ? 'Tal vez' : 'No podré asistir'})${message ? ` — "${message}"` : ''}`
        );
        const waHref = cfg.whatsappPhone
          ? `https://wa.me/${cfg.whatsappPhone.replace(/\D/g, '')}?text=${waText}`
          : `https://wa.me/?text=${waText}`;

        successBox.innerHTML = `
          ✓ ¡Gracias, ${name}! Tu confirmación se registró en vivo.<br />
          <a href="${waHref}" target="_blank" rel="noopener" style="display:inline-block;margin-top:8px;color:#15803d;text-decoration:underline;">
            Enviar copia por WhatsApp →
          </a>
        `;
        successBox.classList.add('is-shown');
        rsvpForm.reset();
      });
    }
  }

  window.addEventListener('DOMContentLoaded', mountInvitation);
})();
