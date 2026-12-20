/* ============================================================
   التطبيق: شريط التابات + تقدّم الصفحات في localStorage.
   مفيش أي طلب خارجي، ومفيش بيانات بتطلع من الجهاز.
   ============================================================ */
(function () {
  "use strict";

  var L = window.YR_I18N || {};
  function t(k, d) { return (L[k] !== undefined ? L[k] : d); }
  var KEY = "yr-done";

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function write(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function keyFromHref(href) {
    if (!href) return "";
    var p = href.split("#")[0].split("?")[0];
    try { p = decodeURIComponent(p); } catch (e) {}
    p = p.replace(/^\.?\//, "").replace(/\.html$/, "");
    return p === "index" ? "" : p;
  }
  function currentKey() { return keyFromHref(location.pathname.split("/").pop() || "index.html"); }
  function an(n) { return L.digits === false ? String(n) : String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }

  /* ---- التابات ---- */
  var tabs = document.querySelectorAll(".tabbar a[data-tab]");
  if (tabs.length) {
    var here = currentKey();
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      if (t.getAttribute("data-tab") === "home" && here === "") t.setAttribute("aria-current", "page");
    }
    if (location.hash === "#drill") {
      for (var j = 0; j < tabs.length; j++) if (tabs[j].getAttribute("data-tab") === "drill") tabs[j].setAttribute("aria-current", "page");
    }
  }

  /* ---- خلصت الصفحة دي ---- */
  var doneBtn = document.querySelector("[data-done]");
  if (doneBtn) {
    var k = currentKey();
    var paint = function (on) {
      doneBtn.setAttribute("aria-pressed", on ? "true" : "false");
      var label = doneBtn.querySelector("[data-done-label]");
      if (label) label.textContent = on ? t("doneOn", "خلصت الصفحة دي ✓") : t("doneLabel", "علّم إنك خلصت الصفحة دي");
    };
    paint(read().indexOf(k) !== -1);
    doneBtn.addEventListener("click", function () {
      var arr = read(), at = arr.indexOf(k);
      if (at === -1) arr.push(k); else arr.splice(at, 1);
      write(arr);
      paint(at === -1);
    });
  }

  /* ---- كارت التقدّم في الرئيسية ---- */
  var card = document.querySelector("[data-progress]");
  if (card) {
    var links = document.querySelectorAll("a.card[href]");
    var total = links.length, done = 0, seen = {};
    var arr = read();
    for (var n = 0; n < links.length; n++) {
      var h = keyFromHref(links[n].getAttribute("href"));
      if (seen[h]) continue;
      seen[h] = 1;
      if (arr.indexOf(h) !== -1) done++;
    }
    var cnt = card.querySelector("[data-progress-count]");
    var bar = card.querySelector("[data-progress-bar]");
    if (cnt) cnt.textContent = t("progress", "خلصت {0} من {1}").replace("{0}", an(done)).replace("{1}", an(total));
    if (bar) bar.style.width = (total ? Math.round((done / total) * 100) : 0) + "%";
  }
})();
