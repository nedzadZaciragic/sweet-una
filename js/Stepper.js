(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[Stepper] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class Stepper {
    constructor(scope, onChange) {
      this.root = scope;
      this.onChange = onChange;
      this.dec = root.SweetUna.Dom.required(scope, "[data-dec]");
      this.inc = root.SweetUna.Dom.required(scope, "[data-inc]");
      this.valueNode = root.SweetUna.Dom.required(scope, "[data-qty]");
      this.min = 1;
      this.max = 12;
      this.value = Number(this.valueNode.textContent.trim());
      if (!Number.isInteger(this.value) || this.value < this.min || this.value > this.max) {
        throw new Error("[constructor] Stepper value is out of range: " + this.valueNode.textContent);
      }
      this.dec.addEventListener("click", () => this.add(-1));
      this.inc.addEventListener("click", () => this.add(1));
      log("constructor", String(this.value));
    }

    add(delta) {
      const next = this.value + delta;
      if (next < this.min || next > this.max) {
        log("add", "blocked " + next);
        this.onChange({ value: this.value, blocked: true, delta: delta });
        return;
      }
      this.value = next;
      this.valueNode.textContent = String(this.value);
      this.valueNode.classList.remove("is-squash");
      void this.valueNode.offsetWidth;
      this.valueNode.classList.add("is-squash");
      log("add", String(this.value));
      this.onChange({ value: this.value, blocked: false, delta: delta });
    }
  }

  root.SweetUna.Stepper = Stepper;
})(window);
