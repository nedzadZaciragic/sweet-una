(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Dom) {
    throw new Error("[ProgressRing] Dom is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class ProgressRing {
    constructor(el) {
      this.root = el;
      this.circle = root.SweetUna.Dom.required(el, "[data-ring-value]");
      this.circ = 2 * Math.PI * 15;
      this.circle.style.strokeDasharray = String(this.circ);
      this.set(0);
      log("constructor", "ring");
    }

    set(value) {
      if (typeof value !== "number" || value < 0 || value > 1) {
        throw new Error("[set] Progress must be between 0 and 1, got " + value);
      }
      this.circle.style.strokeDashoffset = String(this.circ * (1 - value));
    }

    show(value) {
      this.root.hidden = false;
      this.set(value);
      log("show", String(value));
    }

    hide() {
      this.root.hidden = true;
      this.set(0);
    }
  }

  root.SweetUna.ProgressRing = ProgressRing;
})(window);
