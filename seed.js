/* ============================================================
   SEED Media — interactions
   ============================================================ */

(() => {
  const $  = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(hover: none)').matches;

  /* ---------- PRELOADER ---------- */
  const preloader = $('#preloader');
  const plCount   = $('#plCount');
  const plBar     = $('.preloader-bar span');

  const runPreloader = () => new Promise(resolve => {
    if (reduced) {
      preloader?.classList.add('is-out');
      setTimeout(() => preloader?.remove(), 300);
      return resolve();
    }
    let n = 0;
    const total = 1200;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / total);
      n = Math.floor(t * 100);
      if (plCount) plCount.textContent = n;
      if (plBar)   plBar.style.width = n + '%';
      if (t < 1) requestAnimationFrame(step);
      else {
        setTimeout(() => {
          preloader.classList.add('is-out');
          setTimeout(() => { preloader.remove(); resolve(); }, 900);
        }, 220);
      }
    };
    requestAnimationFrame(step);
  });

  /* ---------- CURSOR ---------- */
  const cursor      = $('#cursor');
  const cursorLabel = $('#cursorLabel');

  const initCursor = () => {
    if (isTouch || !cursor) return;

    let tx = innerWidth / 2, ty = innerHeight / 2;
    let cx = tx, cy = ty;

    window.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; });
    window.addEventListener('mousedown', () => cursor.classList.add('is-click'));
    window.addEventListener('mouseup',   () => cursor.classList.remove('is-click'));

    const loop = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();

    // generic hover
    $$('[data-hover], a, button').forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
    });

    // label cursor (e.g. project items)
    $$('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => {
        cursor.classList.add('is-label');
        if (cursorLabel) cursorLabel.textContent = el.dataset.cursor || '';
      });
      el.addEventListener('mouseleave', () => {
        cursor.classList.remove('is-label');
        if (cursorLabel) cursorLabel.textContent = '';
      });
    });
  };

  /* ---------- MAGNETIC ---------- */
  const initMagnetic = () => {
    if (isTouch || reduced) return;
    $$('[data-magnetic]').forEach(el => {
      const strength = 18;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top  + r.height / 2);
        el.style.transform = `translate(${x / r.width * strength}px, ${y / r.height * strength}px)`;
        cursor?.classList.add('is-mag');
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = '';
        cursor?.classList.remove('is-mag');
      });
    });
  };

  /* ---------- REVEAL ON SCROLL ---------- */
  const initReveal = () => {
    const targets = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      targets.forEach(t => t.closest('h1,h2,h3,h4,h5,p,section,a,em,div')?.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          // walk up to the nearest "line" container
          const host = e.target.closest('.hl-line, .ctm-line, .intro-h, .sh-title, .ph-title, .wh-title, h1, h2, h3') || e.target.parentElement;
          host?.classList.add('is-in');
          // also mark this reveal directly
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.2 });
    targets.forEach(t => io.observe(t));

    // also mark parents up-front so single .reveal works
    // (we add .is-in to direct host via class on parent block)
    const styleFix = document.createElement('style');
    styleFix.textContent = `
      .reveal.is-in > span { transform: translateY(0) rotate(0) !important; }
    `;
    document.head.appendChild(styleFix);
  };

  /* ---------- NAV SCROLL STATE ---------- */
  const initNavScroll = () => {
    const nav = $('#nav');
    if (!nav) return;
    const onScroll = () => {
      nav.classList.toggle('is-scrolled', scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  };

  /* ---------- COUNT-UP ---------- */
  const initCounters = () => {
    const els = $$('[data-count]');
    if (!els.length || !('IntersectionObserver' in window)) {
      els.forEach(el => el.textContent = el.dataset.count);
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = parseInt(el.dataset.count, 10) || 0;
        const dur = 1400;
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.floor(eased * target);
          if (t < 1) requestAnimationFrame(tick);
          else el.textContent = target;
        };
        requestAnimationFrame(tick);
        io.unobserve(el);
      });
    }, { threshold: 0.4 });
    els.forEach(el => io.observe(el));
  };

  /* ---------- WORK PREVIEW (image follows cursor) ---------- */
  const initWorkPreviews = () => {
    if (isTouch) return;
    const items = $$('.work-item');
    items.forEach(item => {
      const preview = item.querySelector('.wi-preview');
      if (!preview) return;
      item.addEventListener('mouseenter', () => item.classList.add('is-active'));
      item.addEventListener('mouseleave', () => item.classList.remove('is-active'));
      item.addEventListener('mousemove', (e) => {
        // skew towards mouse
        const dx = (e.clientX - innerWidth/2) * 0.02;
        const dy = (e.clientY - innerHeight/2) * 0.02;
        preview.style.left = e.clientX + 'px';
        preview.style.top  = e.clientY + 'px';
        preview.style.transform =
          `translate(-50%, -50%) scale(1) rotate(${dx*0.4}deg)`;
      });
    });
  };

  /* ---------- LOCAL CLOCK ---------- */
  const initClock = () => {
    const el = $('#fgTime');
    if (!el) return;
    const fmt = () => {
      const d = new Date();
      const h = String(d.getHours()).padStart(2,'0');
      const m = String(d.getMinutes()).padStart(2,'0');
      const s = String(d.getSeconds()).padStart(2,'0');
      el.textContent = `${h}:${m}:${s}`;
    };
    fmt();
    setInterval(fmt, 1000);
  };

  /* ---------- PARALLAX (mega footer & marquees slow drift) ---------- */
  const initParallax = () => {
    if (reduced) return;
    const mega = $('.footer-mega');
    if (!mega) return;
    const onScroll = () => {
      const r = mega.getBoundingClientRect();
      const seen = (innerHeight - r.top) / (innerHeight + r.height);
      const k = Math.max(0, Math.min(1, seen));
      mega.style.transform = `translateY(${(1 - k) * 60}px)`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  };

  /* ---------- INIT ---------- */
  document.addEventListener('DOMContentLoaded', async () => {
    initCursor();
    initMagnetic();
    initNavScroll();
    initReveal();
    initCounters();
    initWorkPreviews();
    initClock();
    initParallax();

    await runPreloader();

    // kick off the hero reveal once preloader is gone
    document.querySelectorAll('.hero .hl-line, .hero h1').forEach(el => el.classList.add('is-in'));
  });
})();
