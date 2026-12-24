(async () => {
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const post = (u, d) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d || {}) });
  let toastT; const toast = t => { $('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => $('toast').textContent = '', 4000); };

  // ---------- Signing in ----------
  async function signIn(code) {
    try {
      const r = await post('/api/login', { code });
      if (r.ok) return (await r.json()).name;
      $('err').textContent = r.status === 503 ? 'The book is not set up yet. Add BOOK_SECRET in Vercel, then redeploy.' : 'That code did not work. Check it and try again.';
    } catch { $('err').textContent = 'No connection. Check your internet and try again.'; }
    return null;
  }
  const key = /^#k=(.+)$/.exec(location.hash);
  if (key) history.replaceState(null, '', location.pathname);
  let name = key ? await signIn(decodeURIComponent(key[1])) : null;
  if (!name) try { const r = await fetch('/api/session'); if (r.ok) name = (await r.json()).name; } catch {}
  if (name) return start(name);
  $('gate').hidden = false;
  $('login').onsubmit = async e => {
    e.preventDefault(); $('err').textContent = '';
    const b = e.target.querySelector('button'); b.disabled = true;
    const n = await signIn($('code').value); b.disabled = false;
    if (n) { $('gate').hidden = true; start(n); }
  };

  // ---------- The book ----------
  async function start(name) {
    const book = await (await fetch('/book.json')).json(), N = book.pages;
    const label = i => i === 0 ? 'Cover' : i + ' / ' + (N - 1);
    $('reader').hidden = false; $('seek').max = N - 1;
    if (!document.fullscreenEnabled) $('full').hidden = true;

    // Each picture is stamped with the reader's name before it is shown.
    async function picture(i, full) {
      const r = await fetch(`/api/page?n=${i}${full ? '&full=1' : ''}`);
      if (r.status === 401) { location.reload(); throw 0; }
      if (!r.ok) throw new Error('page');
      const src = URL.createObjectURL(await r.blob()), im = new Image();
      try { im.src = src; await im.decode(); } finally { URL.revokeObjectURL(src); }
      const c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = im.naturalWidth; c.height = im.naturalHeight; g.drawImage(im, 0, 0);
      if (i > 0) {
        const s = c.width / 1440;
        g.save(); g.translate(c.width / 2, c.height / 2); g.rotate(-Math.PI / 6);
        g.font = `${34 * s}px Alegreya, sans-serif`; g.fillStyle = 'rgba(23,52,74,.07)'; g.textAlign = 'center';
        const step = Math.max(g.measureText(name).width + 260 * s, 620 * s);
        for (let y = -1300; y <= 1300; y += 430) for (let x = -3; x <= 3; x++) g.fillText(name, x * step + (y / 430 % 2 ? step / 2 : 0), y * s);
        g.restore();
      }
      const b = await new Promise(f => c.toBlob(f, 'image/jpeg', .92)); c.width = c.height = 0;
      return URL.createObjectURL(b);
    }

    // Tappable places: the contents links and the audio button.
    const audio = $('audio'); audio.src = '/api/audio';
    const mark = on => document.querySelectorAll('.snd').forEach(b => b.classList.toggle('on', on));
    audio.onplaying = () => mark(true); audio.onended = audio.onpause = () => mark(false);
    function spots(el, i) {
      for (const h of book.links[i] || []) {
        const b = document.createElement('button'); b.className = 'spot' + (h.audio ? ' snd' : ''); b.setAttribute('aria-label', h.label);
        const [x, y, w, t] = h.box; b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${t}%`;
        b.onclick = e => {
          e.stopPropagation();
          if (h.audio) { audio.currentTime = 0; audio.play().catch(() => toast('The sound could not play. Tap again.')); }
          else if (!$('view').hidden) show(h.to); else go(h.to);
        };
        el.append(b);
      }
    }

    let flip, at = 0, two = false, els = [];
    const urls = {}, busy = {};
    async function load(i) {
      if (i < 0 || i >= N || busy[i]) return;
      if (!urls[i]) {
        busy[i] = 1;
        try { urls[i] = await picture(i); } catch (e) { if (e) { toast('A page did not load. Check your internet.'); setTimeout(() => { if (Math.abs(i - at) < 3) load(i); }, 5000); } }
        delete busy[i];
      }
      const p = els[i]; if (!p || !urls[i] || p.classList.contains('ok')) return;
      const im = new Image(); im.alt = label(i).replace(/ \/.*/, '').replace(/^(\d)/, 'Page $1'); im.draggable = false; im.src = urls[i];
      p.firstChild.prepend(im); p.classList.add('ok');
    }
    async function near() {
      await Promise.all([load(at), load(at + 1)]);
      for (const d of [2, -1, 3, -2, 4]) load(at + d);
      for (const k in urls) if (Math.abs(k - at) > 9) {
        URL.revokeObjectURL(urls[k]); delete urls[k];
        const p = els[k]; p.classList.remove('ok'); p.querySelector('img')?.remove();
      }
    }
    function moved(i) {
      at = i; $('seek').value = i; $('num').textContent = label(i);
      $('prev').disabled = i === 0; $('next').disabled = i >= N - 1 || (two && i + 2 >= N && i > 0);
      // A closed book sits in the middle; an open one uses both halves.
      $('fit').style.transform = two && i === 0 ? 'translateX(-25%)' : two && i === N - 1 ? 'translateX(25%)' : '';
      try { localStorage.setItem('page', i); } catch {}
      near();
    }
    function build() {
      const W = $('stage').clientWidth, H = $('stage').clientHeight;
      if (!W || !H) return;
      const room = innerWidth > 760 ? 128 : 16, h = H - (H > 500 ? 32 : 12);
      const open = Math.min(W - room, h * 1.5); two = open >= 800;
      const w = Math.floor(two ? open : Math.min(W - room, h * .75, 798));
      if (flip) { try { flip.destroy(); } catch {} }
      const el = document.createElement('div'); $('fit').replaceChildren(el); $('fit').style.width = w + 'px';
      els = Array.from({ length: N }, (_, i) => {
        const p = document.createElement('div'); p.className = 'page'; p.dataset.i = i; if (i === 0 || i === N - 1) p.dataset.density = 'hard';
        const d = document.createElement('div'); d.className = 'in'; d.onclick = () => { if (!swiped) show(i); }; p.append(d); spots(d, i); el.append(p); return p;
      });
      flip = new St.PageFlip(el, { width: 600, height: 800, size: 'stretch', minWidth: two ? 200 : Math.floor(w * .6), maxWidth: 1400, minHeight: 100, maxHeight: 1900, showCover: true, usePortrait: true, startPage: at, useMouseEvents: false, flippingTime: 750, maxShadowOpacity: .35, mobileScrollSupport: true });
      flip.loadFromHTML(els);
      flip.on('flip', e => moved(e.data));
      moved(flip.getCurrentPageIndex());
    }
    const settled = () => flip.getState() === 'read';
    function next() { if (!settled() || $('next').disabled) return; calm ? flip.turnToNextPage() : flip.flipNext(); ahead(1); }
    function prev() { if (!settled() || $('prev').disabled) return; calm ? flip.turnToPrevPage() : flip.flipPrev(); ahead(-1); }
    // Start moving the cover at the same time as the page turns.
    function ahead(d) { if (two && at === 0 && d > 0) $('fit').style.transform = ''; if (two && d < 0 && at <= 2) $('fit').style.transform = 'translateX(-25%)'; }
    function go(i) { i = Math.max(0, Math.min(N - 1, i)); flip.turnToPage(i); moved(flip.getCurrentPageIndex()); }

    let sx = null, sy, swiped = false;
    $('stage').addEventListener('pointerdown', e => { sx = e.isPrimary ? e.clientX : null; sy = e.clientY; swiped = false; });
    addEventListener('pointerup', e => {
      if (sx === null || !$('view').hidden) return;
      const d = e.clientX - sx, v = e.clientY - sy; sx = null;
      if (Math.abs(d) > 40 && Math.abs(d) > Math.abs(v)) { swiped = true; d < 0 ? next() : prev(); }
      else if (Math.abs(v) > 40) swiped = true;
    });
    $('prev').onclick = prev; $('next').onclick = next; $('toc').onclick = () => go(1);
    $('seek').oninput = e => $('num').textContent = label(+e.target.value);
    $('seek').onchange = e => go(+e.target.value);
    $('open').onclick = () => show(at);
    $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
    $('out').onclick = async () => { if (await post('/api/logout').then(r => r.ok, () => false)) location.reload(); else toast('No connection. Try again.'); };

    // ---------- Full page, with zoom ----------
    let vi = 0, zoom = 1, base = 0, vurl = null, back = null;
    const pan = $('pan'), sheet = $('sheet');
    const measure = () => { const w = pan.clientWidth, h = innerHeight - 70; return innerWidth > innerHeight ? Math.min(w - 24, 1000) : Math.min(w, h * .75); };
    function setZoom(z, cx = pan.clientWidth / 2, cy = pan.clientHeight / 2) {
      z = Math.max(innerWidth > innerHeight ? .5 : 1, Math.min(4, z));
      const a = sheet.getBoundingClientRect(), fx = (cx - a.left) / a.width, fy = (cy - a.top) / a.height;
      zoom = z; sheet.style.width = base * z + 'px';
      const b = sheet.getBoundingClientRect(); pan.scrollLeft += b.left + fx * b.width - cx; pan.scrollTop += b.top + fy * b.height - cy;
      $('minus').disabled = z <= (innerWidth > innerHeight ? .5 : 1); $('plus').disabled = z >= 4;
    }
    async function show(i) {
      if (i < 0 || i >= N) return;
      if ($('view').hidden) { back = document.activeElement; $('view').hidden = false; $('reader').inert = true; $('close').focus({ preventScroll: true }); }
      vi = i; $('vnum').textContent = label(i); $('vprev').disabled = i === 0; $('vnext').disabled = i === N - 1;
      sheet.className = ''; sheet.replaceChildren(); base = measure(); sheet.style.width = base + 'px'; setZoom(1); pan.scrollTo(0, 0);
      const im = new Image(); im.alt = i ? 'Page ' + i : 'Cover'; im.draggable = false;
      if (urls[i]) { im.src = urls[i]; sheet.append(im); sheet.className = 'ok'; }
      spots(sheet, i);
      try {
        const u = await picture(i, true);
        if (vi !== i || $('view').hidden) return URL.revokeObjectURL(u);
        im.src = u; await im.decode().catch(() => {}); if (!im.isConnected) sheet.prepend(im); sheet.className = 'ok';
        if (vurl) URL.revokeObjectURL(vurl); vurl = u;
      } catch (e) { if (e && !urls[i]) toast('The page did not load. Check your internet.'); }
    }
    function hide() {
      $('view').hidden = true; $('reader').inert = false; sheet.replaceChildren();
      if (vurl) { URL.revokeObjectURL(vurl); vurl = null; }
      if (vi !== at && !(two && at > 0 && vi === at + 1)) go(vi);
      back?.focus?.({ preventScroll: true });
    }
    $('close').onclick = hide; $('vprev').onclick = () => show(vi - 1); $('vnext').onclick = () => show(vi + 1);
    $('plus').onclick = () => setZoom(zoom * 1.35); $('minus').onclick = () => setZoom(zoom / 1.35);
    pan.ondblclick = e => { if (!e.target.closest('.spot')) setZoom(zoom > 1.05 ? 1 : 2, e.clientX, e.clientY); };
    let pinch = null, tx = null, ty = 0;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    pan.addEventListener('touchstart', e => {
      if (e.touches.length === 2) { pinch = { d: dist(e.touches), z: zoom }; tx = null; }
      else if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }
    }, { passive: true });
    pan.addEventListener('touchmove', e => {
      if (e.touches.length !== 2 || !pinch) return; e.preventDefault();
      const [a, b] = e.touches; setZoom(pinch.z * dist(e.touches) / pinch.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
    }, { passive: false });
    pan.addEventListener('touchend', e => {
      if (pinch) { if (!e.touches.length) pinch = null; return; }
      if (tx === null || zoom > 1.05) return;
      const t = e.changedTouches[0], d = t.clientX - tx; tx = null;
      if (Math.abs(d) > 60 && Math.abs(d) > 1.5 * Math.abs(t.clientY - ty)) show(vi + (d < 0 ? 1 : -1));
    });
    pan.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY / 200), e.clientX, e.clientY); } }, { passive: false });

    addEventListener('keydown', e => {
      const v = !$('view').hidden;
      if (e.key === 'Escape' && v) return hide();
      if (e.target === $('seek')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') v ? show(vi + 1) : next();
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') v ? show(vi - 1) : prev();
      if (v && (e.key === '+' || e.key === '=')) $('plus').click();
      if (v && e.key === '-') $('minus').click();
    });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('dragstart', e => e.preventDefault());

    try { at = Math.max(0, Math.min(N - 1, +localStorage.getItem('page') || 0)); } catch {}
    try { await document.fonts.load('30px Alegreya'); } catch {}
    build();
    let rt, size = innerWidth + 'x' + innerHeight;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => {
      const s = innerWidth + 'x' + innerHeight; if (s === size) return; size = s; build();
      if (!$('view').hidden) { const z = zoom; base = measure(); setZoom(z); }
    }, 250); });
  }
})();
