/* ==========================================================================
   EVIA — Scroll Storytelling & Motion Engine
   GSAP 3 + ScrollTrigger + Lenis Smooth Scroll
   - Preserves all smooth animations & transitions
   - Fixed 3D envelope opening choreography (clean upward flap + zero CTA overlap)
   ========================================================================== */

(function () {
  'use strict';

  function initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function initMotion() {
    initIcons();

    const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    const hasLenis = typeof window.Lenis !== 'undefined';

    // 1. Lenis Ultra-Smooth Scroll synced with GSAP
    let lenis = null;
    if (hasLenis) {
      lenis = new window.Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.6
      });

      if (hasGSAP) {
        lenis.on('scroll', window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => lenis.raf(time * 1000));
        window.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    }

    // Smooth anchor navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          if (lenis) lenis.scrollTo(target, { offset: -54 });
          else target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    document.querySelectorAll('[data-chapter-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.chapterTarget);
        if (!target) return;
        if (lenis) lenis.scrollTo(target, { offset: -56 });
        else target.scrollIntoView({ behavior: 'smooth' });
      });
    });

    if (!hasGSAP) {
      if (window.FesteaAIStudio) window.FesteaAIStudio.playOnce();
      if (window.FesteaRSVP) window.FesteaRSVP.playOnce();
      return;
    }

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // 2. Hero Pinned Scroll Storytelling (Fixed Flap Physics & Clean Card Rise!)
    const heroPinStage = document.getElementById('heroPinStage');
    const heroHeader = document.getElementById('heroHeader');
    const heroEnvelope = document.getElementById('heroEnvelope');
    const envelopeFlap = document.getElementById('envelopeFlap');
    const envelopeSeal = document.getElementById('envelopeSeal');
    const envelopeCard = document.getElementById('envelopeCard');
    const heroPhone = document.getElementById('heroPhone');
    const phoneTrack = document.getElementById('phoneScrollTrack');
    const phoneCaptionWrap = document.getElementById('phoneStageCaption');
    const phoneCaptionText = document.getElementById('phoneCaptionText');
    const openHeroDemoBtn = document.getElementById('openHeroDemoBtn');
    const scrollHintText = document.getElementById('heroScrollHintText');
    const segmentFills = document.querySelectorAll('#heroScrollSegments .scroll-segment__fill');

    const stepCaptions = [
      'Así la reciben',
      'Con cada detalle',
      'Con todo lo de su evento',
      'Y confirman en un toque'
    ];
    let lastCaptionIdx = -1;

    if (heroPinStage && phoneTrack) {
      const getPhoneScrollDist = () => {
        const viewportH = heroPhone.querySelector('.phone-screen-viewport').clientHeight || 516;
        return Math.max(0, phoneTrack.scrollHeight - viewportH);
      };

      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroPinStage,
          start: 'top top',
          end: '+=3400',
          pin: true,
          scrub: 0.75,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            if (scrollHintText) {
              scrollHintText.textContent = p < 0.06 ? 'Baja para abrirla' : 'Sigue bajando';
            }
            if (openHeroDemoBtn) openHeroDemoBtn.classList.toggle('is-visible', p > 0.25);
            if (heroPhone) heroPhone.classList.toggle('is-interactive', p > 0.25);

            const phoneProgress = Math.max(0, Math.min(1, (p - 0.26) / 0.74));
            segmentFills.forEach((fill, idx) => {
              const segStart = idx * 0.25;
              const segVal = Math.max(0, Math.min(1, (phoneProgress - segStart) / 0.25));
              fill.style.transform = `scaleX(${segVal})`;
            });

            const captionIdx = Math.min(3, Math.floor(phoneProgress * 3.99));
            if (captionIdx !== lastCaptionIdx && phoneCaptionText) {
              lastCaptionIdx = captionIdx;
              phoneCaptionText.textContent = stepCaptions[captionIdx];
            }
          }
        }
      });

      // Stage A (0.00 -> 0.12): Header clears cleanly FIRST, seal lifts, flap swings cleanly UPWARD (^)
      heroTl
        .to(heroHeader, { y: -110, opacity: 0, duration: 0.10, ease: 'power2.in' }, 0.00)
        .to(envelopeSeal, { opacity: 0, scale: 0.55, y: -16, duration: 0.07, ease: 'power2.in' }, 0.01)
        .to(envelopeFlap, { rotateX: -176, duration: 0.13, ease: 'power2.inOut' }, 0.02)
        .set(envelopeFlap, { zIndex: 2 }, 0.09);

      // Stage B (0.11 -> 0.24): Invitation card glides smoothly up out of the masked envelope slot!
      heroTl
        .to(envelopeCard, { opacity: 1, y: -96, duration: 0.13, ease: 'power2.out' }, 0.11)
        .to(heroEnvelope, { y: 120, opacity: 0, scale: 0.9, duration: 0.11, ease: 'power2.in' }, 0.21);

      // Stage C (0.21 -> 0.30): iPhone shell + caption + CTA appear seamlessly
      heroTl
        .to(heroPhone, { opacity: 1, scale: 1, duration: 0.11, ease: 'power3.out' }, 0.21)
        .to(phoneCaptionWrap, { opacity: 1, y: 0, duration: 0.08, ease: 'power2.out' }, 0.24)
        .to(openHeroDemoBtn, { opacity: 1, y: 0, duration: 0.08, ease: 'power2.out' }, 0.25);

      // Stage D (0.30 -> 1.00): Scrub full invitation inside phone screen
      heroTl.to(
        phoneTrack,
        { y: () => -getPhoneScrollDist(), duration: 0.70, ease: 'none' },
        0.30
      );
    }

    // 3. Sticky 4-Chapter Sub-Navbar
    const mainNavbar = document.getElementById('mainNavbar');
    const chapterSubnav = document.getElementById('chapterSubnav');
    const chapterIds = ['cap-disenala', 'cap-armala', 'cap-compartela', 'cap-quien-viene'];
    const subnavBtns = document.querySelectorAll('.chapter-subnav__btn');

    if (chapterSubnav && mainNavbar) {
      ScrollTrigger.create({
        trigger: '#cap-disenala',
        start: 'top 90px',
        endTrigger: '#precios',
        end: 'top 100px',
        onEnter: () => { chapterSubnav.classList.add('is-visible'); mainNavbar.classList.add('is-hidden'); },
        onLeave: () => { chapterSubnav.classList.remove('is-visible'); mainNavbar.classList.remove('is-hidden'); },
        onEnterBack: () => { chapterSubnav.classList.add('is-visible'); mainNavbar.classList.add('is-hidden'); },
        onLeaveBack: () => { chapterSubnav.classList.remove('is-visible'); mainNavbar.classList.remove('is-hidden'); }
      });

      chapterIds.forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 42%',
          end: 'bottom 42%',
          onToggle: (self) => {
            if (self.isActive) {
              subnavBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.chapterTarget === id));
            }
          }
        });
      });
    }

    // 4. Trigger AI Designer Demo on Scroll Enter
    const aiStudioEl = document.getElementById('aiStudio');
    if (aiStudioEl && window.FesteaAIStudio) {
      ScrollTrigger.create({
        trigger: aiStudioEl,
        start: 'top 76%',
        once: true,
        onEnter: () => window.FesteaAIStudio.playOnce()
      });
    }

    // 5. Save the Date Scroll-Driven Sticky Phone Steps
    document.querySelectorAll('[data-std-step]').forEach((stepEl) => {
      const stepNum = Number(stepEl.dataset.stdStep);
      ScrollTrigger.create({
        trigger: stepEl,
        start: 'top 58%',
        end: 'bottom 42%',
        onEnter: () => window.FesteaSTD && window.FesteaSTD.setStep(stepNum),
        onEnterBack: () => window.FesteaSTD && window.FesteaSTD.setStep(stepNum)
      });
    });

    // 6. Entrance Animations across sections
    gsap.from('.stat-item', {
      y: 22, opacity: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out',
      scrollTrigger: { trigger: '.stats-section', start: 'top 86%', once: true }
    });
    gsap.from('.bento-card', {
      y: 26, opacity: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '#cap-armala', start: 'top 74%', once: true }
    });
    gsap.from('#waContactsList .wa-contact-row', {
      x: -20, opacity: 0, duration: 0.55, stagger: 0.1, ease: 'power2.out',
      scrollTrigger: { trigger: '#waContactsList', start: 'top 82%', once: true }
    });
    gsap.from('.price-card', {
      y: 30, opacity: 0, duration: 0.75, stagger: 0.12, ease: 'power3.out',
      scrollTrigger: { trigger: '.pricing-grid', start: 'top 82%', once: true }
    });
    gsap.from('.bottom-cta-banner', {
      y: 24, scale: 0.97, opacity: 0, duration: 0.8, ease: 'power3.out',
      scrollTrigger: { trigger: '.bottom-cta-banner', start: 'top 86%', once: true }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(initMotion, 60);
  });
})();
