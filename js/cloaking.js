/**
 * cloaking.js â€” decide o layout (white/black), persiste a sessÃ£o no funil
 * e marca os links de compra do Digistore24 com custom=bvlp.
 *
 * 1) Layout white/black
 *    Ativa BLACK quando:
 *      a. ?custom=bvlp (ou ?CUSTOM=BVLP) na URL
 *      b. localStorage pg_black=1 (sessÃ£o persistida â€” propaga para as
 *         prÃ³ximas pÃ¡ginas do funil sem precisar repetir o parÃ¢metro)
 *    Qualquer outro acesso â†’ WHITE.
 *    Roda de forma sÃ­ncrona, o mais cedo possÃ­vel no <head> (antes do
 *    primeiro paint), para nÃ£o haver flash do layout errado. Por isso
 *    esta parte NÃƒO pode ficar atrÃ¡s de DOMContentLoaded nem de async/defer.
 *
 * 2) Links de compra Digistore24
 *    Identifica os links de checkout (checkout-ds24.com / digistore24.com)
 *    e anexa custom=bvlp no final da URL de cada um, sem duplicar caso jÃ¡
 *    exista. Cobre tanto os links jÃ¡ presentes no carregamento quanto os
 *    inseridos depois.
 */
(function () {
  var CUSTOM_PARAM = "custom";
  var CUSTOM_VALUE = "BVLP";

  var params = new URLSearchParams(window.location.search);
  var custom = (params.get("custom") || params.get("CUSTOM") || params.get("subid") || params.get("SUBID") || "").trim().toUpperCase();

  var isBlack = false;

  if (custom === CUSTOM_VALUE) {
    isBlack = true;
  }

  if (!isBlack && localStorage.getItem("pg_black") === "1") {
    isBlack = true;
  }

  document.documentElement.setAttribute("data-page", isBlack ? "black" : "white");

  if (isBlack) {
    localStorage.setItem("pg_black", "1");
  } else {
    localStorage.removeItem("pg_black");
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€ DEBUG â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  window.PageController = {
    getStatus: function () {
      return {
        pagina: document.documentElement.getAttribute("data-page"),
        local: localStorage.getItem("pg_black"),
        custom: custom,
      };
    },
    forceBlack: function () {
      localStorage.setItem("pg_black", "1");
      document.documentElement.setAttribute("data-page", "black");
    },
    forceWhite: function () {
      localStorage.removeItem("pg_black");
      document.documentElement.setAttribute("data-page", "white");
    },
  };
})();

(function () {
  var CUSTOM_PARAM = "custom";
  var CUSTOM_VALUE = "bvlp";
  var DS_HOSTS = /(^|\.)(checkout-ds24|digistore24)\.com$/i;

  function isDigistoreLink(href) {
    if (!href) return false;
    try {
      var url = new URL(href, window.location.href);
      return DS_HOSTS.test(url.hostname);
    } catch (e) {
      return false;
    }
  }

  function tagLink(a) {
    if (document.documentElement.getAttribute("data-page") !== "black") return;

    var href = a.getAttribute("href");
    if (!isDigistoreLink(href)) return;

    var url = new URL(href, window.location.href);
    if (url.searchParams.get(CUSTOM_PARAM) === CUSTOM_VALUE) return;

    url.searchParams.set(CUSTOM_PARAM, CUSTOM_VALUE);
    a.setAttribute("href", url.toString());
  }

  function scan(root) {
    (root || document).querySelectorAll("a[href]").forEach(tagLink);
  }

  function start() {
    scan();

    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (node.matches && node.matches("a[href]")) tagLink(node);
          if (node.querySelectorAll) scan(node);
        });
      });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();