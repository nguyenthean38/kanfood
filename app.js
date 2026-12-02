/* Khôi An Nguyên Food – landing page (JS thuần, không cần thư viện) */
(function () {
  'use strict';
  var EMAIL = 'baogia@khoiannguyen.vn'; // nơi nhận yêu cầu báo giá

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var main = $('#fp'), head = $('#hd'), dots = $('#dots');
  var secs = $$('.sec', main);
  var links = $$('.dots a, .hd-nav a[href^="#"]');
  var cur = 0, locked = false, ready = false;
  var menu = $('#menu'), mBtn = $('.hd-menu'), box = $('#search');

  /* ---------- Màn mở đầu ---------- */
  var intro = $('#intro'), closed = false;
  function endIntro() {
    if (closed) return;
    closed = true;
    intro.classList.add('done');
    ready = true;
    root.classList.add('opened');
    document.body.classList.add('ready');
    setActive(cur);
    setTimeout(function () { intro.classList.add('gone'); }, calm ? 0 : 1400);
  }
  var t0 = Date.now(), MIN = calm ? 200 : 2500;
  function whenLoaded() { setTimeout(endIntro, Math.max(0, MIN - (Date.now() - t0))); }
  if (document.readyState === 'complete') whenLoaded();
  else addEventListener('load', whenLoaded);
  setTimeout(endIntro, 5500);              // mạng chậm cũng không chờ quá lâu
  intro.addEventListener('click', endIntro);
  addEventListener('keydown', function (e) { if (!closed && e.key === 'Escape') endIntro(); });

  /* ---------- Đánh dấu màn đang xem ---------- */
  function paint(i) {
    var s = secs[i], mode = s.dataset.head || '';
    head.classList.toggle('clear', mode === 'clear');
    head.classList.toggle('line', mode === 'line');
    dots.classList.toggle('on-hero', i === 0);
    dots.classList.toggle('on-dark', i === secs.length - 1);
    links.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + s.id;
      a.classList.toggle('is-on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  function setActive(i) {
    if (!ready) return;
    secs.forEach(function (s, k) {
      if (k === i) { if (!s.classList.contains('is-active')) { s.classList.add('is-active'); countUp(s); } }
      else if (isFp()) s.classList.remove('is-active');
    });
  }

  /* ---------- Cuộn từng màn (máy tính) ---------- */
  var mq = matchMedia('(min-width:1025px) and (min-height:520px)');
  function isFp() { return root.classList.contains('fp'); }

  function place(anim) {
    if (!anim) main.style.transition = 'none';
    main.style.transform = 'translate3d(0,' + -cur * window.innerHeight + 'px,0)';
    if (!anim) { void main.offsetHeight; main.style.transition = ''; }
  }
  function go(i, opt) {
    opt = opt || {};
    i = Math.max(0, Math.min(secs.length - 1, i));
    if (!isFp()) { secs[i].scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); return; }
    if (i === cur && !opt.force) return;
    cur = i;
    locked = true;
    place(!opt.instant);
    paint(i);
    setActive(i);
    if (!opt.silent) try { history.replaceState(null, '', i ? '#' + secs[i].id : location.pathname + location.search); } catch (e) { /* mở bằng file:// */ }
    setTimeout(function () { locked = false; }, calm ? 60 : 980);
  }

  var lastT = 0, lastD = 0, lastMove = 0;
  addEventListener('wheel', function (e) {
    if (!isFp() || e.ctrlKey || overlayOpen()) return;
    e.preventDefault();
    var now = performance.now(), d = Math.abs(e.deltaY);
    // lọc quán tính của touchpad: chỉ nhận cú cuộn mới hoặc cú cuộn mạnh lên
    var fresh = now - lastT > 160 || d > lastD * 1.5 || (d >= lastD && d > 40 && now - lastMove > 1100);
    lastT = now; lastD = d;
    if (locked || !ready || !fresh || d < 4) return;
    lastMove = now;
    go(cur + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  addEventListener('keydown', function (e) {
    if (!isFp() || overlayOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target, tag = t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    var k = e.key, to = null;
    if (k === 'ArrowDown' || k === 'PageDown') to = cur + 1;
    else if (k === 'ArrowUp' || k === 'PageUp') to = cur - 1;
    else if (k === 'Home') to = 0;
    else if (k === 'End') to = secs.length - 1;
    else if (k === ' ' && tag !== 'BUTTON' && tag !== 'A') to = cur + (e.shiftKey ? -1 : 1);
    if (to === null) return;
    e.preventDefault();
    if (!locked && ready) go(to);
  });

  var ty = null, tx = 0;
  main.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true });
  main.addEventListener('touchend', function (e) {
    if (!isFp() || ty === null || locked || !ready) return;
    var dy = ty - e.changedTouches[0].clientY, dx = tx - e.changedTouches[0].clientX;
    ty = null;
    if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx)) go(cur + (dy > 0 ? 1 : -1));
  }, { passive: true });

  // bấm Tab sang phần tử ở màn khác thì chuyển màn theo
  main.addEventListener('focusin', function (e) {
    if (!isFp()) return;
    var i = secs.indexOf(e.target.closest('.sec'));
    window.scrollTo(0, 0); document.body.scrollTop = 0;
    secs.forEach(function (s) { s.scrollTop = 0; });
    if (i > -1 && i !== cur) go(i);
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var i = secs.findIndex(function (s) { return '#' + s.id === a.getAttribute('href'); });
    if (i < 0) return;
    e.preventDefault();
    closeMenu();
    if (!closed) endIntro();
    go(i);
  });
  addEventListener('hashchange', function () {
    var i = secs.findIndex(function (s) { return '#' + s.id === location.hash; });
    if (i > -1 && isFp()) go(i, { silent: true });
  });

  function mode() {
    var want = mq.matches;
    if (want === isFp()) { if (want) place(false); return; }
    root.classList.toggle('fp', want);
    if (want) {
      window.scrollTo(0, 0);
      closeMenu();
      place(false); paint(cur); setActive(cur);
    } else {
      main.style.transform = '';
      var s = secs[cur];
      setTimeout(function () { window.scrollTo(0, cur ? s.offsetTop : 0); }, 0);
      paint(cur);
    }
  }
  var hashI = secs.findIndex(function (s) { return '#' + s.id === location.hash; });
  if (hashI > 0) cur = hashI;
  mode();
  paint(cur);
  mq.addEventListener('change', mode);
  addEventListener('resize', function () { if (isFp()) place(false); });

  // màn hình hẹp: cuộn tự nhiên
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (isFp() || !ready) return;
      if (en.isIntersecting && !en.target.classList.contains('is-active')) { en.target.classList.add('is-active'); countUp(en.target); }
    });
  }, { rootMargin: '0px 0px -18% 0px', threshold: 0.02 });
  secs.forEach(function (s) { io.observe(s); });
  function onScroll() {
    if (isFp() || mq.matches) return;
    var mid = window.scrollY + 60, i = 0;
    secs.forEach(function (s, k) { if (s.offsetTop <= mid) i = k; });
    if (i !== cur) { cur = i; paint(i); }
    if (ready) secs.forEach(function (s) {
      if (!s.classList.contains('is-active') && s.getBoundingClientRect().top < innerHeight * 0.82) { s.classList.add('is-active'); countUp(s); }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Đếm số ---------- */
  function countUp(sec) {
    if (calm) return;
    $$('[data-count]', sec).forEach(function (el) {
      var end = +el.dataset.count, st = null;
      function f(t) {
        if (st === null) st = t;
        var p = Math.min(1, (t - st) / 1700), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = v.toLocaleString('vi-VN');
        if (p < 1) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    });
  }

  /* ---------- Trình chiếu dùng chung ---------- */
  function slider(box, items, opt) {
    opt = opt || {};
    var i = 0, timer = null, hold = false;
    function show(n, user) {
      i = (n + items.length) % items.length;
      items.forEach(function (el, k) {
        el.classList.toggle('is-on', k === i);
        if (opt.hide) el.hidden = k !== i;
      });
      if (opt.on) opt.on(i, user);
      if (user) start();
    }
    function start() {
      clearInterval(timer);
      if (opt.auto && !calm) timer = setInterval(function () {
        var sec = box.closest('.sec');
        if (!hold && !document.hidden && sec.classList.contains('is-active')) show(i + 1);
      }, opt.auto);
    }
    var p = opt.prev && $(opt.prev, box), n = opt.next && $(opt.next, box);
    if (p) p.addEventListener('click', function () { show(i - 1, true); });
    if (n) n.addEventListener('click', function () { show(i + 1, true); });
    box.addEventListener('mouseenter', function () { hold = !!opt.pause; });
    box.addEventListener('mouseleave', function () { hold = false; });
    box.addEventListener('focusin', function () { hold = true; });
    box.addEventListener('focusout', function () { hold = false; });
    var sx = null, sy = 0;
    box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (sx === null || (opt.noSwipe && opt.noSwipe(e))) { sx = null; return; }
      var dx = sx - e.changedTouches[0].clientX, dy = sy - e.changedTouches[0].clientY;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(i + (dx > 0 ? 1 : -1), true);
    }, { passive: true });
    start();
    return { show: show, get: function () { return i; } };
  }

  // màn 1
  var hero = $('[data-slider=hero]');
  slider(hero, $$('.hslide', hero), { prev: '.h-prev', next: '.h-next', auto: 6000 });
  if (!calm && matchMedia('(hover:hover)').matches) {
    hero.addEventListener('mousemove', function (e) {
      hero.style.setProperty('--mx', ((e.clientX / innerWidth - 0.5) * -16).toFixed(1));
      hero.style.setProperty('--my', ((e.clientY / innerHeight - 0.5) * -10).toFixed(1));
    });
  }

  // màn 2: ảnh chuyển chậm
  var film = $('.film-in');
  slider(film, $$('img', film), { auto: 5200 });

  // màn 4: nhóm hàng
  var prod = $('[data-slider=prod]'), tabs = $$('.ptabs button', prod), panes = $$('.pslide', prod);
  var tabsBox = $('.ptabs', prod);
  panes.forEach(function (p) { p.hidden = false; });
  function syncTabs(i, user) {
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    panes.forEach(function (p, k) { p.setAttribute('aria-hidden', k !== i); });
    if (tabsBox.scrollWidth > tabsBox.clientWidth) {
      var t = tabs[i];
      tabsBox.scrollTo({ left: t.offsetLeft - (tabsBox.clientWidth - t.offsetWidth) / 2, behavior: calm || !user ? 'auto' : 'smooth' });
    }
  }
  var ps = slider(prod, panes, { prev: '.p-prev', next: '.p-next', on: syncTabs, noSwipe: function (e) { return !!e.target.closest('.ptabs'); } });
  syncTabs(0);
  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { ps.show(k, true); });
    t.addEventListener('keydown', function (e) {
      var to = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : null;
      if (to === null) return;
      e.preventDefault();
      to = (to + tabs.length) % tabs.length;
      ps.show(to, true); tabs[to].focus();
    });
  });

  // màn 6
  var nw = $('[data-slider=news]'), vc = $('[data-slider=voice]');
  slider(nw, $$('.npage', nw), { prev: '.p-prev', next: '.p-next' });
  slider(vc, $$('.vq', vc), { prev: '.p-prev', next: '.p-next', auto: 8000, pause: true });

  // màn 7: rê chuột đổi ảnh
  var photo = $('.pphoto'), pics = $$('.pimgs img'), bars = $$('.pbar');
  bars.forEach(function (b, k) {
    function pick() {
      bars.forEach(function (x, j) { x.classList.toggle('is-on', j === k); });
      pics.forEach(function (x, j) { x.classList.toggle('is-on', j === k); });
      photo.style.setProperty('--c', b.style.getPropertyValue('--c'));
      $('.pframe').style.rotate = (k % 2 ? -7 : 7) + 'deg';
    }
    b.addEventListener('mouseenter', pick);
    b.addEventListener('focus', pick);
  });

  /* ---------- Menu di động ---------- */
  function closeMenu() {
    if (menu.hidden) return;
    menu.hidden = true;
    mBtn.setAttribute('aria-expanded', 'false');
    $('use', mBtn).setAttribute('href', '#i-menu');
    document.body.style.overflow = '';
    paint(cur);
  }
  mBtn.addEventListener('click', function () {
    if (!menu.hidden) return closeMenu();
    menu.hidden = false;
    mBtn.setAttribute('aria-expanded', 'true');
    $('use', mBtn).setAttribute('href', '#i-close');
    head.classList.remove('clear', 'line');
    document.body.style.overflow = 'hidden';
  });

  /* ---------- Tìm sản phẩm ---------- */
  var inp = $('#s-in'), items = $$('#s-list li'), none = $('#s-none'), back = null;
  function plain(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); }
  items.forEach(function (li) { li.dataset.k = plain(li.textContent); });
  function overlayOpen() { return !box.hidden || !menu.hidden; }
  function openSearch() {
    back = document.activeElement;
    closeMenu();
    box.hidden = false;
    inp.value = ''; filter(); inp.focus();
  }
  function closeSearch() { if (box.hidden) return; box.hidden = true; if (back && back.focus) back.focus({ preventScroll: true }); }
  function filter() {
    var ws = plain(inp.value).split(/\s+/).filter(Boolean), n = 0;
    items.forEach(function (li) {
      var ok = ws.every(function (w) { return li.dataset.k.indexOf(w) > -1; });
      li.hidden = !ok; if (ok) n++;
    });
    none.hidden = n > 0;
  }
  inp.addEventListener('input', filter);
  $$('[data-search]').forEach(function (b) { b.addEventListener('click', openSearch); });
  $$('[data-close]', box).forEach(function (b) { b.addEventListener('click', closeSearch); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSearch(); closeMenu(); }
    if (e.key === 'Tab' && !box.hidden) {
      var f = $$('input,button:not([tabindex="-1"]),a', box).filter(function (x) { return x.offsetParent; });
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- Nhận báo giá: mở email soạn sẵn ---------- */
  $('#quote').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = $('#q-in'), v = f.value.trim(), msg = $('#q-msg');
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^(\+?84|0)\d{8,10}$/.test(v.replace(/[\s.\-()]/g, ''));
    f.setAttribute('aria-invalid', !ok);
    if (!ok) { msg.textContent = 'Bạn nhập giúp số điện thoại hoặc email hợp lệ nhé.'; f.focus({ preventScroll: true }); return; }
    msg.textContent = 'Đang mở email soạn sẵn. Nếu không thấy, gọi 090 398 81 02.';
    location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Yêu cầu báo giá') +
      '&body=' + encodeURIComponent('Chào Khôi An Nguyên,\n\nTôi muốn nhận báo giá sản phẩm.\nLiên hệ của tôi: ' + v + '\n');
  });
})();
