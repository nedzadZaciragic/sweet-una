(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[App] Logger is not loaded.");
  }

  const S = root.SweetUna;
  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class App {
    static boot() {
      const need = [
        "Logger", "Dom", "Money", "Catalog", "CATALOG", "ForgivingSearch",
        "RollingNumber", "Carousel", "SegmentedControl", "ChipSet", "Stepper",
        "BottomSheet", "Toast", "Popover", "ProgressRing", "EmptyState",
        "SharedFlight", "OrderMessage"
      ];
      need.forEach((name) => {
        if (!root.SweetUna[name]) {
          throw new Error("[boot] Missing " + name);
        }
      });
      window.addEventListener("error", (event) => {
        const message = (event.error && event.error.message) || event.message;
        if (message) {
          App.paintFatal(message);
        }
      });
      const app = new App(document);
      root.SweetUna.app = app;
      app.start();
    }

    static paintFatal(message) {
      let node = document.querySelector("[data-fatal]");
      if (!node) {
        node = document.createElement("p");
        node.className = "fatal";
        node.setAttribute("data-fatal", "");
        document.body.prepend(node);
      }
      node.hidden = false;
      node.textContent = message;
    }

    constructor(doc) {
      this.doc = doc;
      this.qty = 1;
      this.segmentValue = "kutije";
      this.chipValue = "sve";
      this.query = "";
      this.selectedId = "bozicna-kutija";
      this.suggestIndex = -1;
      this.sending = false;
      this.sendTimers = [];
      this.signature = "";
      this.emptyReason = "";
      this.pendingFrom = null;
      this.paintedId = "";
    }

    start() {
      log("start", "Sweet Una");
      this.catalog = S.Catalog.load();
      this.search = new S.ForgivingSearch(this.catalog.products);
      this.money = S.Money;
      this.bindPhoneLinks();
      this.cacheDom();
      this.bindCriticalImages();
      this.assertInitial();
      this.total = new S.RollingNumber(this.totalNode);
      this.sheetTotal = new S.RollingNumber(this.sheetTotalNode);
      this.toast = new S.Toast(this.toastNode);
      this.popover = new S.Popover(this.popoverNode);
      this.empty = new S.EmptyState(this.emptyNode);
      this.flight = new S.SharedFlight();
      this.ring = new S.ProgressRing(this.ringNode);
      this.orderMessage = new S.OrderMessage(this.catalog);
      this.sheet = new S.BottomSheet(this.sheetRoot, () => this.onSheetClose());
      this.segmented = new S.SegmentedControl(this.segmentRoot, (value) => this.onSegment(value));
      this.chips = new S.ChipSet(this.chipRoot, (value) => this.onChip(value));
      this.stepper = new S.Stepper(this.stepperRoot, (event) => this.onQty(event));
      this.carousel = new S.Carousel(
        this.viewport,
        this.dots,
        this.prevButton,
        this.nextButton,
        (index) => this.onSlide(index)
      );
      this.bind();
      this.render({ rebuild: true, animateSlide: false, fly: false });
      log("start", "ready " + this.selectedId);
    }

    bindPhoneLinks() {
      const href = this.catalog.telHref();
      const nodes = this.doc.querySelectorAll("[data-phone]");
      if (!nodes.length) {
        throw new Error("[bindPhoneLinks] No phone links on the page.");
      }
      nodes.forEach((node) => {
        const found = node.getAttribute("href");
        if (found !== href) {
          throw new Error("[bindPhoneLinks] Expected " + href + " but found " + found);
        }
      });
    }

    cacheDom() {
      const required = (selector) => S.Dom.required(this.doc, selector);
      this.header = required("[data-header]");
      this.brandNode = required("[data-brand]");
      this.searchLabel = required("[data-search-label]");
      this.searchInput = required("[data-search]");
      this.suggest = required("[data-suggest]");
      this.hint = required("[data-hint]");
      this.viewport = required("[data-viewport]");
      this.dots = required("[data-dots]");
      this.prevButton = required("[data-prev]");
      this.nextButton = required("[data-next]");
      this.counter = required("[data-counter]");
      this.badge = required("[data-badge]");
      this.segmentRoot = required("[data-segments]");
      this.chipRoot = required("[data-chips]");
      this.emptyNode = required("[data-empty]");
      this.detail = required("[data-detail]");
      this.productName = required("[data-product-name]");
      this.productSummary = required("[data-product-summary]");
      this.unit = required("[data-unit]");
      this.insideButton = required("[data-inside]");
      this.stepperRoot = required("[data-stepper]");
      this.qtyNode = required("[data-qty]");
      this.stack = required("[data-stack]");
      this.previewLabel = required("[data-preview-label]");
      this.formula = required("[data-formula]");
      this.totalNode = required("[data-total]");
      this.orderButton = required("[data-order]");
      this.sheetRoot = required("[data-sheet]");
      this.sheetStack = required("[data-sheet-stack]");
      this.sheetLine = required("[data-sheet-line]");
      this.sheetFormula = required("[data-sheet-formula]");
      this.sheetTotalNode = required("[data-sheet-total]");
      this.form = required("[data-form]");
      this.nameInput = required("[data-name-input]");
      this.phoneInput = required("[data-phone-input]");
      this.noteInput = required("[data-note-input]");
      this.errorName = required("[data-error-name]");
      this.errorPhone = required("[data-error-phone]");
      this.sendButton = required("[data-send]");
      this.sendLabel = required("[data-send-label]");
      this.ringNode = required("[data-ring]");
      this.toastNode = required("[data-toast]");
      this.popoverNode = required("[data-popover]");
    }

    bindCriticalImages() {
      const images = this.doc.querySelectorAll("[data-critical]");
      if (!images.length) {
        throw new Error("[bindCriticalImages] No critical images.");
      }
      images.forEach((img) => {
        img.addEventListener("error", () => {
          throw new Error("[bindCriticalImages] Image failed: " + img.getAttribute("src"));
        });
        if (img.complete && img.naturalWidth === 0) {
          throw new Error("[bindCriticalImages] Image failed: " + img.getAttribute("src"));
        }
      });
    }

    assertInitial() {
      const product = this.catalog.product(this.selectedId);
      if (this.brandNode.textContent.trim() !== this.catalog.brand) {
        throw new Error("[assertInitial] Brand on the page does not match catalog.");
      }
      if (this.productName.textContent.trim() !== product.name) {
        throw new Error("[assertInitial] Heading does not match catalog.");
      }
      const src = S.Dom.required(this.doc, "[data-track] img").getAttribute("src");
      if (src !== product.image) {
        throw new Error("[assertInitial] Hero image does not match catalog.");
      }
    }

    bind() {
      this.searchInput.addEventListener("input", () => this.onSearchInput());
      this.searchLabel.addEventListener("keydown", (event) => this.onSearchKey(event));
      this.orderButton.addEventListener("click", () => this.onOrderClick());
      this.form.addEventListener("submit", (event) => this.onSubmit(event));
      this.insideButton.addEventListener("click", () => {
        const product = this.selectedProduct();
        this.popover.open(this.insideButton, product.name, product.inside);
      });
      this.nameInput.addEventListener("input", () => this.clearField(this.nameInput, this.errorName));
      this.phoneInput.addEventListener("input", () => this.clearField(this.phoneInput, this.errorPhone));
      this.doc.addEventListener("pointerdown", (event) => this.onPointerDown(event));
      this.doc.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") {
          return;
        }
        this.popover.close();
        this.suggest.hidden = true;
        this.searchInput.setAttribute("aria-expanded", "false");
        if (this.sheet.isOpen()) {
          this.sheet.close();
        }
      });
      window.addEventListener("scroll", () => {
        this.header.classList.toggle("is-stuck", window.scrollY > 8);
      }, { passive: true });
      this.header.classList.toggle("is-stuck", window.scrollY > 8);
    }

    onSegment(value) {
      this.segmentValue = value;
      this.clearQuery();
      this.render({ rebuild: true, animateSlide: false, fly: false });
    }

    onChip(value) {
      this.chipValue = value;
      this.clearQuery();
      this.render({ rebuild: true, animateSlide: false, fly: false });
    }

    onSearchInput() {
      this.query = this.searchInput.value;
      this.suggestIndex = -1;
      this.render({ rebuild: true, animateSlide: false, fly: false });
      this.paintSuggest();
    }

    onSearchKey(event) {
      const items = Array.from(this.suggest.querySelectorAll("button"));
      if (event.key === "ArrowDown" && items.length) {
        event.preventDefault();
        this.suggestIndex = (this.suggestIndex + 1) % items.length;
        items[this.suggestIndex].focus();
        return;
      }
      if (event.key === "ArrowUp" && items.length) {
        event.preventDefault();
        this.suggestIndex = (this.suggestIndex - 1 + items.length) % items.length;
        items[this.suggestIndex].focus();
        return;
      }
      if (event.key === "Enter" && event.target === this.searchInput && this.suggestIndex >= 0 && items[this.suggestIndex]) {
        event.preventDefault();
        items[this.suggestIndex].click();
      }
    }

    onSuggest(product, rect, src) {
      this.pendingFrom = { rect: rect, src: src };
      this.selectedId = product.id;
      this.segmentValue = product.category;
      this.chipValue = "sve";
      this.segmented.set(product.category, false);
      this.chips.set("sve", false);
      this.clearQuery();
      this.render({ rebuild: true, animateSlide: false, fly: true });
    }

    onSlide(index) {
      const list = this.currentList();
      const product = list[index];
      if (!product) {
        throw new Error("[onSlide] No product at index " + index);
      }
      this.selectedId = product.id;
      this.paintProduct(product, true);
      log("onSlide", product.id);
    }

    onQty(event) {
      if (event.blocked) {
        this.toast.show(event.delta > 0 ? "Za više od 12 komada pozovi Unu." : "Najmanje je jedna.");
        return;
      }
      this.qty = event.value;
      this.paintProduct(this.selectedProduct(), false);
    }

    onOrderClick() {
      this.selectedProduct();
      if (this.sheet.isOpen()) {
        throw new Error("[onOrderClick] Sheet is already open.");
      }
      this.popover.close();
      this.orderButton.classList.remove("is-anticipate");
      void this.orderButton.offsetWidth;
      this.orderButton.classList.add("is-anticipate");
      window.setTimeout(() => {
        this.orderButton.classList.remove("is-anticipate");
        this.selectedProduct();
        this.sheet.open(this.orderButton);
        this.nameInput.focus();
      }, S.Dom.reducedMotion() ? 0 : 160);
    }

    onSubmit(event) {
      event.preventDefault();
      if (this.sending) {
        this.toast.show("Porudžbina se već slaže.");
        return;
      }
      const name = this.nameInput.value.trim();
      const phone = this.phoneInput.value.trim();
      const note = this.noteInput.value.trim();
      const nameOk = name.length > 0;
      const phoneOk = S.OrderMessage.validPhone(phone);
      this.errorName.textContent = nameOk ? "" : "Upiši ime.";
      this.errorPhone.textContent = phoneOk ? "" : "Broj treba izgledati kao 061 247 879.";
      this.markInvalid(this.nameInput, !nameOk);
      this.markInvalid(this.phoneInput, !phoneOk);
      if (!nameOk || !phoneOk) {
        this.toast.show("Provjeri ime i telefon.");
        (nameOk ? this.phoneInput : this.nameInput).focus();
        return;
      }
      const message = this.orderMessage.build({
        product: this.selectedProduct(),
        qty: this.qty,
        name: name,
        phone: phone,
        note: note
      });
      this.sheetRoot.dataset.orderUrl = message.url;
      this.playSend(message.url);
    }

    onSheetClose() {
      this.sendTimers.forEach((id) => window.clearTimeout(id));
      this.sendTimers = [];
      if (!this.sending) {
        return;
      }
      this.sending = false;
      this.sendButton.disabled = false;
      this.ring.hide();
      this.restoreSendLabel();
      this.toast.show("Slanje je prekinuto.");
    }

    onEmptyAction(kind) {
      if (kind === "call") {
        window.location.href = this.catalog.telHref();
        return;
      }
      if (kind === "clear") {
        this.clearQuery();
        this.render({ rebuild: true, animateSlide: false, fly: false });
        return;
      }
      if (kind === "chips") {
        this.chipValue = "sve";
        this.chips.set("sve", false);
        this.render({ rebuild: true, animateSlide: false, fly: false });
        return;
      }
      throw new Error("[onEmptyAction] Unknown action " + kind);
    }

    onPointerDown(event) {
      if (!this.searchLabel.contains(event.target)) {
        this.suggest.hidden = true;
        this.searchInput.setAttribute("aria-expanded", "false");
      }
      if (this.popover.isOpen() && !this.popover.contains(event.target) && event.target !== this.insideButton) {
        this.popover.close();
      }
    }

    playSend(url) {
      this.sending = true;
      this.sendButton.disabled = true;
      if (S.Dom.reducedMotion()) {
        this.finishSend(url);
        return;
      }
      const steps = [
        [0.2, "Provjeravam količinu"],
        [0.55, "Slažem poruku"],
        [1, "Otvaram WhatsApp"]
      ];
      steps.forEach((step, index) => {
        const timer = window.setTimeout(() => {
          if (!this.sending) {
            return;
          }
          this.ring.show(step[0]);
          this.sendLabel.textContent = step[1];
          if (index === steps.length - 1) {
            const done = window.setTimeout(() => this.finishSend(url), 280);
            this.sendTimers.push(done);
          }
        }, 280 * index);
        this.sendTimers.push(timer);
      });
    }

    finishSend(url) {
      if (!this.sending) {
        return;
      }
      this.sending = false;
      this.sendButton.disabled = false;
      this.ring.hide();
      this.restoreSendLabel();
      this.toast.show("WhatsApp se otvara.");
      this.sheetRoot.dataset.orderUrl = url;
      const opened = window.open(url, "_blank");
      if (!opened) {
        window.location.href = url;
      }
    }

    restoreSendLabel() {
      const product = this.selectedProduct();
      this.sendLabel.textContent = "Pošalji · " + this.money.format(product.price * this.qty);
    }

    currentList() {
      const query = this.query.trim();
      if (query) {
        if (this.search.fold(query).includes("tort")) {
          this.emptyReason = "torte";
          return [];
        }
        const hits = this.search.matches(query);
        this.emptyReason = hits.length ? "" : "search";
        return hits;
      }
      if (this.segmentValue === "torte") {
        this.emptyReason = "torte";
        return [];
      }
      const list = this.catalog.products.filter((product) => {
        if (product.category !== this.segmentValue) {
          return false;
        }
        if (this.chipValue === "sve") {
          return true;
        }
        return product.tags.indexOf(this.chipValue) !== -1;
      });
      this.emptyReason = list.length ? "" : "filter";
      return list;
    }

    render(options) {
      const query = this.query.trim();
      if (query) {
        this.hint.hidden = false;
        this.hint.textContent = "Pretraga ide kroz cijelu policu.";
      } else {
        this.hint.hidden = true;
        this.hint.textContent = "";
      }
      const list = this.currentList();
      const signature = list.map((product) => product.id).join("|") + "#" + this.emptyReason;
      if (!list.length) {
        this.signature = signature;
        this.selectedId = "";
        this.paintEmpty();
        this.watchImage();
        log("render", "empty " + this.emptyReason);
        return;
      }
      if (options.fly && this.pendingFrom) {
        this.viewport.scrollIntoView({ behavior: "auto", block: "center" });
      }
      if (options.rebuild || signature !== this.signature) {
        this.signature = signature;
        this.carousel.setSlides(list.map((product) => this.buildSlide(product)));
      }
      let index = list.findIndex((product) => product.id === this.selectedId);
      if (index < 0) {
        index = 0;
      }
      this.selectedId = list[index].id;
      this.carousel.setIndex(index, options.animateSlide === true);
      this.paintProduct(list[index], options.fly === true);
      this.watchImage();
      log("render", this.selectedId);
    }

    paintEmpty() {
      this.detail.hidden = true;
      this.badge.hidden = true;
      this.empty.show(this.emptyCopy(), (kind) => this.onEmptyAction(kind));
      this.formula.textContent = "Nema odabira";
      this.sheetFormula.textContent = "Nema odabira";
      this.sheetLine.textContent = "";
      this.previewLabel.textContent = "Ništa nije odabrano";
      this.setTotals(0);
      this.orderButton.disabled = true;
      this.orderButton.textContent = "Odaberi s police";
      this.stack.replaceChildren();
      this.sheetStack.replaceChildren();
      const figure = document.createElement("figure");
      figure.className = "slide";
      figure.dataset.name = this.catalog.brand;
      const img = document.createElement("img");
      img.src = "assets/logo.jpg";
      img.alt = "Logo Sweet Una";
      img.addEventListener("error", () => {
        throw new Error("[paintEmpty] Logo failed to load.");
      });
      figure.append(img);
      this.carousel.setSlides([figure]);
      this.counter.textContent = "Prazno";
    }

    paintProduct(product, fly) {
      const list = this.currentList();
      if (!list.length) {
        throw new Error("[paintProduct] Shelf is empty.");
      }
      const index = list.findIndex((item) => item.id === product.id);
      if (index < 0) {
        throw new Error("[paintProduct] Product is not on the shelf: " + product.id);
      }
      this.empty.hide();
      this.detail.hidden = false;
      this.orderButton.disabled = false;
      this.orderButton.textContent = "Naruči";
      const changedProduct = this.paintedId !== product.id;
      this.paintedId = product.id;
      if (product.badge) {
        this.badge.hidden = false;
        this.badge.textContent = product.badge;
        if (changedProduct) {
          this.popBadge();
        }
      } else {
        this.badge.hidden = true;
      }
      this.productName.textContent = product.name;
      this.productSummary.textContent = product.summary;
      this.unit.textContent = this.money.format(product.price) + " " + product.unitLabel;
      const total = product.price * this.qty;
      const formula = this.money.format(product.price) + " × " + this.qty;
      this.formula.textContent = formula;
      this.sheetFormula.textContent = formula;
      this.sheetLine.textContent = product.name + " × " + this.qty;
      this.previewLabel.textContent = this.qty + " × " + product.name;
      this.sendLabel.textContent = "Pošalji · " + this.money.format(total);
      this.setTotals(total);
      this.paintStack(this.stack, product, this.qty);
      this.paintStack(this.sheetStack, product, this.qty);
      this.counter.textContent = (index + 1) + " / " + list.length;
      if (!fly) {
        this.pendingFrom = null;
        return;
      }
      const pending = this.pendingFrom;
      this.pendingFrom = null;
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (pending) {
            const stage = this.carousel.currentImage();
            if (!stage) {
              throw new Error("[paintProduct] Stage image is missing.");
            }
            this.flight.flyRect(pending.rect, pending.src, stage);
            return;
          }
          const stage = this.carousel.currentImage();
          if (!stage) {
            throw new Error("[paintProduct] Stage image is missing.");
          }
          this.flight.fly(stage, this.frontImage(this.stack));
        });
      });
    }

    paintStack(stack, product, qty) {
      stack.replaceChildren();
      const layers = Math.min(qty, 4);
      for (let depth = layers - 1; depth >= 0; depth -= 1) {
        const img = document.createElement("img");
        img.src = product.image;
        img.alt = "";
        img.style.setProperty("--i", String(depth));
        stack.append(img);
      }
    }

    frontImage(stack) {
      const front = Array.from(stack.querySelectorAll("img")).find((img) => {
        return img.style.getPropertyValue("--i").trim() === "0";
      });
      if (!front) {
        throw new Error("[frontImage] Stack has no front image.");
      }
      return front;
    }

    paintSuggest() {
      const query = this.query.trim();
      this.suggest.replaceChildren();
      if (!query || this.search.fold(query).includes("tort")) {
        this.suggest.hidden = true;
        this.searchInput.setAttribute("aria-expanded", "false");
        return;
      }
      const hits = this.search.matches(query).slice(0, 4);
      if (!hits.length) {
        this.suggest.hidden = true;
        this.searchInput.setAttribute("aria-expanded", "false");
        return;
      }
      hits.forEach((product) => {
        const item = document.createElement("li");
        item.setAttribute("role", "presentation");
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("role", "option");
        const img = document.createElement("img");
        img.src = product.image;
        img.alt = "";
        const name = document.createElement("span");
        name.textContent = product.name;
        const price = document.createElement("span");
        price.textContent = this.money.format(product.price);
        button.append(img, name, price);
        button.addEventListener("click", () => {
          this.onSuggest(product, img.getBoundingClientRect(), img.src);
        });
        item.append(button);
        this.suggest.append(item);
      });
      this.suggest.hidden = false;
      this.searchInput.setAttribute("aria-expanded", "true");
    }

    buildSlide(product) {
      const figure = document.createElement("figure");
      figure.className = "slide";
      figure.dataset.name = product.name;
      const img = document.createElement("img");
      img.src = product.image;
      img.alt = product.alt;
      img.draggable = false;
      img.addEventListener("error", () => {
        throw new Error("[buildSlide] Image failed to load: " + product.image);
      });
      figure.append(img);
      return figure;
    }

    emptyCopy() {
      if (this.emptyReason === "torte") {
        return {
          title: "Torte idu po dogovoru.",
          body: "Na ovoj polici su božićne kutije i kolačići. Tortu Una radi po ukusu, veličini i datumu.",
          actionLabel: "Pozovi Unu",
          kind: "call"
        };
      }
      if (this.emptyReason === "search") {
        return {
          title: "Nema tog na polici.",
          body: "Pokušaj kokos, orah, kutija ili božić.",
          actionLabel: "Očisti pretragu",
          kind: "clear"
        };
      }
      if (this.emptyReason === "filter") {
        return {
          title: "Nema te kombinacije.",
          body: "Na ovoj polici nema odabranog ukusa. Vrati sve ukuse i ostaju stvari koje jesu tu.",
          actionLabel: "Svi ukusi",
          kind: "chips"
        };
      }
      throw new Error("[emptyCopy] Unknown empty reason " + this.emptyReason);
    }

    selectedProduct() {
      if (!this.selectedId) {
        throw new Error("[selectedProduct] Nothing is selected.");
      }
      return this.catalog.product(this.selectedId);
    }

    setTotals(amount) {
      const changed = this.total.set(amount);
      this.sheetTotal.set(amount);
      if (changed) {
        this.bump(this.totalNode.parentElement);
      }
    }

    watchImage() {
      const img = this.carousel.currentImage();
      if (!img) {
        throw new Error("[watchImage] Slide has no image.");
      }
      const done = () => this.viewport.classList.remove("is-waiting");
      const failed = () => {
        throw new Error("[watchImage] Image failed: " + img.getAttribute("src"));
      };
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", failed, { once: true });
      if (!img.complete) {
        this.viewport.classList.add("is-waiting");
        return;
      }
      if (img.naturalWidth === 0) {
        failed();
        return;
      }
      done();
    }

    popBadge() {
      if (S.Dom.reducedMotion()) {
        return;
      }
      this.badge.classList.remove("is-pop");
      void this.badge.offsetWidth;
      this.badge.classList.add("is-pop");
    }

    bump(node) {
      if (S.Dom.reducedMotion()) {
        return;
      }
      node.classList.remove("is-squash");
      void node.offsetWidth;
      node.classList.add("is-squash");
    }

    markInvalid(input, invalid) {
      if (!invalid) {
        input.removeAttribute("aria-invalid");
        input.classList.remove("is-invalid");
        return;
      }
      input.setAttribute("aria-invalid", "true");
      input.classList.remove("is-invalid");
      void input.offsetWidth;
      input.classList.add("is-invalid");
    }

    clearField(input, error) {
      error.textContent = "";
      input.removeAttribute("aria-invalid");
      input.classList.remove("is-invalid");
    }

    clearQuery() {
      this.query = "";
      this.searchInput.value = "";
      this.suggest.hidden = true;
      this.suggest.replaceChildren();
      this.searchInput.setAttribute("aria-expanded", "false");
      this.suggestIndex = -1;
    }
  }

  root.SweetUna.App = App;
  App.boot();
})(window);
