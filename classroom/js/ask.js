// Shared in-game dialog for teacher screens: replaces the browser confirm dialog with a projector-friendly box.
//   DH.Ask(message, okWord, opts) -> Promise<boolean>
(function (global) {
  var DH = global.DH = global.DH || {};
  var el = null;
  var pending = null;

  function esc(s) {
    if (DH.esc) return DH.esc(s);
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }

  function ensure() {
    if (el) return el;
    el = document.createElement("div");
    el.className = "dh-ask";
    el.id = "dhAsk";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "dhAskTitle");
    el.innerHTML =
      '<div class="dh-ask-box" tabindex="-1">' +
        '<h2 class="dh-ask-title" id="dhAskTitle"></h2>' +
        '<p class="dh-ask-msg" id="dhAskMsg"></p>' +
        '<div class="dh-ask-actions">' +
          '<button type="button" class="dh-ask-cancel" id="dhAskCancel">ยกเลิก</button>' +
          '<button type="button" class="dh-ask-ok" id="dhAskOk"></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) {
      e.stopPropagation();
      if (e.target === el) close(false);
    });
    el.querySelector("#dhAskCancel").addEventListener("click", function (e) {
      e.stopPropagation();
      close(false);
    });
    el.querySelector("#dhAskOk").addEventListener("click", function (e) {
      e.stopPropagation();
      close(true);
    });
    return el;
  }

  function onKey(e) {
    if (!pending) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      close(document.activeElement !== el.querySelector("#dhAskCancel"));
    } else if (e.key === "Tab") {
      var cancelBtn = el.querySelector("#dhAskCancel");
      var okBtn = el.querySelector("#dhAskOk");
      if (document.activeElement !== cancelBtn && document.activeElement !== okBtn) {
        e.preventDefault();
        (e.shiftKey ? cancelBtn : okBtn).focus();
      } else if (!e.shiftKey && document.activeElement === okBtn) {
        e.preventDefault();
        cancelBtn.focus();
      } else if (e.shiftKey && document.activeElement === cancelBtn) {
        e.preventDefault();
        okBtn.focus();
      }
    }
  }

  function close(answer) {
    if (!pending) return;
    var p = pending;
    pending = null;
    document.removeEventListener("keydown", onKey, true);
    if (el) el.hidden = true;
    if (p.prev && typeof p.prev.focus === "function" && document.contains(p.prev)) {
      try { p.prev.focus({ preventScroll: true }); } catch (e) {}
    }
    p.resolve(!!answer);
  }

  DH.Ask = function (message, okWord, opts) {
    if (pending) close(false);
    var root = ensure();
    var act = okWord || "ยืนยัน";
    var title = (opts && opts.title) || ("⚠️ ยืนยัน · " + act);
    root.querySelector("#dhAskTitle").textContent = title;
    root.querySelector("#dhAskMsg").innerHTML = esc(message).replace(/\n/g, "<br>");
    root.querySelector("#dhAskOk").textContent = act;

    return new Promise(function (resolve) {
      pending = { resolve: resolve, prev: document.activeElement };
      root.hidden = false;
      document.addEventListener("keydown", onKey, true);
      var box = root.querySelector(".dh-ask-box");
      if (box && typeof box.focus === "function") {
        try { box.focus({ preventScroll: true }); } catch (e) {}
      }
    });
  };
})(window);
