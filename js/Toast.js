(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[Toast] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class Toast {
    constructor(el) {
      if (!el) {
        throw new Error("[constructor] Toast needs an element.");
      }
      this.el = el;
      this.timer = 0;
    }

    show(message) {
      if (typeof message !== "string" || message.trim() === "") {
        throw new Error("[show] Toast message is empty.");
      }
      log("show", message);
      this.el.textContent = message;
      this.el.classList.add("is-on");
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => {
        this.el.classList.remove("is-on");
      }, 2800);
    }
  }

  root.SweetUna.Toast = Toast;
})(window);
