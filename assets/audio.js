/* ============================================================
   مشغّل الصوت — عنصر Audio واحد للصفحة، ومعه مشغّل مصغّر ثابت.
   - زرار واحد لكل عبارة: [data-audio="audio/p01.mp3"]
   - زرار "اسمع القسم كله": [data-playlist="p01,p02,p03"]
   - المشغّل المصغّر: #dock فيه النص الروسي وشريط تقدّم وزرار وقف
   الملفات محلية ١٠٠٪، مفيش أي طلب خارجي.
   ============================================================ */
(function () {
  "use strict";

  var L = window.YR_I18N || {};
  function t(k, d) { return (L[k] !== undefined ? L[k] : d); }

  var player = new Audio();
  player.preload = "none";
  var activeBtn = null;
  var queue = null, queueIndex = 0, queueBtn = null;
  var currentLabel = "";

  var dock = document.getElementById("dock");
  var dockText = dock ? dock.querySelector("[data-dock-text]") : null;
  var dockMeta = dock ? dock.querySelector("[data-dock-meta]") : null;
  var dockBar = dock ? dock.querySelector("[data-dock-bar]") : null;
  var dockStop = dock ? dock.querySelector("[data-dock-stop]") : null;

  /* ---- السرعة ---- */
  var speed = 1;
  try { var saved = localStorage.getItem("ru-speed"); if (saved) speed = parseFloat(saved) || 1; } catch (e) {}
  player.playbackRate = speed;

  function applySpeedUI() {
    var btns = document.querySelectorAll("[data-speed]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", Math.abs(parseFloat(btns[i].getAttribute("data-speed")) - speed) < 0.01 ? "true" : "false");
    }
  }
  function setSpeed(v) {
    speed = v; player.playbackRate = v;
    try { localStorage.setItem("ru-speed", String(v)); } catch (e) {}
    applySpeedUI();
  }

  /* ---- المشغّل المصغّر ---- */
  function showDock(text, meta) {
    if (!dock) return;
    currentLabel = text || "";
    if (dockText) dockText.textContent = text || "";
    if (dockMeta) dockMeta.textContent = meta || "";
    dock.classList.add("is-open");
    dock.setAttribute("aria-hidden", "false");
    document.body.classList.add("has-dock");
    if (dockBar) dockBar.style.width = "0%";
  }
  function hideDock() {
    if (!dock) return;
    dock.classList.remove("is-open");
    dock.setAttribute("aria-hidden", "true");
    document.body.classList.remove("has-dock");
    if (dockBar) dockBar.style.width = "0%";
  }
  function labelFor(btn, src) {
    var li = btn && btn.closest ? btn.closest("li.phrase") : null;
    if (li) {
      var ru = li.getAttribute("data-ru") || "";
      var tr = li.getAttribute("data-tr") || "";
      return [ru, tr];
    }
    return [currentLabel || src.replace(/^audio\//, "").replace(/\.mp3$/, ""), ""];
  }

  /* ---- حالة الأزرار ---- */
  function clearBtn(btn) { if (btn) btn.setAttribute("aria-pressed", "false"); }

  function stopAll() {
    player.pause();
    try { player.currentTime = 0; } catch (e) {}
    clearBtn(activeBtn); clearBtn(queueBtn);
    activeBtn = null; queueBtn = null; queue = null; queueIndex = 0;
    hideDock();
  }

  function playOne(btn, src) {
    stopAll();
    activeBtn = btn;
    btn.setAttribute("aria-pressed", "true");
    var lab = labelFor(btn, src);
    showDock(lab[0], lab[1]);
    player.src = src;
    player.playbackRate = speed;
    var p = player.play();
    if (p && p.catch) {
      p.catch(function () {
        btn.setAttribute("data-state", "missing");
        btn.setAttribute("aria-pressed", "false");
        btn.title = t("audioUnavailable", "الصوت مش متاح");
        activeBtn = null;
        hideDock();
      });
    }
  }

  function playQueue(btn, ids) {
    stopAll();
    queue = ids.slice(); queueIndex = 0; queueBtn = btn;
    btn.setAttribute("aria-pressed", "true");
    nextInQueue();
  }

  function nextInQueue() {
    if (!queue || queueIndex >= queue.length) {
      var b = queueBtn; stopAll(); if (b) b.setAttribute("aria-pressed", "false"); return;
    }
    var id = queue[queueIndex++];
    var li = document.getElementById(id);
    var ru = li ? (li.getAttribute("data-ru") || "") : id;
    var tr = li ? (li.getAttribute("data-tr") || "") : "";
    showDock(ru, tr);
    player.src = "audio/" + id + ".mp3";
    player.playbackRate = speed;
    var p = player.play();
    if (p && p.catch) { p.catch(function () { nextInQueue(); }); }
  }

  player.addEventListener("timeupdate", function () {
    if (!dockBar) return;
    var d = player.duration;
    if (!d || !isFinite(d)) return;
    dockBar.style.width = Math.min(100, (player.currentTime / d) * 100) + "%";
  });

  player.addEventListener("ended", function () {
    if (queue) { nextInQueue(); }
    else { clearBtn(activeBtn); activeBtn = null; hideDock(); }
  });

  player.addEventListener("error", function () {
    if (activeBtn) {
      activeBtn.setAttribute("data-state", "missing");
      activeBtn.setAttribute("aria-pressed", "false");
      activeBtn.title = t("audioUnavailable", "الصوت مش متاح");
      activeBtn = null;
    }
    if (queue) nextInQueue(); else hideDock();
  });

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (dockStop && (t === dockStop || (t.closest && t.closest("[data-dock-stop]")))) {
      e.preventDefault(); stopAll(); return;
    }
    var sp = t.closest ? t.closest("[data-speed]") : null;
    if (sp) { e.preventDefault(); setSpeed(parseFloat(sp.getAttribute("data-speed")) || 1); return; }

    var btn = t.closest ? t.closest("[data-audio]") : null;
    if (btn) {
      e.preventDefault();
      if (btn.getAttribute("data-state") === "missing") return;
      if (btn.getAttribute("aria-pressed") === "true") { stopAll(); return; }
      playOne(btn, btn.getAttribute("data-audio"));
      return;
    }
    var all = t.closest ? t.closest("[data-playlist]") : null;
    if (all) {
      e.preventDefault();
      if (all.getAttribute("aria-pressed") === "true") { stopAll(); return; }
      playQueue(all, all.getAttribute("data-playlist").split(","));
    }
  });

  document.addEventListener("visibilitychange", function () { if (document.hidden) stopAll(); });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { applySpeedUI(); });
  } else { applySpeedUI(); }
})();
