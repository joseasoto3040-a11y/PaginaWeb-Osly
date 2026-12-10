/* Osly · mejoras sobre main.js (no modifica el flujo del carrito).
   Todo lo editable por el negocio está en CONFIG. */
(function () {
  'use strict';

  // ---------- CONFIG (editar aquí) ----------
  var CONFIG = {
    tz: 'America/Bogota',   // la hora siempre es la de Colombia, no la del celular del cliente
    open: '16:30',          // hora de apertura (24 h)
    close: '23:00',         // hora de cierre (24 h)
    closedToday: false      // poner true los días que no abren (festivo, imprevisto)
  };

  // ---------- Horario: Abierto / Cerrado ----------
  function toMin(hhmm) { var a = hhmm.split(':'); return (+a[0]) * 60 + (+a[1]); }
  function label(hhmm) {
    var a = hhmm.split(':'), h = +a[0], h12 = h % 12 || 12;
    return h12 + (a[1] === '00' ? '' : ':' + a[1]) + (h >= 12 ? ' p. m.' : ' a. m.');
  }
  function minutesNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var h = 0, m = 0;
      parts.forEach(function (p) { if (p.type === 'hour') h = (+p.value) % 24; if (p.type === 'minute') m = +p.value; });
      return h * 60 + m;
    } catch (e) { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  }
  function updateStatus() {
    var n = minutesNow(), o = toMin(CONFIG.open), c = toMin(CONFIG.close);
    var inRange = o < c ? (n >= o && n < c) : (n >= o || n < c);
    var isOpen = !CONFIG.closedToday && inRange;
    var text;
    if (isOpen) text = 'Abierto ahora, cerramos a las ' + label(CONFIG.close);
    else if (CONFIG.closedToday) text = 'Hoy no abrimos. Te esperamos mañana desde las ' + label(CONFIG.open);
    else if (n < o) text = 'Cerrado ahora, abrimos hoy a las ' + label(CONFIG.open);
    else text = 'Cerrado ahora, abrimos mañana a las ' + label(CONFIG.open);

    document.querySelectorAll('[data-open-status]').forEach(function (el) {
      el.classList.toggle('is-open', isOpen);
      el.classList.toggle('is-closed', !isOpen);
      var t = el.querySelector('[data-open-status-text]'); if (t) t.textContent = text;
    });
    document.querySelectorAll('[data-closed-note]').forEach(function (el) { el.hidden = isOpen; });
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  // ---------- Buscador de la carta ----------
  var input = document.getElementById('menuSearch');
  var countEl = document.getElementById('menuSearchCount');
  var sections = [].slice.call(document.querySelectorAll('section#carta details.m'));
  var savedOpen = null;

  function norm(t) { return (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  sections.forEach(function (d) {
    var h3 = d.querySelector('summary h3');
    var cat = norm(h3 && h3.firstChild ? h3.firstChild.textContent : '');
    d.querySelectorAll('li').forEach(function (li) {
      var b = li.querySelector('.item-head b'), s = li.querySelector('.item-info small');
      li._hay = norm((b ? b.textContent : '') + ' ' + (s ? s.textContent : '') + ' ' + cat);
    });
  });

  function clearSearch() {
    document.querySelectorAll('.search-hide').forEach(function (el) { el.classList.remove('search-hide'); });
    sections.forEach(function (d, i) { d.classList.remove('is-searching'); if (savedOpen) d.open = savedOpen[i]; });
    savedOpen = null;
    if (countEl) countEl.textContent = '';
  }

  function runSearch() {
    var raw = input.value.trim(), q = norm(raw);
    if (!q) { clearSearch(); return; }
    if (!savedOpen) savedOpen = sections.map(function (d) { return d.open; });
    var tokens = q.split(/\s+/), total = 0;
    sections.forEach(function (d) {
      var hits = 0;
      d.querySelectorAll('li').forEach(function (li) {
        var ok = tokens.every(function (t) { return li._hay.indexOf(t) > -1; });
        li.classList.toggle('search-hide', !ok);
        if (ok) hits++;
      });
      d.querySelectorAll('h4').forEach(function (h) {
        var ul = h.nextElementSibling;
        var any = ul && ul.querySelector('li:not(.search-hide)');
        h.classList.toggle('search-hide', !any);
      });
      d.classList.add('is-searching');
      d.classList.toggle('search-hide', hits === 0);
      if (hits) d.open = true;
      total += hits;
    });
    if (countEl) {
      countEl.textContent = total
        ? total + (total === 1 ? ' plato encontrado' : ' platos encontrados')
        : 'No encontramos «' + raw + '». Prueba con otra palabra, por ejemplo «pollo» o «papa».';
    }
  }
  if (input) {
    input.addEventListener('input', runSearch);
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape' && input.value) { input.value = ''; runSearch(); } });
  }

  // ---------- Chip de categoría activo al hacer scroll ----------
  var bar = document.querySelector('.carta-chips');
  var chips = bar ? [].slice.call(bar.querySelectorAll('.k')) : [];
  var lastId = null, ticking = false;
  function spy() {
    ticking = false;
    var cur = null, best = -Infinity;
    sections.forEach(function (d) {
      if (d.classList.contains('search-hide')) return;
      var t = d.getBoundingClientRect().top;
      if (t <= 130 && t > best) { best = t; cur = d.id; }   // la sección más cercana a la línea (la cuadrícula tiene 2 columnas)
    });
    if (cur === lastId) return;
    lastId = cur;
    chips.forEach(function (c) {
      var on = cur && c.getAttribute('href') === '#' + cur;
      c.classList.toggle('is-active', !!on);
      if (on) {
        c.setAttribute('aria-current', 'true');
        bar.scrollTo({ left: c.offsetLeft - (bar.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' });
      } else c.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });

  // ---------- Foco accesible en modales ----------
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),textarea:not([disabled]),select:not([disabled])';
  ['customDishModal', 'cartModal', 'imageLightboxModal'].forEach(function (id) {
    var m = document.getElementById(id); if (!m) return;
    var last = null, was = false;
    new MutationObserver(function () {
      var on = m.classList.contains('is-active');
      if (on && !was) {
        last = document.activeElement;
        setTimeout(function () { var f = m.querySelector('button'); if (f) f.focus({ preventScroll: true }); }, 60);
      } else if (!on && was && last && document.contains(last) && last.focus) {
        last.focus({ preventScroll: true });
      }
      was = on;
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
    m.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = [].slice.call(m.querySelectorAll(FOCUSABLE)).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], end = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
      else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
    });
  });

  var back = document.getElementById('btnSuccessBack');
  if (back) back.addEventListener('click', function () {
    var x = document.getElementById('btnCloseCartModal'); if (x) x.click();
  });

  // ---------- Medición (opcional) ----------
  // No hace nada hasta que agregues Google Analytics (gtag) o Plausible en index.html.
  function track(name, params) {
    try {
      params = params || {};
      if (typeof window.gtag === 'function') window.gtag('event', name, params);
      if (typeof window.plausible === 'function') window.plausible(name, { props: params });
    } catch (e) { /* la medición nunca debe romper la página */ }
  }
  window.oslyTrack = track;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href*="wa.me"]');
    if (a) track('whatsapp_click', { lugar: a.closest('footer') ? 'footer' : (a.closest('header') ? 'hero' : 'otro') });
    if (e.target.closest('.btn-ordenar')) track('select_dish');
    if (e.target.closest('#btnNavCart, #floatingCartTrigger')) track('view_cart');
  });
  var dishForm = document.getElementById('customDishForm');
  if (dishForm) dishForm.addEventListener('submit', function () { track('add_to_cart'); });
  var success = document.getElementById('cartSuccessScreen');
  if (success) new MutationObserver(function () {
    if (success.style.display !== 'none') track('order_sent');
  }).observe(success, { attributes: true, attributeFilter: ['style'] });
})();
