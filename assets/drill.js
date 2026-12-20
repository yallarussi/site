/* ============================================================
   تدريب "اختبر نفسك": تسمع العبارة وتختار معناها من تلاتة.
   - بيقرا العبارات من الصفحة نفسها (li.phrase بـ data-ru و data-ar)
   - النتيجة في الذاكرة بس، مفيش تخزين ولا حساب
   ============================================================ */
(function () {
  "use strict";

  var L = window.YR_I18N || {};
  function t(k, d) { return (L[k] !== undefined ? L[k] : d); }
  var root = document.querySelector("[data-drill]");
  if (!root) return;

  var scoreEl = root.querySelector("[data-drill-score]");
  var startBtn = root.querySelector("[data-drill-start]");
  var stage = root.querySelector("[data-drill-stage]");
  var ROUND = 10;

  var pool = [];
  var list = document.querySelectorAll("li.phrase[data-ru][data-ar]");
  for (var i = 0; i < list.length; i++) {
    var li = list[i];
    var btn = li.querySelector("[data-audio]");
    if (!btn) continue;
    pool.push({
      ru: li.getAttribute("data-ru"),
      ar: li.getAttribute("data-ar"),
      tr: li.getAttribute("data-tr") || "",
      src: btn.getAttribute("data-audio")
    });
  }
  if (pool.length < 4) { startBtn.disabled = true; return; }

  var player = new Audio();
  player.preload = "none";
  var queue = [], qi = 0, right = 0, wrong = 0, answered = false, current = null;

  function an(n) {
    return L.digits === false ? String(n) : String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function setScore() {
    var done = right + wrong;
    if (!done) { scoreEl.textContent = t("notStarted", "لسه ما بدأتش"); return; }
    if (done >= ROUND) { scoreEl.textContent = t("finished", "خلصت: {0} من {1}").replace("{0}", an(right)).replace("{1}", an(ROUND)); return; }
    scoreEl.textContent = t("score", "صح {0} · غلط {1}").replace("{0}", an(right)).replace("{1}", an(wrong));
  }

  function buildQueue() {
    var idx = shuffle(pool.slice());
    queue = idx.slice(0, Math.min(ROUND, idx.length));
  }

  function play(src) {
    try { player.pause(); } catch (e) {}
    player.src = src;
    var p = player.play();
    if (p && p.catch) { p.catch(function () {}); }
  }

  function showQuestion() {
    answered = false;
    current = queue[qi];
    var others = shuffle(pool.filter(function (p) { return p.ar !== current.ar; })).slice(0, 2);
    var opts = shuffle([current].concat(others));

    var html = '<p class="drill__count">'+ t("q", "سؤال {0} من {1}").replace("{0}", an(qi + 1)).replace("{1}", an(queue.length)) + '</p>' +
      '<button class="drill__replay" type="button" data-replay>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>' +
      t("listen", "اسمع العبارة") + '</button>' +
      '<div class="drill__opts" role="group" aria-label="' + t("choose", "اختار المعنى") + '">';
    for (var k = 0; k < opts.length; k++) {
      html += '<button class="opt" type="button" data-opt="' + k + '">' + esc(opts[k].ar) + '</button>';
    }
    html += '</div><p class="drill__fb" aria-live="polite"></p>' +
      '<div class="drill__actions"><button class="drill__next" type="button" data-next hidden>السؤال اللي بعده</button></div>';

    stage.innerHTML = html;
    stage.hidden = false;
    stage._opts = opts;
    setScore();
    play(current.src);
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function answer(idx) {
    if (answered) return;
    answered = true;
    var opts = stage._opts;
    var picked = opts[idx];
    var ok = picked && picked.ar === current.ar;
    if (ok) { right++; } else { wrong++; }

    var btns = stage.querySelectorAll(".opt");
    for (var i = 0; i < btns.length; i++) {
      btns[i].disabled = true;
      if (opts[i].ar === current.ar) btns[i].classList.add("opt--right");
      else if (i === idx) btns[i].classList.add("opt--wrong");
    }

    var fb = stage.querySelector(".drill__fb");
    fb.innerHTML = (ok ? t("right", "صح. ") : t("wrong", "لأ، الصح: ")) +
      '<span class="ru" lang="ru" dir="ltr">' + esc(current.ru) + "</span><br>" +
      '<span class="tr">' + esc(current.tr) + "</span>";

    var next = stage.querySelector("[data-next]");
    next.hidden = false;
    next.textContent = (qi + 1 >= queue.length) ? t("seeResult", "شوف النتيجة") : t("next", "السؤال اللي بعده");
    setScore();
  }

  function finish() {
    var pct = Math.round((right / queue.length) * 100);
    var verdict = pct >= 80 ? t("good", "كده تمام.") : pct >= 50 ? t("mid", "محصلش، محتاج لفة تانية.") : t("bad", "ارجع للعبارات شوية وبعدين جرّب تاني.");
    stage.innerHTML = '<p class="drill__result">' + t("result", "نتيجتك <span>{0} من {1}</span>").replace("{0}", an(right)).replace("{1}", an(queue.length)) +
      "</span></p><p class=\"drill__fb\">" + verdict + "</p>" +
      '<div class="drill__actions"><button class="drill__start" type="button" data-again>' + t("again", "جولة تانية") + '</button></div>';
    scoreEl.textContent = t("finished", "خلصت: {0} من {1}").replace("{0}", an(right)).replace("{1}", an(queue.length));
  }

  startBtn.addEventListener("click", function () {
    right = 0; wrong = 0; qi = 0;
    buildQueue();
    startBtn.hidden = true;
    showQuestion();
  });

  stage.addEventListener("click", function (ev) {
    var t = ev.target;
    var opt = t.closest("[data-opt]");
    if (opt) { answer(parseInt(opt.getAttribute("data-opt"), 10)); return; }
    if (t.closest("[data-replay]")) { play(current.src); return; }
    if (t.closest("[data-next]")) {
      qi++;
      if (qi >= queue.length) { finish(); } else { showQuestion(); }
      return;
    }
    if (t.closest("[data-again]")) {
      right = 0; wrong = 0; qi = 0;
      buildQueue();
      showQuestion();
    }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { try { player.pause(); } catch (e) {} }
  });
})();
