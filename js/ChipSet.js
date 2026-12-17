(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[ChipSet] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class ChipSet {
    constructor(scope, onChange) {
      this.root = scope;
      this.onChange = onChange;
      this.buttons = Array.from(scope.querySelectorAll("[data-value]"));
      if (this.buttons.length < 2) {
        throw new Error("[constructor] Chip set needs at least two chips.");
      }
      this.buttons.forEach((button) => {
        if (!button.dataset.value) {
          throw new Error("[constructor] Chip is missing a value.");
        }
        button.type = "button";
        button.classList.add("chip");
        button.addEventListener("click", () => this.set(button.dataset.value, true));
      });
      const initial = this.buttons.find((button) => button.getAttribute("aria-pressed") === "true");
      if (!initial) {
        throw new Error("[constructor] No default chip.");
      }
      this.value = initial.dataset.value;
      this.set(this.value, false);
      log("constructor", this.value);
    }

    set(value, notify) {
      const button = this.buttons.find((item) => item.dataset.value === value);
      if (!button) {
        throw new Error("[set] Unknown chip " + value);
      }
      this.value = value;
      this.buttons.forEach((item) => {
        item.setAttribute("aria-pressed", item === button ? "true" : "false");
      });
      log("set", value);
      if (notify) {
        this.onChange(value);
      }
    }
  }

  root.SweetUna.ChipSet = ChipSet;
})(window);
