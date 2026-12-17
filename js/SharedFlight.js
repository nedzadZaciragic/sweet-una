(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Dom) {
    throw new Error("[SharedFlight] Dom is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class SharedFlight {
    constructor() {
      this.node = null;
    }

    fly(from, to) {
      if (!from || !to) {
        throw new Error("[fly] Missing flight endpoints.");
      }
      this.launch(from.getBoundingClientRect(), to.getBoundingClientRect(), from.currentSrc || from.src);
    }

    flyRect(rect, src, to) {
      if (!to) {
        throw new Error("[flyRect] Missing flight target.");
      }
      this.launch(rect, to.getBoundingClientRect(), src);
    }

    launch(start, end, src) {
      if (root.SweetUna.Dom.reducedMotion()) {
        return;
      }
      if (!start || start.width === 0 || start.height === 0) {
        throw new Error("[launch] Origin has no size.");
      }
      if (!end || end.width === 0 || end.height === 0) {
        throw new Error("[launch] Target has no size.");
      }
      if (!src) {
        throw new Error("[launch] Flight has no image.");
      }
      if (this.node) {
        this.node.remove();
        this.node = null;
      }
      const ghost = document.createElement("img");
      ghost.className = "flight";
      ghost.alt = "";
      ghost.src = src;
      ghost.style.left = start.left + "px";
      ghost.style.top = start.top + "px";
      ghost.style.width = start.width + "px";
      ghost.style.height = start.height + "px";
      document.body.append(ghost);
      this.node = ghost;
      const dx = end.left - start.left;
      const dy = end.top - start.top;
      const sx = end.width / start.width;
      const sy = end.height / start.height;
      ghost.getBoundingClientRect();
      ghost.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + sx + ", " + sy + ")";
      const done = () => {
        ghost.remove();
        if (this.node === ghost) {
          this.node = null;
        }
      };
      ghost.addEventListener("transitionend", done, { once: true });
      window.setTimeout(done, 800);
      log("launch", Math.round(dx) + "," + Math.round(dy));
    }
  }

  root.SweetUna.SharedFlight = SharedFlight;
})(window);
