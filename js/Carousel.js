(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Dom) {
    throw new Error("[Carousel] Dom is not loaded.");
  }

  const Dom = root.SweetUna.Dom;
  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class Carousel {
    constructor(viewport, dots, prev, next, onSelect) {
      this.viewport = viewport;
      this.track = Dom.required(viewport, "[data-track]");
      this.dots = dots;
      this.prev = prev;
      this.next = next;
      this.onSelect = onSelect;
      this.index = 0;
      this.count = 0;
      this.dragX = 0;
      this.width = 0;
      this.dragging = false;
      this.axis = null;
      this.pointerId = null;
      this.startX = 0;
      this.startY = 0;
      this.prev.addEventListener("click", () => this.commit(this.index - 1));
      this.next.addEventListener("click", () => this.commit(this.index + 1));
      this.viewport.addEventListener("pointerdown", (event) => this.onDown(event));
      this.viewport.addEventListener("pointermove", (event) => this.onMove(event));
      this.viewport.addEventListener("pointerup", (event) => this.onUp(event));
      this.viewport.addEventListener("pointercancel", (event) => this.onUp(event));
      window.addEventListener("resize", () => {
        if (this.viewport.clientWidth === 0) {
          return;
        }
        this.layout(false);
      });
      log("constructor", "carousel");
    }

    setSlides(slides) {
      this.track.replaceChildren();
      slides.forEach((slide) => this.track.append(slide));
      this.count = slides.length;
      this.index = 0;
      this.dragX = 0;
      this.layout(false);
      this.renderDots();
      this.syncButtons();
      log("setSlides", String(this.count));
    }

    setIndex(index, animate) {
      if (this.count === 0) {
        return;
      }
      this.index = this.clamp(index);
      this.dragX = 0;
      this.layout(animate);
      this.markDots();
      this.syncButtons();
    }

    commit(index) {
      const before = this.index;
      this.setIndex(index, true);
      if (this.index !== before) {
        this.onSelect(this.index);
      }
    }

    currentImage() {
      const slide = this.track.children[this.index];
      if (!slide) {
        return null;
      }
      return slide.querySelector("img");
    }

    clamp(index) {
      return Math.max(0, Math.min(this.count - 1, index));
    }

    layout(animate) {
      this.width = this.viewport.clientWidth;
      if (!this.width) {
        throw new Error("[layout] Carousel has no width.");
      }
      Array.from(this.track.children).forEach((slide) => {
        slide.style.flexBasis = this.width + "px";
        slide.style.width = this.width + "px";
      });
      const x = -this.index * this.width + this.dragX;
      const motion = animate && !Dom.reducedMotion();
      this.track.style.transition = motion ? "transform 520ms cubic-bezier(.2, 1.25, .3, 1)" : "none";
      this.track.style.transform = "translate3d(" + x + "px, 0, 0)";
    }

    renderDots() {
      this.dots.replaceChildren();
      this.dots.hidden = this.count < 2;
      for (let i = 0; i < this.count; i += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dot";
        const name = this.track.children[i].dataset.name || "";
        button.setAttribute("aria-label", "Slika " + (i + 1) + " od " + this.count + ": " + name);
        button.setAttribute("aria-pressed", i === this.index ? "true" : "false");
        button.addEventListener("click", () => this.commit(i));
        this.dots.append(button);
      }
    }

    markDots() {
      Array.from(this.dots.children).forEach((button, index) => {
        button.setAttribute("aria-pressed", index === this.index ? "true" : "false");
      });
    }

    syncButtons() {
      this.prev.disabled = this.count < 2 || this.index === 0;
      this.next.disabled = this.count < 2 || this.index === this.count - 1;
    }

    onDown(event) {
      if (this.count < 2 || event.button !== 0) {
        return;
      }
      this.dragging = true;
      this.axis = null;
      this.pointerId = event.pointerId;
      this.startX = event.clientX;
      this.startY = event.clientY;
      this.track.style.transition = "none";
    }

    onMove(event) {
      if (!this.dragging || event.pointerId !== this.pointerId) {
        return;
      }
      const dx = event.clientX - this.startX;
      const dy = event.clientY - this.startY;
      if (!this.axis) {
        if (Math.hypot(dx, dy) < 8) {
          return;
        }
        this.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (this.axis === "y") {
          this.dragging = false;
          return;
        }
        this.viewport.setPointerCapture(event.pointerId);
        this.viewport.classList.add("is-pull");
      }
      if (this.axis !== "x") {
        return;
      }
      let drag = dx;
      const atStart = this.index === 0 && drag > 0;
      const atEnd = this.index === this.count - 1 && drag < 0;
      if (atStart || atEnd) {
        drag *= 0.32;
      }
      this.dragX = drag;
      this.layout(false);
    }

    onUp(event) {
      if (event.pointerId !== this.pointerId) {
        return;
      }
      const wasX = this.axis === "x";
      this.dragging = false;
      this.axis = null;
      this.pointerId = null;
      this.viewport.classList.remove("is-pull");
      if (!wasX) {
        return;
      }
      const threshold = this.width * 0.18;
      let next = this.index;
      if (this.dragX < -threshold) {
        next += 1;
      }
      if (this.dragX > threshold) {
        next -= 1;
      }
      this.commit(next);
    }
  }

  root.SweetUna.Carousel = Carousel;
})(window);
