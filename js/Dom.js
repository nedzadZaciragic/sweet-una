(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[Dom] Logger is not loaded.");
  }

  class Dom {
    static required(scope, selector) {
      if (!scope) {
        throw new Error("[required] Missing scope for " + selector);
      }
      const node = scope.querySelector(selector);
      if (!node) {
        throw new Error("[required] Missing " + selector);
      }
      return node;
    }

    static reducedMotion() {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
  }

  root.SweetUna.Dom = Dom;
})(window);
