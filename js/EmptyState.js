(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Dom) {
    throw new Error("[EmptyState] Dom is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class EmptyState {
    constructor(el) {
      this.root = el;
      this.title = root.SweetUna.Dom.required(el, "[data-empty-title]");
      this.body = root.SweetUna.Dom.required(el, "[data-empty-body]");
      this.action = root.SweetUna.Dom.required(el, "[data-empty-action]");
      this.kind = "";
      this.onAction = null;
      this.action.addEventListener("click", () => {
        if (!this.kind || !this.onAction) {
          throw new Error("[click] Empty state has no action.");
        }
        log("click", this.kind);
        this.onAction(this.kind);
      });
    }

    show(model, onAction) {
      if (!model || !model.title || !model.body || !model.actionLabel || !model.kind) {
        throw new Error("[show] Empty state model is incomplete.");
      }
      this.root.hidden = false;
      this.title.textContent = model.title;
      this.body.textContent = model.body;
      this.action.textContent = model.actionLabel;
      this.kind = model.kind;
      this.onAction = onAction;
      log("show", model.kind);
    }

    hide() {
      this.root.hidden = true;
    }
  }

  root.SweetUna.EmptyState = EmptyState;
})(window);
