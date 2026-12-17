(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[RollingNumber] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class RollingNumber {
    constructor(el) {
      if (!el) {
        throw new Error("[constructor] Rolling number needs an element.");
      }
      this.el = el;
      this.value = null;
    }

    set(value) {
      if (!Number.isInteger(value) || value < 0) {
        throw new Error("[set] Expected a whole number, got " + value);
      }
      if (value === this.value) {
        return false;
      }
      const next = String(value);
      const prev = this.value === null ? next : String(this.value);
      const reduce = root.SweetUna.Dom.reducedMotion();
      this.el.replaceChildren();
      this.el.dataset.amount = next;
      this.el.setAttribute("role", "img");
      this.el.setAttribute("aria-label", next + " KM");
      for (let i = 0; i < next.length; i += 1) {
        const digit = Number(next[i]);
        const reel = document.createElement("span");
        reel.className = "reel";
        reel.setAttribute("aria-hidden", "true");
        const strip = document.createElement("span");
        strip.className = "reel-strip";
        for (let n = 0; n <= 9; n += 1) {
          const cell = document.createElement("span");
          cell.textContent = String(n);
          strip.append(cell);
        }
        reel.append(strip);
        this.el.append(reel);
        const fromIndex = prev.length - next.length + i;
        const fromChar = fromIndex >= 0 ? prev[fromIndex] : undefined;
        const start = fromChar === undefined || reduce ? digit : Number(fromChar);
        strip.style.transform = "translateY(" + (-start) + "em)";
        if (start !== digit) {
          strip.style.transitionDelay = (i * 45) + "ms";
          window.requestAnimationFrame(() => {
            strip.style.transform = "translateY(" + (-digit) + "em)";
          });
        }
      }
      this.value = value;
      log("set", next);
      return true;
    }
  }

  root.SweetUna.RollingNumber = RollingNumber;
})(window);
