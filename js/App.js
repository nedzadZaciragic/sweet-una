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
        "RollingNumber", "Stepper", "BottomSheet", "Toast", "Popover",
        "ProgressRing", "OrderMessage"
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
      this.query = "";
      this.selectedId = "torta";
      this.suggestIndex = -1;
      this.sending = false;
      this.sendTimers = [];
      this.signature = "";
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
      this.ring = new S.ProgressRing(this.ringNode);
      this.orderMessage = new S.OrderMessage(this.catalog);
      this.sheet = new S.BottomSheet(this.sheetRoot, () => this.onSheetClose());
      this.stepper = new S.Stepper(this.stepperRoot, (event) => this.onQty(event));
      this.bind();
      this.render();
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
      this.frames = required("[data-frames]");
      this.menu = required("[data-menu]");
      this.miss = required("[data-miss]");
      this.clearButton = required("[data-clear]");
      this.detail = required("[data-detail]");
      this.productSummary = required("[data-product-summary]");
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
      if (images.length < 4) {
        throw new Error("[bindCriticalImages] Expected the logo and the three table photos.");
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
      if (this.brandNode.textContent.trim() !== this.catalog.brand) {
        throw new Error("[assertInitial] Brand on the page does not match catalog.");
      }
      const heading = S.Dom.required(this.doc, "h1").textContent.trim();
      if (heading !== "Una peče kod kuće.") {
        throw new Error("[assertInitial] Heading is not Una's line: " + heading);
      }
      const picks = Array.from(this.frames.querySelectorAll("[data-pick]"));
      const pictured = this.catalog.products.filter((product) => product.pictured);
      if (picks.length !== 3 || pictured.length !== 3) {
        throw new Error("[assertInitial] The table needs the three photos she sent.");
      }
      picks.forEach((frame) => {
        const product = this.catalog.product(frame.getAttribute("data-pick"));
        if (!product.pictured) {
          throw new Error("[assertInitial] Frame is not a photographed product: " + product.id);
        }
        const img = S.Dom.required(frame, "img");
        if (img.getAttribute("src") !== product.image) {
          throw new Error("[assertInitial] Frame image does not match " + product.id);
        }
      });
      const seen = picks.map((frame) => frame.getAttribute("data-pick")).sort().join("|");
      const want = pictured.map((product) => product.id).sort().join("|");
      if (seen !== want) {
        throw new Error("[assertInitial] Frames and catalog photos differ.");
      }
    }

    bind() {
      this.searchInput.addEventListener("input", () => this.onSearchInput());
      this.searchLabel.addEventListener("keydown", (event) => this.onSearchKey(event));
      this.orderButton.addEventListener("click", () => this.onOrderClick());
      this.form.addEventListener("submit", (event) => this.onSubmit(event));
      this.clearButton.addEventListener("click", () => {
        this.clearQuery();
        this.render();
      });
      this.insideButton.addEventListener("click", () => {
        const product = this.selectedProduct();
        const lines = Array.isArray(product.inside) ? product.inside : [];
        if (!lines.length) {
          throw new Error("[bind] Inside list opened for " + product.id);
        }
        this.popover.open(this.insideButton, product.name, lines);
      });
      this.frames.querySelectorAll("[data-pick]").forEach((frame) => {
        const button = S.Dom.required(frame, "button");
        button.addEventListener("click", () => this.onFrame(frame.getAttribute("data-pick")));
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

    onFrame(id) {
      this.catalog.product(id);
      this.selectedId = id;
      this.clearQuery();
      this.render();
      const row = this.menu.querySelector('[data-id="' + id + '"]');
      if (!row) {
        throw new Error("[onFrame] Menu row missing for " + id);
      }
      row.scrollIntoView({ block: "center", behavior: S.Dom.reducedMotion() ? "auto" : "smooth" });
      log("onFrame", id);
    }

    onRow(id) {
      this.selectedId = id;
      this.paintProduct(this.catalog.product(id));
      const frame = this.frameFor(id);
      if (frame) {
        frame.scrollIntoView({ inline: "center", block: "nearest", behavior: S.Dom.reducedMotion() ? "auto" : "smooth" });
      }
      log("onRow", id);
    }

    onSearchInput() {
      this.query = this.searchInput.value;
      this.suggestIndex = -1;
      this.render();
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

    onSuggest(product) {
      this.selectedId = product.id;
      this.clearQuery();
      this.render();
      const row = this.menu.querySelector('[data-id="' + product.id + '"]');
      if (!row) {
        throw new Error("[onSuggest] Menu row missing for " + product.id);
      }
      row.scrollIntoView({ block: "center", behavior: S.Dom.reducedMotion() ? "auto" : "smooth" });
      log("onSuggest", product.id);
    }

    onQty(event) {
      if (event.blocked) {
        this.toast.show(event.delta > 0 ? "Za više od 12 komada pozovi Unu." : "Najmanje je jedna.");
        return;
      }
      this.qty = event.value;
      this.paintProduct(this.selectedProduct());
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
      if (!query) {
        return this.catalog.products.slice();
      }
      return this.search.matches(query);
    }

    render() {
      const list = this.currentList();
      if (!list.length) {
        this.signature = "";
        this.paintMiss();
        log("render", "miss");
        return;
      }
      const signature = list.map((product) => product.id).join("|");
      this.miss.hidden = true;
      this.detail.hidden = false;
      this.orderButton.disabled = false;
      this.orderButton.textContent = "Naruči";
      if (signature !== this.signature) {
        this.signature = signature;
        this.paintMenu(list);
      }
      if (!list.some((product) => product.id === this.selectedId)) {
        this.selectedId = list[0].id;
      }
      this.paintProduct(this.catalog.product(this.selectedId));
      log("render", this.selectedId);
    }

    paintMiss() {
      this.menu.replaceChildren();
      this.miss.hidden = false;
      this.detail.hidden = true;
      this.formula.textContent = "Nema odabira";
      this.sheetFormula.textContent = "Nema odabira";
      this.sheetLine.textContent = "";
      this.previewLabel.textContent = "";
      this.setTotals(0);
      this.orderButton.disabled = true;
      this.orderButton.textContent = "Odaberi s liste";
      this.stack.replaceChildren();
      this.stack.hidden = true;
      this.sheetStack.replaceChildren();
      this.sheetStack.hidden = true;
    }

    paintMenu(list) {
      this.menu.replaceChildren();
      list.forEach((product) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "row";
        button.dataset.id = product.id;
        button.setAttribute("aria-pressed", "false");
        if (product.image) {
          button.classList.add("has-photo");
          button.append(this.rowMark(product));
        }
        button.append(this.rowCopy(product), this.rowEnd(product));
        button.addEventListener("click", () => this.onRow(product.id));
        this.menu.append(button);
      });
      log("paintMenu", String(list.length));
    }

    rowMark(product) {
      if (!product.image) {
        throw new Error("[rowMark] " + product.id + " has no photo.");
      }
      const img = document.createElement("img");
      img.className = "row-thumb";
      img.src = product.image;
      img.alt = "";
      img.addEventListener("error", () => {
        throw new Error("[rowMark] Image failed: " + product.image);
      });
      return img;
    }

    rowCopy(product) {
      const copy = document.createElement("span");
      copy.className = "row-copy";
      const name = document.createElement("span");
      name.className = "row-name";
      name.textContent = product.name;
      const line = document.createElement("span");
      line.className = "row-line";
      line.textContent = product.line;
      copy.append(name, line);
      return copy;
    }

    rowEnd(product) {
      const end = document.createElement("span");
      end.className = "row-end";
      const price = document.createElement("span");
      price.className = "row-price";
      price.textContent = this.money.format(product.price);
      end.append(price);
      if (product.badge) {
        const badge = document.createElement("span");
        badge.className = "flag flag-row";
        badge.textContent = product.badge;
        end.append(badge);
      }
      return end;
    }

    paintProduct(product) {
      this.menu.querySelectorAll(".row").forEach((row) => {
        row.setAttribute("aria-pressed", row.dataset.id === product.id ? "true" : "false");
      });
      this.productSummary.textContent = product.summary;
      const lines = Array.isArray(product.inside) ? product.inside : [];
      this.insideButton.hidden = lines.length === 0;
      const agreed = product.category === "torte" || product.category === "kolaci";
      this.noteInput.placeholder = agreed ? "Ukus, veličina, koji dan" : "Npr. preuzimanje u subotu";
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
      const frame = this.frameFor(product.id);
      this.frames.querySelectorAll(".frame").forEach((node) => {
        node.classList.toggle("is-on", node === frame);
      });
    }

    paintStack(stack, product, qty) {
      stack.replaceChildren();
      if (!product.image) {
        stack.hidden = true;
        return;
      }
      stack.hidden = false;
      const layers = Math.min(qty, 4);
      for (let depth = layers - 1; depth >= 0; depth -= 1) {
        const img = document.createElement("img");
        img.src = product.image;
        img.alt = "";
        img.style.setProperty("--i", String(depth));
        stack.append(img);
      }
    }

    paintSuggest() {
      const query = this.query.trim();
      this.suggest.replaceChildren();
      if (!query) {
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
        if (product.image) {
          const img = document.createElement("img");
          img.src = product.image;
          img.alt = "";
          button.append(img);
        }
        const name = document.createElement("span");
        name.textContent = product.name;
        const price = document.createElement("span");
        price.textContent = this.money.format(product.price);
        button.append(name, price);
        button.addEventListener("click", () => this.onSuggest(product));
        item.append(button);
        this.suggest.append(item);
      });
      this.suggest.hidden = false;
      this.searchInput.setAttribute("aria-expanded", "true");
    }

    frameFor(id) {
      return this.frames.querySelector('[data-pick="' + id + '"]');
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
