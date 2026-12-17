(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Dom) {
    throw new Error("[Popover] Dom is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class Popover {
    constructor(el) {
      this.root = el;
      this.title = root.SweetUna.Dom.required(el, "[data-popover-title]");
      this.list = root.SweetUna.Dom.required(el, "[data-popover-list]");
      this.openState = false;
    }

    isOpen() {
      return this.openState && !this.root.hidden;
    }

    contains(node) {
      return this.root.contains(node);
    }

    open(trigger, title, lines) {
      if (!trigger) {
        throw new Error("[open] Popover needs an origin.");
      }
      if (!Array.isArray(lines) || lines.length === 0) {
        throw new Error("[open] Popover has no lines.");
      }
      this.title.textContent = title;
      this.list.replaceChildren();
      lines.forEach((line) => {
        if (typeof line !== "string" || line.trim() === "") {
          throw new Error("[open] Empty popover line.");
        }
        const item = document.createElement("li");
        item.textContent = line;
        this.list.append(item);
      });
      this.root.hidden = false;
      const triggerRect = trigger.getBoundingClientRect();
      const popRect = this.root.getBoundingClientRect();
      const margin = 12;
      let left = triggerRect.left;
      if (left + popRect.width > window.innerWidth - margin) {
        left = window.innerWidth - margin - popRect.width;
      }
      left = Math.max(margin, left);
      let top = triggerRect.bottom + 8;
      let originY = "0px";
      if (top + popRect.height > window.innerHeight - margin) {
        top = triggerRect.top - popRect.height - 8;
        originY = "100%";
      }
      this.root.style.left = left + "px";
      this.root.style.top = top + "px";
      const originX = triggerRect.left + triggerRect.width / 2 - left;
      this.root.style.transformOrigin = originX + "px " + originY;
      this.openState = true;
      log("open", title);
    }

    close() {
      this.root.hidden = true;
      this.openState = false;
    }
  }

  root.SweetUna.Popover = Popover;
})(window);
