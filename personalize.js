/* Midzone Lifestyle · demo personaliser
   Open this demo with ?d=<demo code> and, for that visit only, the page shows one prospect's details
   (name, area, address, phone, logo) from the Midzone back office, with "SAMPLE" on every photo.
   Without ?d= the page is the normal main demo. Settings for each site: window.MZ_DEMO (in index.html). */
(function () {
  var C = window.MZ_DEMO || {}, qs = new URLSearchParams(location.search), code = qs.get('d');
  var root = document.documentElement;
  if (!code) { root.classList.remove('mz-wait'); return; }
  var me = qs.has('me');
  var css = document.createElement('style');
  css.textContent = '.mz-wm{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;z-index:3;overflow:hidden}' +
    '.mz-wm b{transform:rotate(-18deg);font:800 28px/1 Arial,Helvetica,sans-serif;letter-spacing:.18em;color:rgba(255,255,255,.88);text-shadow:0 1px 3px rgba(0,0,0,.55),0 0 14px rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.75);padding:.18em .35em .14em;border-radius:.2em;white-space:nowrap}' +
    '.mz-bar{background:#111827;color:#fff;font:500 13.5px/1.45 Inter,Arial,sans-serif;text-align:center;padding:9px 14px;position:relative;z-index:60}' +
    '.mz-bar b{color:#fcd34d}.mz-bar a{color:#fff;font-weight:700;text-decoration:underline;white-space:nowrap;margin-left:6px}' +
    '@media(max-width:700px){.mz-bar{font-size:12px;padding:7px 10px}.mz-bar .long{display:none}}.mz-bar.fixed{position:fixed;top:0;left:0;right:0;z-index:80}.mz-name{font-weight:800;white-space:nowrap}.mz-logo{max-height:58px;width:auto;object-fit:contain}';
  document.head.appendChild(css);
  var done = function () { root.classList.remove('mz-wait'); };
  setTimeout(done, 3500);

  var cacheKey = 'mzdemo:' + code, data = null;
  try { data = JSON.parse(sessionStorage.getItem(cacheKey) || 'null'); } catch (e) {}
  if (data) ready(data);
  else load([].concat(C.api), 0);
  // try each address in turn (short-link host first, then the back office), stop at the first that answers
  function load(apis, i) {
    if (i >= apis.length) return expired(true);
    fetch(apis[i] + '?s=' + encodeURIComponent(code) + (me ? '&me=1' : ''), { cache: 'no-store' })
      .then(function (r) { if (r.status === 404) return { gone: true }; return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.name) { try { sessionStorage.setItem(cacheKey, JSON.stringify(j)); } catch (e) {} ready(j); }
        else if (j && j.gone) expired(false);
        else load(apis, i + 1);
      })
      .catch(function () { load(apis, i + 1); });
  }

  function bar(html) {
    var el = document.createElement('div'); el.className = 'mz-bar' + (C.barFixed ? ' fixed' : ''); el.innerHTML = html;
    var at = C.barBefore ? document.querySelector(C.barBefore) : null;
    (at ? at.parentNode : document.body).insertBefore(el, at || document.body.firstChild);
    if (C.barFixed) { // sites with a fixed header: tell the page how tall the bar is (CSS var --mzbar)
      var setH = function () { root.style.setProperty('--mzbar', el.offsetHeight + 'px'); if (window.ScrollTrigger) window.ScrollTrigger.refresh(); };
      setH(); window.addEventListener('resize', setH);
    }
    if (C.hideBar) document.querySelectorAll(C.hideBar).forEach(function (x) { x.style.display = 'none'; });
  }
  function expired(unreachable) {
    if (unreachable && me) console.warn('Midzone demo: could not reach the demo details service. Check the go.midzone.lifestyle domain or the Access bypass for api/public.');
    bar((unreachable && me ? 'Preview for Sam: the demo details service could not be reached, so the standard demo is shown. ' : 'This sample link has expired. You are viewing Midzone Lifestyle\'s standard demo. ') + '<a target="_blank" rel="noopener" href="https://wa.me/601137500551">WhatsApp Sam</a>');
    done();
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function ready(D) {
    var name = D.name, area = D.area || '', wa = D.wa || '601137500551';
    var L = { EN: 'en', BM: 'ms', CN: 'zh' }[D.lang] || 'en';
    // 0. Their language first (a language switch re-renders the page text)
    if (C.langButtons) { var lb = document.querySelector(C.langButtons.replace('{l}', L)); if (lb) lb.click(); }
    // 1. Words: brand names -> their name, sample area -> their area (text, alt/title/aria-label and data-* language texts)
    var pairs = [];
    var wb = function (b) { return (/^\w/.test(b) ? '\\b' : '') + reEsc(b) + (/\w$/.test(b) ? '\\b' : ''); }; // \b only next to letters/digits (not next to Chinese)
    (C.brands || []).slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (b) { pairs.push([new RegExp(wb(b), 'g'), name]); });
    if (area) (C.areaWords || []).forEach(function (w) { pairs.push([new RegExp(wb(w), 'g'), area]); });
    // split on the replacement first, so running twice never doubles it ("Taman Cheras Jaya" stays as is)
    var rep1 = function (s, re, to) { return s.split(to).map(function (x) { return x.replace(re, to); }).join(to); };
    var swap = function (s) { pairs.forEach(function (p) { s = rep1(s, p[0], p[1]); }); return s; };
    var swapHtml = function (s) { pairs.forEach(function (p) { s = rep1(s, p[0], esc(p[1])); }); return s; };
    function walk(node) {
      var tw = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null), t, list = [];
      while ((t = tw.nextNode())) if (!/^(SCRIPT|STYLE)$/.test(t.parentNode.nodeName)) list.push(t);
      list.forEach(function (n) { var v = swap(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; });
      (node.querySelectorAll ? node.querySelectorAll('*') : []).forEach(function (el) {
        [].slice.call(el.attributes).forEach(function (a) {
          if (/^(alt|title|aria-label|placeholder|data-(en|ms|zh))$/.test(a.name)) { var v = a.name.indexOf('data-') === 0 ? swapHtml(a.value) : swap(a.value); if (v !== a.value) el.setAttribute(a.name, v); }
        });
      });
    }
    if (pairs.length) {
      document.title = swap(document.title);
      if (window.MZ_I18N && window.MZ_I18N.refresh && !window.MZ_I18N.render) { window.MZ_SWAP = swap; window.MZ_I18N.refresh(); } // dictionary-translated pages swap as they translate
      else walk(document.body);
    }

    // 2. Logo: their business name, written as the logo
    (C.logoImgs ? document.querySelectorAll(C.logoImgs) : []).forEach(function (img) {
      var s = document.createElement('span'); s.className = 'mz-name ' + (C.logoTextClass || ''); s.textContent = name; s.style.cssText = C.logoTextStyle || ''; img.replaceWith(s);
    });
    (C.logoText ? document.querySelectorAll(C.logoText) : []).forEach(function (el) {
      if (C.logoTextStyle) el.style.cssText += ';' + C.logoTextStyle;
      el.innerHTML = esc(name) + (area && name.toLowerCase().indexOf(area.toLowerCase()) < 0 ? '<small>' + esc(area) + '</small>' : '');
    });
    // 3. Address, phone, map
    var q = encodeURIComponent(name + ' ' + (D.address || area));
    if (C.address && D.address) document.querySelectorAll(C.address).forEach(function (el) { el.textContent = D.address; });
    if (C.phone && D.phone) document.querySelectorAll(C.phone).forEach(function (el) { el.textContent = D.phone; });
    if (D.phone) { var tel = '+6' + D.phone.replace(/\D/g, '').replace(/^6/, ''); document.querySelectorAll('a[href^="tel:"]').forEach(function (a) { a.href = 'tel:' + tel; }); }
    document.querySelectorAll('iframe[src*="maps.google"], iframe[src*="google.com/maps"]').forEach(function (f) { f.src = 'https://maps.google.com/maps?q=' + q + '&z=15&output=embed'; });
    document.querySelectorAll('a[href*="google.com/maps"]').forEach(function (a) { a.href = D.mapsUrl || 'https://www.google.com/maps/search/?api=1&query=' + q; });
    if (C.footerInfo) { var fi = document.querySelector(C.footerInfo); if (fi) fi.insertAdjacentHTML('beforeend', '<p style="margin-top:8px">' + esc(D.address || '') + (D.phone ? '<br>' + esc(D.phone) : '') + '</p>'); }
    (C.texts || []).forEach(function (t) { var el = document.querySelector(t[0]); if (el) el.innerHTML = t[1].replace(/\{name\}/g, esc(name)).replace(/\{area\}/g, esc(area || 'your area')).replace(/\{inArea\}/g, area ? ' in ' + esc(area) : ''); });

    // 4. WhatsApp: all buttons go to Midzone (the prospect is the one looking), message says which demo
    var tag = '[Demo ' + name + '] ';
    function fixWa(href) {
      var m = /^https:\/\/wa\.me\/\d*(\?text=)?(.*)$/.exec(href || ''); if (!m) return href;
      var text = m[2] ? decodeURIComponent(m[2]) : '';
      text = swap(text.replace(/^\[DEMO[^\]]*\]\s*/i, ''));
      return 'https://wa.me/' + wa + '?text=' + encodeURIComponent(tag + text);
    }
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href*="wa.me/"]'); if (a) a.href = fixWa(a.href); }, true);
    var wopen = window.open; window.open = function (u, n, f) { return wopen.call(window, /wa\.me\//.test(u || '') ? fixWa(u) : u, n, f); };

    // 5. Top bar
    var rating = D.rating && D.reviews >= 5 ? ' · ' + D.rating + '★ (' + D.reviews + ' Google reviews)' : '';
    bar('Sample website for <b>' + esc(name) + '</b><span class="long">' + esc(rating) + ' by Midzone Lifestyle. Photos &amp; prices are samples.</span> ' +
      '<a target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(tag + 'Hi Sam, I saw the sample website. I am interested.') + '">I want this →</a>');

    // 6. "SAMPLE" on every photo (also photos added later, e.g. after a language switch)
    function size(host, wm) { var w = host.getBoundingClientRect().width || 200; wm.firstChild.style.fontSize = Math.max(11, Math.min(64, w * 0.13)) + 'px'; }
    var ro = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { var wm = e.target.__mzwm; if (wm) size(e.target, wm); }); }) : null;
    function addWm(host, img) {
      if (host.__mzwm) return;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      var wm = document.createElement('span'); wm.className = 'mz-wm'; wm.innerHTML = '<b>SAMPLE</b>'; wm.setAttribute('aria-hidden', 'true');
      if (img) { // image shares its box with other content: cover just the image
        var place = function () { wm.style.inset = 'auto'; wm.style.left = img.offsetLeft + 'px'; wm.style.top = img.offsetTop + 'px'; wm.style.width = img.offsetWidth + 'px'; wm.style.height = img.offsetHeight + 'px'; size(img, wm); };
        place(); if (ro) new ResizeObserver(place).observe(img); window.addEventListener('resize', place);
      }
      host.appendChild(wm); host.__mzwm = wm; if (!img) { size(host, wm); if (ro) ro.observe(host); }
    }
    function markImg(img) {
      if (img.__mzdone || img.hasAttribute('data-mz-nowm') || img.closest('header .logo, .mz-bar' + (C.noWatermark ? ', ' + C.noWatermark : ''))) return;
      img.__mzdone = true;
      var p = img.parentElement; if (!p) return;
      if (p.children.length === 1 || p.nodeName === 'FIGURE') addWm(p); else addWm(p, img);
    }
    function markAll(scope) {
      (scope.querySelectorAll ? scope.querySelectorAll('img') : []).forEach(markImg);
      (C.bgPhotos ? document.querySelectorAll(C.bgPhotos) : []).forEach(function (el) { addWm(el); });
    }
    markAll(document);
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.nodeName === 'IMG') markImg(n); else { markAll(n); if (pairs.length && !window.MZ_SWAP) walk(n); } } }); }); })
      .observe(document.body, { childList: true, subtree: true });

    // 7. Language of the prospect (sites with a language switch)

    if (C.onReady) try { C.onReady(D, swap); } catch (e) {}
    if (window.ScrollTrigger) setTimeout(function () { window.ScrollTrigger.refresh(); }, 300);
    done();
  }
})();
