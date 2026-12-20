/* يلا روسي — طبقة التطبيق على الصفحة
   1) بيسجّل الـservice worker عشان الموقع يشتغل من غير نت.
   2) بيوري زرار التثبيت لما المتصفح يسمح.
   3) بيشغّل تحميل حزم الأوفلاين في صفحة /app.
*/
(function () {
  'use strict';

  var DISMISS_KEY = 'yr-install-dismissed';
  var deferredPrompt = null;

  /* ---------- تسجيل الـservice worker ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    });
  }

  /* ---------- زرار التثبيت ---------- */
  function makePill() {
    var el = document.createElement('div');
    el.className = 'yr-install';
    el.id = 'yr-install';
    el.innerHTML =
      '<span class="yr-install__text">ثبّت «يلا روسي» على الشاشة</span>' +
      '<button class="yr-install__go" type="button" id="yr-install-go">تثبيت</button>' +
      '<button class="yr-install__x" type="button" id="yr-install-x" aria-label="إخفاء">×</button>';
    document.body.appendChild(el);
    return el;
  }

  function dismissedRecently() {
    try {
      var t = parseInt(localStorage.getItem(DISMISS_KEY) || '0', 10);
      return t && (Date.now() - t) < 14 * 24 * 3600 * 1000;
    } catch (e) { return false; }
  }

  function showPill() {
    if (dismissedRecently()) return;
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return;
    if (document.getElementById('yr-install')) return;
    var el = makePill();
    el.classList.add('is-on');
    document.getElementById('yr-install-go').addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        el.classList.remove('is-on');
      });
    });
    document.getElementById('yr-install-x').addEventListener('click', function () {
      el.classList.remove('is-on');
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
    });
    var dock = document.getElementById('dock');
    if (dock && 'MutationObserver' in window) {
      new MutationObserver(function () {
        el.classList.toggle('is-hidden', dock.classList.contains('is-open'));
      }).observe(dock, { attributes: true, attributeFilter: ['class'] });
    }
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (document.readyState === 'complete') showPill();
    else window.addEventListener('load', showPill);
  });

  window.addEventListener('appinstalled', function () {
    var el = document.getElementById('yr-install');
    if (el) el.classList.remove('is-on');
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
  });

  /* ---------- تنبيه الأوفلاين ---------- */
  function toast(msg) {
    var el = document.getElementById('yr-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'yr-toast';
      el.id = 'yr-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('is-on'); }, 3200);
  }
  window.addEventListener('offline', function () { toast('إنت أوفلاين — الصفحات والصوت اللي حمّلتها شغالين'); });
  window.addEventListener('online', function () { toast('رجع النت'); });

  /* ---------- حزم الأوفلاين (صفحة /app) ---------- */
  var pending = null;

  function humanSize(n) {
    if (n < 1048576) return Math.max(1, Math.round(n / 1024)) + ' كيلو';
    return (n / 1048576).toFixed(1) + ' ميجا';
  }

  function swReady() {
    return navigator.serviceWorker.ready;
  }

  function ask(urls, type) {
    return swReady().then(function (reg) {
      var t = reg.active || reg.waiting || reg.installing;
      if (!t) throw new Error('no worker');
      return new Promise(function (resolve) {
        var ch = new MessageChannel();
        ch.port1.onmessage = function (ev) { resolve(ev.data); };
        t.postMessage({ type: type, urls: urls }, [ch.port2]);
      });
    });
  }

  function packUrls(pack) {
    var urls = [pack.url];
    for (var i = 0; i < pack.ids.length; i++) urls.push('/audio/' + pack.ids[i] + '.mp3');
    return urls;
  }

  function renderPacks() {
    var host = document.getElementById('yr-packs');
    if (!host) return;
    fetch('/data/packs.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (data) {
      host.innerHTML = '';
      data.packs.forEach(function (pack, idx) {
        var urls = packUrls(pack);
        var est = pack.ids.length * 24 * 1024;
        var card = document.createElement('div');
        card.className = 'yr-card yr-pack';
        card.innerHTML =
          '<div><p class="yr-pack__title">' + pack.title + '</p>' +
          '<p class="yr-pack__meta">' + pack.n + ' عبارة · حوالي ' + humanSize(est) + ' · <span class="yr-pack__state" data-state>لسه</span></p></div>' +
          '<button class="yr-btn" type="button" data-get>نزّل</button>' +
          '<div class="yr-bar" data-bar><i></i></div>';
        host.appendChild(card);

        var state = card.querySelector('[data-state]');
        var bar = card.querySelector('[data-bar]');
        var btn = card.querySelector('[data-get]');

        ask(urls, 'PACK_STATUS').then(function (m) {
          if (!m || m.type !== 'PACK_STATUS') return;
          if (m.have >= m.total) {
            state.textContent = 'محمّلة';
            card.classList.add('is-done');
            btn.textContent = 'محمّلة ✓';
            btn.disabled = true;
          } else if (m.have > 0) {
            state.textContent = m.have + ' من ' + m.total;
          }
        }).catch(function () {});

        btn.addEventListener('click', function () {
          btn.disabled = true;
          btn.textContent = 'بيحمّل…';
          bar.classList.add('is-on');
          var fill = bar.querySelector('i');
          pending = { card: card, state: state, btn: btn, bar: bar, fill: fill, total: urls.length };
          ask(urls, 'PACK').catch(function () {
            btn.disabled = false;
            btn.textContent = 'حاول تاني';
          });
        });
      });
    }).catch(function () {});
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (ev) {
      var d = ev.data || {};
      if (!pending) return;
      if (d.type === 'PACK_PROGRESS' && d.total === pending.total) {
        var pct = Math.round((d.done + d.failed) / d.total * 100);
        pending.fill.style.width = pct + '%';
        pending.state.textContent = (d.done + d.failed) + ' من ' + d.total;
      }
      if (d.type === 'PACK_DONE' && d.total === pending.total) {
        pending.fill.style.width = '100%';
        pending.card.classList.add('is-done');
        pending.btn.textContent = d.failed ? 'خلص، فيه ' + d.failed + ' فشلوا' : 'محمّلة ✓';
        pending.state.textContent = d.failed ? 'ناقصة' : 'محمّلة';
        setTimeout(function () { pending.bar.classList.remove('is-on'); }, 1500);
        pending = null;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderPacks);
  } else {
    renderPacks();
  }

  /* ---------- زرار التثبيت في صفحة /app ---------- */
  function wireAppPage() {
    var btn = document.getElementById('yr-install-btn');
    if (!btn) return;
    var isStandalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    var note = document.getElementById('yr-install-note');
    if (isStandalone) {
      btn.textContent = 'التطبيق مثبّت ✓';
      btn.disabled = true;
      if (note) note.textContent = 'إنت بتستخدم التطبيق دلوقتي.';
      return;
    }
    if (!deferredPrompt) {
      btn.disabled = true;
      btn.textContent = 'من قايمة المتصفح';
      if (note) note.textContent = 'متصفحك مش بيسمح بزرار تثبيت هنا. من قايمة المتصفح اختار «إضافة للشاشة الرئيسية».';
      return;
    }
    btn.disabled = false;
    btn.addEventListener('click', function () {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (r) {
        if (r && r.outcome === 'accepted') { btn.textContent = 'التطبيق مثبّت ✓'; btn.disabled = true; }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireAppPage);
  else wireAppPage();
})();
