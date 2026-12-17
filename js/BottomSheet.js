(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Dom) {
    throw new Error("[BottomSheet] Dom is not loaded.");
  }

  const Dom = root.SweetUna.Dom;
  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class BottomSheet {
    constructor(scope, onClose) {
      this.root = scope;
      this.onClose = onClose;
      this.sheet = Dom.required(scope, "[data-sheet-panel]");
      this.scrim = Dom.required(scope, "[data-scrim]");
      this.handle = Dom.required(scope, "[data-handle]");
      this.closeButton = Dom.required(scope, "[data-sheet-close]");
      this.pullId = null;
      this.pullStart = 0;
      this.pull = 0;
      this.hideTimer = 0;
      this.scrim.addEventListener("click", () => this.close());
      this.closeButton.addEventListener("click", () => this.close());
      this.handle.addEventListener("pointerdown", (event) => this.onDown(event));
      this.handle.addEventListener("pointermove", (event) => this.onMove(event));
      this.handle.addEventListener("pointerup", (event) => this.onUp(event));
      this.handle.addEventListener("pointercancel", (event) => this.onUp(event));
      this.sheet.addEventListener("keydown", (event) => this.trap(event));
      log("constructor", "sheet");
    }

    isOpen() {
      return this.root.classList.contains("is-open");
    }

    open(trigger) {
      if (!trigger) {
        throw new Error("[open] Sheet needs an origin.");
      }
      window.clearTimeout(this.hideTimer);
      this.sheet.style.transform = "";
      this.sheet.style.transition = "";
      this.root.hidden = false;
      this.root.classList.remove("is-open");
      void this.root.offsetWidth;
      const triggerRect = trigger.getBoundingClientRect();
      const sheetRect = this.sheet.getBoundingClientRect();
      const x = triggerRect.left + triggerRect.width / 2 - sheetRect.left;
      this.sheet.style.transformOrigin = x + "px 100%";
      this.root.classList.add("is-open");
      document.documentElement.classList.add("is-locked");
      log("open", "origin " + Math.round(x));
    }

    close() {
      if (!this.isOpen()) {
        return;
      }
      this.sheet.style.transition = "transform 420ms cubic-bezier(.2, 1.15, .3, 1)";
      this.root.classList.remove("is-open");
      this.sheet.style.transform = "translateY(105%)";
      document.documentElement.classList.remove("is-locked");
      this.hideTimer = window.setTimeout(() => this.finishHide(), Dom.reducedMotion() ? 0 : 430);
      log("close", "sheet");
      this.onClose();
    }

    finishHide() {
      if (this.isOpen()) {
        return;
      }
      this.root.hidden = true;
      this.sheet.style.transform = "";
      this.sheet.style.transition = "";
    }

    onDown(event) {
      if (!this.isOpen() || event.button !== 0) {
        return;
      }
      this.pullId = event.pointerId;
      this.pullStart = event.clientY;
      this.pull = 0;
      this.handle.setPointerCapture(event.pointerId);
    }

    onMove(event) {
      if (event.pointerId !== this.pullId) {
        return;
      }
      const dy = event.clientY - this.pullStart;
      this.pull = dy < 0 ? dy * 0.28 : dy;
      this.sheet.style.transition = "none";
      this.sheet.style.transform = "translateY(" + this.pull + "px)";
    }

    onUp(event) {
      if (event.pointerId !== this.pullId) {
        return;
      }
      this.pullId = null;
      if (this.pull > 120) {
        this.close();
        return;
      }
      this.sheet.style.transition = "transform 420ms cubic-bezier(.2, 1.4, .3, 1)";
      this.sheet.style.transform = "";
      this.pull = 0;
    }

    trap(event) {
      if (event.key !== "Tab" || !this.isOpen()) {
        return;
      }
      const nodes = Array.from(this.sheet.querySelectorAll("button, input, textarea, a")).filter((node) => {
        return !node.disabled && node.offsetParent !== null;
      });
      if (!nodes.length) {
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  root.SweetUna.BottomSheet = BottomSheet;
})(window);
