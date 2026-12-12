/* Midzone demo kit: languages (EN / BM / 中文) and shared scroll-effect helpers.
   Needs vendor/gsap.min.js + vendor/ScrollTrigger.min.js loaded first (optional: without them the page is static).
   Same file in every Midzone main demo. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FX = !!(window.gsap && window.ScrollTrigger) && !reduce;
  root.classList.add(FX ? 'fx' : (reduce ? 'reduce' : 'no-fx'));
  if (FX) gsap.registerPlugin(ScrollTrigger);
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  // ---------- languages: elements carry data-en / data-ms / data-zh; buttons .lang button[data-l] ----------
  function i18n(opts) {
    const key = opts.key || 'mzLang';
    let lang = 'en';
    try { lang = localStorage.getItem(key) || ((navigator.language || '').startsWith('zh') ? 'zh' : (navigator.language || '').startsWith('ms') ? 'ms' : 'en'); } catch (e) {}
    if (!['en', 'ms', 'zh'].includes(lang)) lang = 'en';
    const api = {
      get lang() { return lang; },
      t(obj) { return obj == null ? '' : (typeof obj === 'string' ? obj : (obj[lang] ?? obj.en)); },
      render() {
        root.lang = lang === 'zh' ? 'zh' : lang;
        $$('[data-' + lang + ']').forEach(el => el.innerHTML = el.getAttribute('data-' + lang));
        $$('[data-ph-' + lang + ']').forEach(el => el.setAttribute('placeholder', el.getAttribute('data-ph-' + lang)));
        $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.l === lang));
        if (opts.onRender) opts.onRender(lang);
        $$('.kt').forEach(el => split(el, lang));
      },
      set(l) { lang = l; try { localStorage.setItem(key, l); } catch (e) {} api.render(); if (opts.onChange) opts.onChange(l); },
    };
    $$('.lang button').forEach(b => b.addEventListener('click', () => api.set(b.dataset.l)));
    return api;
  }

  // ---------- kinetic type: wrap words (characters for Chinese) ----------
  function split(el, lang) { // keeps <br> and inline tags (e.g. <span class="ital">), wraps the words inside them
    const words = text => {
      const parts = lang === 'zh' ? [...text].reduce((a, c) => { if (a.length && /[，。、！？；：,.!?;:」』）》%]/.test(c) && !/^\s+$/.test(a[a.length - 1])) a[a.length - 1] += c; else a.push(c); return a; }, []) : text.split(/(\s+)/);
      return parts.map(p => !p ? '' : /^\s+$/.test(p) ? p : `<span class="w"><span class="wi">${p.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join('');
    };
    const walk = node => [...node.childNodes].map(n => {
      if (n.nodeType === 3) return words(n.nodeValue);
      if (n.nodeType !== 1) return '';
      if (n.classList && n.classList.contains('w')) return walk(n.querySelector('.wi') || n); // already split once
      if (n.nodeName === 'BR') return '<br>';
      const c = n.cloneNode(false); c.innerHTML = walk(n); return c.outerHTML;
    }).join('');
    el.innerHTML = walk(el);
  }


  // ---------- particles: themed shapes drifting, rising or falling; shy of the pointer ----------
  // opts: count, colors[], shape('rect'|'dot'|'leaf'|'petal'|'coin'|'spark'|'bubble'|'steam'), dir('down'|'up'|'float'),
  //       speed, size[min,max], repel(bool), alpha, burstFrom([x,y] 0..1)
  function particles(canvas, opts) {
    const g = canvas.getContext('2d'), cols = opts.colors || ['#fff'];
    let W = 0, H = 0, parts = [], running = false;
    const mouse = { x: -999, y: -999 }, size = opts.size || [3, 8], sp = opts.speed || 1, dir = opts.dir || 'down';
    const resize = () => { const dpr = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const make = (burst) => {
      const s = rnd(size[0], size[1]);
      const p = { x: rnd(0, W), y: rnd(0, H), s, r: rnd(0, 6.28), vr: rnd(-.03, .03), c: cols[Math.random() * cols.length | 0], a: opts.alpha ?? 1, life: 1,
        vx: rnd(-.3, .3) * sp, vy: (dir === 'down' ? rnd(.2, .7) : dir === 'up' ? -rnd(.2, .7) : rnd(-.15, .15)) * sp, ph: rnd(0, 6.28) };
      if (burst) { const o = opts.burstFrom || [.5, .7]; const a = -Math.PI / 2 + rnd(-1.2, 1.2), v = rnd(4, 11);
        Object.assign(p, { x: o[0] * W + rnd(-60, 60), y: o[1] * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v, burst: true }); }
      return p;
    };
    const shapes = {
      rect(p) { g.beginPath(); g.roundRect ? g.roundRect(-p.s, -p.s * .28, p.s * 2, p.s * .56, p.s * .28) : g.rect(-p.s, -p.s * .28, p.s * 2, p.s * .56); g.fill(); },
      dot(p) { g.beginPath(); g.arc(0, 0, p.s / 2, 0, 6.28); g.fill(); },
      leaf(p) { g.beginPath(); g.moveTo(0, -p.s); g.quadraticCurveTo(p.s * .9, 0, 0, p.s); g.quadraticCurveTo(-p.s * .9, 0, 0, -p.s); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, -p.s * .8); g.lineTo(0, p.s * .8); g.stroke(); },
      petal(p) { g.beginPath(); g.ellipse(0, 0, p.s * .55, p.s, 0, 0, 6.28); g.fill(); },
      coin(p) { const sx = Math.abs(Math.cos(p.r * 2)); g.beginPath(); g.ellipse(0, 0, p.s * sx + .5, p.s, 0, 0, 6.28); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, (p.s * .7) * sx + .3, p.s * .7, 0, 0, 6.28); g.stroke(); },
      spark(p) { g.strokeStyle = p.c; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-p.vx * 2, -p.vy * 2); g.lineTo(0, 0); g.stroke(); },
      bubble(p) { g.strokeStyle = p.c; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, p.s, 0, 6.28); g.stroke();
        g.globalAlpha *= .5; g.beginPath(); g.arc(-p.s * .35, -p.s * .35, p.s * .22, 0, 6.28); g.fill(); },
      steam(p) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, p.s * 6); gr.addColorStop(0, p.c); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr;
        g.beginPath(); g.arc(0, 0, p.s * 6, 0, 6.28); g.fill(); },
    };
    const shape = shapes[opts.shape || 'dot'];
    resize(); addEventListener('resize', resize);
    for (let i = 0; i < (opts.count || 0); i++) parts.push(make(false));
    const host = canvas.parentElement;
    if (opts.repel !== false) {
      host.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top; });
      host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    }
    let t = 0;
    function draw() {
      t += .016; g.clearRect(0, 0, W, H);
      for (const p of parts) {
        if (!reduce) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 10000) { const f = (10000 - d2) / 10000; p.vx += dx / 80 * f; p.vy += dy / 80 * f; }
          if (p.burst) { p.vy += .25; p.vx *= .985; p.life -= .006; }
          else {
            p.vx = p.vx * .97 + Math.sin(t + p.ph) * .012 * sp;
            const base = dir === 'down' ? .35 : dir === 'up' ? -.35 : 0;
            p.vy = p.vy * .97 + base * .03 * sp + (dir === 'float' ? Math.cos(t * .8 + p.ph) * .01 : 0);
            if (opts.shape === 'steam') p.life = .5 + .5 * Math.sin(t * .6 + p.ph);
          }
          p.x += p.vx; p.y += p.vy; p.r += p.vr;
          if (!p.burst) {
            if (p.y > H + 30) p.y = -30; if (p.y < -30) p.y = H + 30;
            if (p.x < -30) p.x = W + 30; if (p.x > W + 30) p.x = -30;
          }
        }
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = p.a * Math.max(0, p.life); g.fillStyle = p.c; shape(p); g.restore();
      }
      parts = parts.filter(p => !p.burst || (p.y < H + 40 && p.life > 0));
      if (running && !reduce) requestAnimationFrame(draw);
    }
    new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !running) { running = true; requestAnimationFrame(draw); } else if (!v) running = false; }).observe(canvas);
    draw();
    return { burst(k) { if (reduce) return; for (let i = 0; i < k; i++) parts.push(make(true)); } };
  }

  // ---------- shape morph: a smooth blob (viewBox -100..100) ----------
  function blobPath(t, opts = {}) {
    const n = opts.points || 8, R = opts.r || 86, A = opts.amp || 7, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = R + A * Math.sin(t * 1.1 + i * 1.7) + A * .7 * Math.sin(t * .7 + i * 2.9); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return smooth(pts);
  }
  function smooth(pts) { // closed Catmull-Rom → Bézier
    const n = pts.length, f = v => v.toFixed(1); let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; }
    return d + 'Z';
  }
  function blob(pathEl, opts) { let t = Math.random() * 10; (function loop() { t += opts && opts.speed || .012; pathEl.setAttribute('d', blobPath(t, opts)); if (!reduce) requestAnimationFrame(loop); })(); }

  // ---------- liquid edge: wave in a 1440 x H viewBox, settles as p goes 0 → 1 ----------
  function wavePath(p, H = 90, waves = 3, amp = 30) {
    const A = amp * (1 - p) + 4, ph = p * Math.PI * 4, mid = H / 2; let d = `M0 ${H}V`;
    for (let x = 0; x <= 1440; x += 40) { const y = mid + A * Math.sin(x / 1440 * Math.PI * 2 * waves + ph) * (.6 + .4 * Math.sin(x / 300 + ph * .5)); d += (x ? `L${x} ` : '') + y.toFixed(1); }
    return d + `V${H}Z`;
  }
  function liquid(pathEl, trigger, opts = {}) {
    pathEl.setAttribute('d', wavePath(FX ? 0 : 1, opts.h, opts.waves, opts.amp));
    if (!FX) return;
    const s = { p: 0 };
    gsap.to(s, { p: 1, ease: 'none', onUpdate: () => pathEl.setAttribute('d', wavePath(s.p, opts.h, opts.waves, opts.amp)), scrollTrigger: { trigger, start: 'top bottom', end: 'bottom 25%', scrub: .4 } });
  }

  // ---------- horizontal scroll on vertical scroll ----------
  const hb = () => { const h = $('header'); return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0; };
  function horizontal(wrap, track, opts = {}) {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    return gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: wrap, start: () => 'top ' + hb() + 'px', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1, ...opts } });
  }

  // ---------- generic reveals ----------
  function reveals(sel = '.reveal') {
    $$(sel).forEach(el => gsap.from(el.children.length ? el.children : el, { y: 40, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: el, start: 'top 85%' } }));
  }
  function kinetic(sel, opts = {}) {
    return gsap.from(sel + ' .wi', { yPercent: 115, rotate: opts.rotate ?? 6, skewY: opts.skew || 0, duration: opts.duration || 1.05, ease: 'expo.out', stagger: opts.stagger || .07, delay: opts.delay || 0, scrollTrigger: opts.trigger ? { trigger: opts.trigger, start: opts.start || 'top 70%' } : undefined });
  }


  // ---------- dictionary translator for pages written in English (no data-* attributes needed) ----------
  // dict: { "English text": { ms: "...", zh: "..." } }, patterns: [[/regex/, (lang, m) => string]]
  // Text is matched after trimming and collapsing spaces. Anything not found stays in English.
  // Elements with class .kt are translated whole, then split for kinetic type.
  function dictI18n(opts) {
    const key = opts.key || 'mzLang', dict = opts.dict || {}, pats = opts.patterns || [];
    let lang = 'en';
    try { lang = localStorage.getItem(key) || ((navigator.language || '').startsWith('zh') ? 'zh' : (navigator.language || '').startsWith('ms') ? 'ms' : 'en'); } catch (e) {}
    if (!['en', 'ms', 'zh'].includes(lang)) lang = 'en';
    const norm = t => t.replace(/\s+/g, ' ').trim();
    const swap = t => (window.MZ_SWAP ? window.MZ_SWAP(t) : t);
    function tr(en) {
      if (lang === 'en' || !en) return swap(en);
      const d = dict[en]; if (d && d[lang] != null) return swap(d[lang]);
      for (const [re, fn] of pats) { const m = en.match(re); if (m) { const v = fn(lang, m, tr); if (v != null) return swap(v); } }
      return swap(en);
    }
    const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
    const skip = n => { const p = n.parentNode; return !p || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.nodeName) || (p.closest && p.closest('.kt,.mz-bar,[data-noi18n],[data-zh]')); };
    function doText(n) {
      if (skip(n)) return;
      if (n.__out === undefined || n.nodeValue !== n.__out) { // new or changed by the page: remember its English
        const v = n.nodeValue; if (!/[A-Za-z]/.test(v)) { n.__out = v; return; }
        n.__en = norm(v); n.__lead = v.match(/^\s*/)[0]; n.__trail = v.match(/\s*$/)[0];
      }
      if (n.__en == null) return;
      const out = n.__lead + tr(n.__en) + n.__trail; n.__out = out; if (n.nodeValue !== out) n.nodeValue = out;
    }
    function doEl(el) {
      if (el.closest && el.closest('[data-noi18n],.mz-bar')) return;
      if (el.dataset && el.dataset.zh != null) { // whole-element translation (markup allowed)
        if (el.__enh == null) el.__enh = el.innerHTML;
        const html = lang === 'en' ? el.__enh : (el.dataset[lang] ?? el.__enh); const out = window.MZ_SWAP ? window.MZ_SWAP(html) : html;
        if (el.__outh !== out || el.innerHTML !== out) { el.innerHTML = out; if (el.classList.contains('kt')) split(el, lang); } el.__outh = out; return;
      }
      el.__ena = el.__ena || {}; el.__outa = el.__outa || {};
      for (const a of ATTRS) { const v = el.getAttribute(a); if (v == null) continue;
        if (el.__outa[a] !== v) el.__ena[a] = norm(v);
        const out = tr(el.__ena[a]); el.__outa[a] = out; if (v !== out) el.setAttribute(a, out); }
      if (el.classList && el.classList.contains('kt')) {
        if (el.__out === undefined || el.textContent !== el.__out) el.__en = norm(el.textContent);
        const out = tr(el.__en); el.textContent = out; split(el, lang); el.__out = el.textContent;
      }
    }
    function walk(node) {
      if (node.nodeType === 3) return doText(node);
      if (node.nodeType !== 1) return;
      doEl(node);
      const tw = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n;
      while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n); }
    }
    const api = {
      get lang() { return lang; }, tr,
      refresh() { root.lang = lang === 'zh' ? 'zh' : lang; walk(document.body); $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.l === lang)); if (opts.onRender) opts.onRender(lang); },
      set(l) { lang = l; try { localStorage.setItem(key, l); } catch (e) {} api.refresh(); if (opts.onChange) opts.onChange(l); },
    };
    new MutationObserver(ms => { for (const m of ms) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { if (ATTRS.includes(m.attributeName)) doEl(m.target); }
      else m.addedNodes.forEach(walk);
    } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    $$('.lang button').forEach(b => b.addEventListener('click', () => api.set(b.dataset.l)));
    window.MZ_I18N = api;
    return api;
  }

  window.MZFX = { FX, reduce, $, $$, i18n, dictI18n, split, particles, blob, blobPath, smooth, wavePath, liquid, horizontal, reveals, kinetic, hb };
})();
