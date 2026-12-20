/* Keeps the page usable while a popunder overlay is on it.
   The popunder covers the page with a fixed, full-screen, transparent link.
   That link catches every click, including clicks on the play buttons.
   Here the overlay is made transparent to pointers, and clicks that land on
   something interactive are left alone; a click on empty space is handed to
   the overlay once, so the popunder still opens. */
(function () {
  "use strict";
  var forwarded = false;

  function bigOverlays() {
    var out = [], ds = document.querySelectorAll("body > div, body > a"), i, d, s, r;
    for (i = 0; i < ds.length; i++) {
      d = ds[i];
      s = window.getComputedStyle(d);
      r = d.getBoundingClientRect();
      if (s.position === "fixed" && parseInt(s.zIndex || "0", 10) >= 1000000 &&
          r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.9) {
        out.push(d);
      }
    }
    return out;
  }

  function neutralise() {
    var ovs = bigOverlays(), i;
    for (i = 0; i < ovs.length; i++) {
      if (ovs[i].style.pointerEvents !== "none") {
        ovs[i].style.pointerEvents = "none";
        ovs[i].setAttribute("data-yr-neutral", "1");
      }
    }
    return ovs;
  }

  neutralise();
  try {
    new MutationObserver(function () { neutralise(); })
      .observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("a,button,input,select,textarea,label,[data-audio],[data-say],[role=button]")) return;
    if (forwarded) return;
    var ovs = bigOverlays();
    if (!ovs.length) return;
    forwarded = true;
    var target = ovs[0].querySelector("a") || ovs[0];
    try { target.click(); } catch (err) {}
  }, true);
})();
