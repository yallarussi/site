/* يلا روسي — أداة النطق
   تكتب كلمة روسية بحروف روسية، أو بحروف عربية، أو بحروف لاتيني،
   وتطلعلك: النطق بالعربي، الحروف واحد واحد، والتسجيلات الحقيقية اللي فيها الكلمة.
   كل الحساب في المتصفح: مفيش سيرفر ولا خدمة مدفوعة.
*/
(function () {
  'use strict';

  /* ============ 1) النطق الروسي بالحرف العربي ============ */
  var CONS = {
    'б': 'ب', 'в': 'ڤ', 'г': 'گ', 'д': 'د', 'ж': 'ژ', 'з': 'ز',
    'к': 'ك', 'л': 'ل', 'м': 'م', 'н': 'ن', 'п': 'پ', 'р': 'ر',
    'с': 'س', 'т': 'ت', 'ф': 'ف', 'х': 'خ', 'ц': 'تس', 'ч': 'تش',
    'ш': 'ش', 'щ': 'شّ', 'й': 'ي'
  };
  var VOW = 'аеёиоуыэюя';
  var FATHA = '\u064E', DAMMA = '\u064F', KASRA = '\u0650', SUKUN = '\u0652';

  /* شكل الحركة بعد الحرف الساكن: حركة + حرف مد، زي ما الموقع مكتوب */
  var HARD = 'чшжщц';

  function vowelAfter(c, stressed, prevLetter) {
    if (c === 'а') return FATHA + 'ا';
    if (c === 'о') return (stressed ? DAMMA + 'و' : FATHA + 'ا');
    if (c === 'у') return DAMMA + 'و';
    if (c === 'ы' || c === 'и') return KASRA + 'ي';
    if (c === 'е') return (prevLetter && HARD.indexOf(prevLetter) >= 0) ? KASRA : KASRA + 'ي';
    if (c === 'э') return FATHA + 'ا';
    if (c === 'я') return 'يَا';
    if (c === 'ю') return 'يُو';
    if (c === 'ё') return (prevLetter && HARD.indexOf(prevLetter) >= 0) ? DAMMA + 'و' : 'يُو';
    return FATHA;
  }

  function vowelAlone(c) {
    if (c === 'а' || c === 'э') return 'أَ';
    if (c === 'о' || c === 'у') return 'أُو';
    if (c === 'и' || c === 'е' || c === 'ы') return 'إِي';
    if (c === 'я') return 'يَا';
    if (c === 'ю') return 'يُو';
    if (c === 'ё') return (prevLetter && HARD.indexOf(prevLetter) >= 0) ? DAMMA + 'و' : 'يُو';
    return 'أَ';
  }

  function cyrWord(w) {
    var lower = w.toLowerCase();
    var units = [];
    for (var i = 0; i < lower.length; i++) {
      var c = lower[i];
      if (CONS[c]) units.push({ t: 'c', s: CONS[c], i0: i });
      else if (VOW.indexOf(c) >= 0) units.push({ t: 'v', c: c, i: i });
      else if (c === 'ь' || c === 'ъ') units.push({ t: 's' });
      else units.push({ t: 'x', s: c });
    }
    var vowels = units.filter(function (u) { return u.t === 'v'; });
    var stressPos = vowels.length ? vowels[vowels.length - 1].i : -1;
    var out = '';
    for (var j = 0; j < units.length; j++) {
      var u = units[j];
      if (u.t === 'x') { out += u.s; continue; }
      if (u.t === 's') { continue; }
      if (u.t === 'c') {
        if (u.s === 'ي' && out.slice(-1) === 'ي') { continue; }
        var nx = units[j + 1];
        if (nx && nx.t === 'v') {
          out += u.s + vowelAfter(nx.c, nx.i === stressPos, lower[u.i0]);
          j++;
        } else {
          out += u.s + SUKUN;
        }
        continue;
      }
      var pv = units[j - 1];
      if (pv && pv.t === 'v') out += 'ي' + vowelAlone(u.c).replace(/^[أإ]/, '');
      else out += vowelAlone(u.c);
    }
    return out;
  }

  function cyr2ar(text) {
    return String(text).split(/(\s+)/).map(function (chunk) {
      if (/^\s+$/.test(chunk)) return chunk;
      return chunk.split(/([^\u0400-\u04FF]+)/).map(function (part) {
        return /[\u0400-\u04FF]/.test(part) ? cyrWord(part) : part;
      }).join('');
    }).join('');
  }

  /* ============ 2) من العربي/اللاتيني للروسي ============ */
  var AR2CY = {
    'ا': ['а', 'о'], 'أ': ['а'], 'إ': ['и'], 'آ': ['а'], 'ب': ['б'], 'ت': ['т'],
    'ث': ['с'], 'ج': ['г'], 'ح': ['х'], 'خ': ['х'], 'د': ['д'], 'ذ': ['з'],
    'ر': ['р'], 'ز': ['з'], 'س': ['с'], 'ش': ['ш'], 'ص': ['с'], 'ض': ['д'],
    'ط': ['т'], 'ظ': ['з'], 'ع': [''], 'غ': ['г'], 'ف': ['ف'], 'ق': ['к'],
    'ك': ['к'], 'ل': ['ل'], 'م': ['м'], 'ن': ['н'], 'ه': ['х'], 'و': ['у', 'о', 'в'],
    'ي': ['и', 'й'], 'ى': ['ы', 'и'], 'ة': [''], 'ء': [''], 'ئ': [''], 'ؤ': [''],
    'پ': ['п'], 'چ': ['ч'], 'ژ': ['ж'], 'گ': ['г'], 'ڤ': ['в']
  };
  var AR_DIAC = /[\u064B-\u0652\u0670\u0640]/g;

  var AR_DIGRAPHS = [
    ['تش', 'ч'], ['شّ', 'щ'], ['تس', 'ц'], ['يَا', 'я'], ['يا', 'я'],
    ['يُو', 'ю'], ['يو', 'ю'], ['پ', 'п'], ['ڤ', 'в'], ['ژ', 'ж'], ['گ', 'г']
  ];

  function ar2cyr(text, variant) {
    var clean = String(text).replace(AR_DIAC, '');
    var out = '';
    for (var i = 0; i < clean.length;) {
      var dig = null;
      for (var d = 0; d < AR_DIGRAPHS.length; d++) {
        if (clean.substr(i, AR_DIGRAPHS[d][0].length) === AR_DIGRAPHS[d][0]) { dig = AR_DIGRAPHS[d]; break; }
      }
      if (dig) { out += dig[1]; i += dig[0].length; continue; }
      var c = clean[i];
      if (AR2CY[c]) {
        var opts = AR2CY[c];
        out += opts[Math.min(variant, opts.length - 1)] || '';
      } else if (/\s/.test(c)) out += ' ';
      else if (/[a-z]/i.test(c)) out += c;
      i++;
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  var LAT = [
    ['shch', 'щ'], ['zh', 'ж'], ['kh', 'х'], ['ts', 'ц'], ['ch', 'ч'],
    ['sh', 'ш'], ['yu', 'ю'], ['ya', 'я'], ['yo', 'ё'], ['ye', 'е'],
    ['y', 'й'], ['a', 'а'], ['b', 'б'], ['v', 'в'], ['g', 'г'], ['d', 'д'],
    ['e', 'е'], ['z', 'з'], ['i', 'и'], ['k', 'к'], ['l', 'л'], ['m', 'м'],
    ['n', 'н'], ['o', 'о'], ['p', 'п'], ['r', 'р'], ['s', 'с'], ['t', 'т'],
    ['u', 'у'], ['f', 'ф'], ['h', 'х'], ['c', 'ц'], ['j', 'дж'], ['w', 'в'],
    ['x', 'кс'], ['q', 'к']
  ];
  function lat2cyr(text) {
    var s = String(text).toLowerCase();
    var out = '';
    for (var i = 0; i < s.length;) {
      var hit = null;
      for (var k = 0; k < LAT.length; k++) {
        if (s.substr(i, LAT[k][0].length) === LAT[k][0]) { hit = LAT[k]; break; }
      }
      if (hit) { out += hit[1]; i += hit[0].length; }
      else { out += s[i]; i++; }
    }
    return out;
  }

  /* ============ 3) الحالة ============ */
  var DATA = null, loading = null;
  var INDEX = null;
  var audioEl = new Audio();
  audioEl.preload = 'none';
  var ruVoice = null;

  function voicesReady() {
    if (!('speechSynthesis' in window)) return;
    var vs = window.speechSynthesis.getVoices() || [];
    for (var i = 0; i < vs.length; i++) {
      if (/^ru/i.test(vs[i].lang)) { ruVoice = vs[i]; return; }
    }
  }
  if ('speechSynthesis' in window) {
    voicesReady();
    window.speechSynthesis.onvoiceschanged = voicesReady;
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return false;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU';
    u.rate = 0.82;
    if (ruVoice) u.voice = ruVoice;
    try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); return true; }
    catch (e) { return false; }
  }

  function loadData() {
    if (DATA) return Promise.resolve(DATA);
    if (loading) return loading;
    loading = fetch('/data/phrases.json').then(function (r) { return r.json(); }).then(function (d) {
      DATA = d;
      buildIndex();
      return d;
    });
    return loading;
  }

  function norm(s) {
    return String(s).toLowerCase().replace(/[ё]/g, 'е').replace(/[^\u0400-\u04FF\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function buildIndex() {
    var idx = { words: {}, items: DATA.phrases };
    for (var i = 0; i < DATA.phrases.length; i++) {
      var ru = DATA.phrases[i][1];
      var tokens = norm(ru).split(' ');
      for (var j = 0; j < tokens.length; j++) {
        var w = tokens[j];
        if (w.length < 2) continue;
        if (!idx.words[w]) idx.words[w] = [];
        idx.words[w].push(i);
      }
    }
    INDEX = idx;
  }

  var LETTERS = {};
  function buildLetters() {
    if (!DATA || !DATA.letters) return;
    DATA.letters.forEach(function (L) {
      var up = (L.pair || '').trim().split(' ')[0].toUpperCase();
      if (up) LETTERS[up] = L;
    });
  }

  /* ============ 4) البحث ============ */
  function search(cyrList, arQuery) {
    var hits = [];
    var seen = {};
    (cyrList || []).forEach(function (cyrQuery) {
      var q = norm(cyrQuery);
      if (!q) return;
      var tokens = q.split(' ');
      var last = tokens[tokens.length - 1];
      if (!last) return;
      Object.keys(INDEX.words).forEach(function (w) {
        var score = -1;
        if (w === last) score = 100;
        else if (w.indexOf(last) === 0) score = 80;
        else if (last.length >= 3 && w.indexOf(last) > 0) score = 50;
        if (score < 0) return;
        INDEX.words[w].forEach(function (i) {
          if (seen[i]) { hits[seen[i] - 1].score = Math.max(hits[seen[i] - 1].score, score); return; }
          seen[i] = hits.length + 1;
          hits.push({ i: i, score: score });
        });
      });
    });
    if (arQuery) {
      var a = String(arQuery).replace(AR_DIAC, '').trim();
      if (a.length >= 2) {
        for (var i = 0; i < DATA.phrases.length; i++) {
          var p = DATA.phrases[i];
          var tr = (p[2] || '').replace(AR_DIAC, '');
          var mean = p[3] || '';
          var score2 = -1;
          if (tr && tr.indexOf(a) >= 0) score2 = 90;
          if (mean && mean.indexOf(a) >= 0) score2 = Math.max(score2, 70);
          if (score2 < 0) continue;
          if (seen[i]) { hits[seen[i] - 1].score = Math.max(hits[seen[i] - 1].score, score2); continue; }
          seen[i] = hits.length + 1;
          hits.push({ i: i, score: score2 });
        }
      }
    }
    hits.sort(function (x, y) {
      if (y.score !== x.score) return y.score - x.score;
      var a = DATA.phrases[x.i], b = DATA.phrases[y.i];
      return (b[2] ? 1 : 0) + (b[3] ? 1 : 0) - ((a[2] ? 1 : 0) + (a[3] ? 1 : 0));
    });
    var uniq = [], seenRu = {};
    for (var k = 0; k < hits.length; k++) {
      var key = norm(DATA.phrases[hits[k].i][1]);
      if (seenRu[key]) continue;
      seenRu[key] = 1;
      uniq.push(hits[k]);
      if (uniq.length >= 12) break;
    }
    return uniq;
  }

  /* ============ 5) الرسم ============ */
  var out = document.getElementById('out');
  var input = document.getElementById('q');
  var chips = document.getElementById('chips');

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function playSvg() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
  }

  function lettersHtml(word) {
    var chars = String(word).toUpperCase().replace(/[^А-ЯЁ]/g, '').split('');
    var seen = {};
    var html = '';
    chars.forEach(function (ch) {
      if (seen[ch]) return;
      seen[ch] = 1;
      var L = LETTERS[ch];
      if (!L) return;
      html += '<li class="yr-letter"><b>' + esc(ch) + '</b><span>' + esc(L.sound) + '</span>' +
        '<small>' + esc(L.word) + '</small></li>';
    });
    return html ? '<ul class="yr-letters">' + html + '</ul>' : '';
  }

  function hitsHtml(hits) {
    if (!hits.length) {
      return '<p class="yr-empty">مفيش عبارة محفوظة فيها الكلمة دي. جرّب كلمة تانية، أو اسمع النطق الآلي فوق.</p>';
    }
    var html = '<ul class="yr-hits">';
    hits.forEach(function (h) {
      var p = DATA.phrases[h.i];
      html += '<li class="yr-hit">' +
        '<button class="yr-play" type="button" data-audio="/audio/' + esc(p[0]) + '.mp3" aria-label="اسمع التسجيل">' + playSvg() + '</button>' +
        '<div><p class="yr-hit__ru">' + esc(p[1]) + '</p>' +
        (p[2] ? '<p class="yr-hit__tr">' + esc(p[2]) + '</p>' : '') +
        (p[3] ? '<p class="yr-hit__mean">' + esc(p[3]) + '</p>' : '') +
        (p[5] ? '<a class="yr-hit__link" href="' + esc(p[5]) + '">الصفحة كلها ←</a>' : '') +
        '</div></li>';
    });
    return html + '</ul>';
  }

  function render(raw) {
    var q = String(raw || '').trim();
    if (!q) { out.innerHTML = ''; return; }

    var isCyr = /[\u0400-\u04FF]/.test(q);
    var isAr = /[\u0600-\u06FF]/.test(q);
    var cyr = q, arQuery = '', note = '', variants = [];

    if (isCyr) {
      note = 'نطق تقريبي بالحرف العربي';
    } else if (isAr) {
      variants = [0, 1, 2].map(function (v) { return ar2cyr(q, v); }).filter(Boolean);
      cyr = variants[0] || '';
      arQuery = q;
      note = 'دي أقرب كتابة روسية لللي كتبته — والنتيجة تقريبية';
    } else {
      cyr = lat2cyr(q);
      note = 'قريت الحروف اللاتينية وحوّلتها روسي — النتيجة تقريبية';
    }

    var ar = cyr2ar(cyr);
    var html = '<div class="yr-card yr-card--soft">' +
      '<p class="yr-hero-word">' + esc(cyr) + '</p>' +
      '<p class="yr-hero-tr">' + esc(ar) + '</p>' +
      '<p class="yr-hero-note">' + esc(note) + '</p>' +
      '<div class="yr-say">' +
        '<button class="yr-btn yr-btn--primary" type="button" id="yr-tts">اسمع النطق</button>' +
      '</div>' +
      (ruVoice ? '' : '<p class="yr-hint">جهازك مفيهوش صوت روسي مثبّت، فالنطق الآلي ممكن يطلع غلط. التسجيلات تحت مضمونة.</p>') +
      (variants.length > 1 ? '<p class="yr-hint">احتمالات تانية: ' + variants.slice(1).map(function (v) { return '<span class="yr-mono">' + esc(v) + '</span>'; }).join(' · ') + '</p>' : '') +
      lettersHtml(cyr) +
      '</div>';

    var cyrList = isAr ? variants.concat([cyr]) : [cyr];
    var hits = search(cyrList, arQuery);
    html += '<h2>عبارات فيها الكلمة دي، بصوت حقيقي</h2>' + hitsHtml(hits);
    out.innerHTML = html;

    var tts = document.getElementById('yr-tts');
    if (tts) tts.addEventListener('click', function () {
      if (!speak(cyr)) tts.textContent = 'الصوت الآلي مش متاح';
    });
    Array.prototype.forEach.call(out.querySelectorAll('[data-audio]'), function (b) {
      b.addEventListener('click', function () {
        audioEl.src = b.getAttribute('data-audio');
        audioEl.play().catch(function () {});
      });
    });
  }

  /* ============ 6) التشغيل ============ */
  var SAMPLES = ['привет', 'спасибо', 'счёт', 'ключ', 'сколько', 'пожалуйста', 'здравствуйте', 'أنا آسف', 'номер'];

  function start() {
    if (!out || !input) return;
    loadData().then(function () { buildLetters(); render(input.value); }).catch(function () {
      out.innerHTML = '<p class="yr-empty">مش قادر أحمّل بيانات الأداة. جرّب تحدّث الصفحة.</p>';
    });
    if (chips) {
      chips.innerHTML = SAMPLES.map(function (s) { return '<button class="yr-chip" type="button">' + esc(s) + '</button>'; }).join('');
      Array.prototype.forEach.call(chips.querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () { input.value = b.textContent; input.focus(); render(input.value); });
      });
    }
    var t = null;
    input.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { render(input.value); }, 180);
    });
    var params = new URLSearchParams(location.search);
    var pre = params.get('q');
    if (pre) { input.value = pre; }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
