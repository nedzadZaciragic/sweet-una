(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[SegmentedControl] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class SegmentedControl {
    constructor(scope, onChange) {
      this.root = scope;
      this.onChange = onChange;
      this.buttons = Array.from(scope.querySelectorAll("[data-value]"));
      if (this.buttons.length < 2) {
        throw new Error("[constructor] Segmented control needs at least two options.");
      }
      this.indicator = document.createElement("span");
      this.indicator.className = "segment-indicator";
      this.indicator.setAttribute("aria-hidden", "true");
      this.root.prepend(this.indicator);
      this.buttons.forEach((button) => {
        if (!button.dataset.value) {
          throw new Error("[constructor] Segment is missing a value.");
        }
        button.type = "button";
        button.addEventListener("click", () => this.set(button.dataset.value, true));
      });
      this.root.addEventListener("keydown", (event) => this.onKey(event));
      const initial = this.buttons.find((button) => button.getAttribute("aria-pressed") === "true");
      if (!initial) {
        throw new Error("[constructor] No default segment.");
      }
      this.value = initial.dataset.value;
      this.set(this.value, false);
      window.addEventListener("resize", () => this.move());
      log("constructor", this.value);
    }

    set(value, notify) {
      const button = this.buttons.find((item) => item.dataset.value === value);
      if (!button) {
        throw new Error("[set] Unknown segment " + value);
      }
      this.value = value;
      this.buttons.forEach((item) => {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      this.move();
      log("set", value);
      if (notify) {
        this.onChange(value);
      }
    }

    move() {
      const button = this.buttons.find((item) => item.dataset.value === this.value);
      const rootRect = this.root.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      if (rect.width === 0) {
        throw new Error("[move] Segment button has no width.");
      }
      const pad = parseFloat(window.getComputedStyle(this.root).paddingLeft);
      this.indicator.style.width = rect.width + "px";
      this.indicator.style.transform = "translateX(" + (rect.left - rootRect.left - pad) + "px)";
    }

    onKey(event) {
      const current = this.buttons.findIndex((item) => item.dataset.value === this.value);
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
        return;
      }
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      const next = this.buttons[(current + delta + this.buttons.length) % this.buttons.length];
      next.focus();
      this.set(next.dataset.value, true);
    }
  }

  root.SweetUna.SegmentedControl = SegmentedControl;
})(window);
