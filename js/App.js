(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[App] Logger is not loaded.");
  }

  const S = root.SweetUna;
  const log = (method, message) => root.SweetUna.Logger.write(method, message);
  const CART_MARK = "\uD83D\uDED2";

  class App {
    static boot() {
      const need = [
        "Logger", "Dom", "Money", "Catalog", "CATALOG",
        "RollingNumber", "BottomSheet", "Toast", "Popover",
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
      this.cart = {};
      this.sending = false;
      this.sendTimers = [];
    }

    start() {
      log("start", "Sweet Una");
      this.catalog = S.Catalog.load();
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
      this.bind();
      this.paintMenu(this.catalog.products);
      this.paintCart();
      log("start", "ready, cart empty");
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
      this.frames = required("[data-frames]");
      this.menu = required("[data-menu]");
      this.actionBar = required("[data-actionbar]");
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
      if (this.doc.querySelector("[data-search]")) {
        throw new Error("[assertInitial] Search should be gone.");
      }
      if (!this.actionBar.hidden) {
        throw new Error("[assertInitial] Order bar is visible before anything is in the cart.");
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
      this.orderButton.addEventListener("click", () => this.onOrderClick());
      this.form.addEventListener("submit", (event) => this.onSubmit(event));
      this.frames.querySelectorAll("[data-pick]").forEach((frame) => {
        const button = S.Dom.required(frame, "button");
        button.addEventListener("click", () => this.onFrame(frame.getAttribute("data-pick")));
      });
      this.nameInput.addEventListener("input", () => this.clearField(this.nameInput, this.errorName));
      this.phoneInput.addEventListener("input", () => this.clearField(this.phoneInput, this.errorPhone));
      this.doc.addEventListener("pointerdown", (event) => {
        if (this.popover.isOpen() && !this.popover.contains(event.target)) {
          this.popover.close();
        }
      });
      this.doc.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") {
          return;
        }
        this.popover.close();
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
      const row = this.menu.querySelector('[data-id="' + id + '"]');
      if (!row) {
        throw new Error("[onFrame] Menu row missing for " + id);
      }
      this.frames.querySelectorAll(".frame").forEach((node) => {
        node.classList.toggle("is-on", node.getAttribute("data-pick") === id);
      });
      row.scrollIntoView({ block: "center", behavior: S.Dom.reducedMotion() ? "auto" : "smooth" });
      log("onFrame", id);
    }

    addToCart(id) {
      const product = this.catalog.product(id);
      const next = (this.cart[id] || 0) + 1;
      if (next > 12) {
        this.toast.show("Za više od 12 komada pozovi Unu.");
        return;
      }
      this.cart[id] = next;
      this.paintCart();
      log("addToCart", product.id + " " + next);
    }

    takeFromCart(id) {
      if (!this.cart[id]) {
        throw new Error("[takeFromCart] " + id + " is not in the cart.");
      }
      this.cart[id] -= 1;
      if (this.cart[id] === 0) {
        delete this.cart[id];
      }
      this.paintCart();
      log("takeFromCart", id + " " + (this.cart[id] || 0));
    }

    onOrderClick() {
      const items = this.cartItems();
      if (!items.length) {
        throw new Error("[onOrderClick] Cart is empty.");
      }
      if (this.sheet.isOpen()) {
        throw new Error("[onOrderClick] Sheet is already open.");
      }
      this.popover.close();
      this.orderButton.classList.remove("is-anticipate");
      void this.orderButton.offsetWidth;
      this.orderButton.classList.add("is-anticipate");
      window.setTimeout(() => {
        this.orderButton.classList.remove("is-anticipate");
        if (!this.cartItems().length) {
          throw new Error("[onOrderClick] Cart was emptied before the sheet opened.");
        }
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
        items: this.cartItems(),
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
      const items = this.cartItems();
      const total = items.reduce((sum, item) => sum + item.product.price * item.qty, 0);
      this.sendLabel.textContent = "Pošalji · " + this.money.format(total);
    }

    cartItems() {
      return this.catalog.products
        .filter((product) => this.cart[product.id] > 0)
        .map((product) => ({ product: product, qty: this.cart[product.id] }));
    }

    paintMenu(list) {
      this.menu.replaceChildren();
      list.forEach((product) => {
        const row = document.createElement("div");
        row.className = "row";
        row.dataset.id = product.id;
        if (product.image) {
          row.classList.add("has-photo");
          row.append(this.rowMark(product));
        }
        row.append(this.rowCopy(product), this.rowEnd(product));
        this.menu.append(row);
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
      if (Array.isArray(product.inside) && product.inside.length) {
        const inside = document.createElement("button");
        inside.type = "button";
        inside.className = "btn-quiet row-inside";
        inside.textContent = "Šta je unutra";
        inside.addEventListener("click", () => {
          this.popover.open(inside, product.name, product.inside);
        });
        copy.append(inside);
      }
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
      const minus = document.createElement("button");
      minus.type = "button";
      minus.className = "cart-minus";
      minus.dataset.minus = product.id;
      minus.hidden = true;
      minus.textContent = "Manje";
      minus.addEventListener("click", () => this.takeFromCart(product.id));
      const add = document.createElement("button");
      add.type = "button";
      add.className = "cart-btn";
      add.dataset.add = product.id;
      add.setAttribute("aria-pressed", "false");
      const mark = document.createElement("span");
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = CART_MARK;
      const count = document.createElement("span");
      count.className = "cart-count";
      count.dataset.count = product.id;
      count.hidden = true;
      add.append(mark, count);
      add.addEventListener("click", () => this.addToCart(product.id));
      end.append(minus, add);
      return end;
    }

    paintCart() {
      const items = this.cartItems();
      this.menu.querySelectorAll(".row").forEach((row) => {
        const id = row.dataset.id;
        const qty = this.cart[id] || 0;
        const add = S.Dom.required(row, "[data-add]");
        const minus = S.Dom.required(row, "[data-minus]");
        const count = S.Dom.required(row, "[data-count]");
        const product = this.catalog.product(id);
        add.setAttribute("aria-pressed", qty > 0 ? "true" : "false");
        add.setAttribute("aria-label", qty > 0
          ? product.name + " je u košarici, " + qty + ". Dodaj još."
          : "Dodaj " + product.name + " u košaricu");
        minus.hidden = qty === 0;
        minus.setAttribute("aria-label", "Skini " + product.name);
        count.hidden = qty === 0;
        count.textContent = qty > 0 ? String(qty) : "";
        row.classList.toggle("is-in", qty > 0);
      });
      this.sheetStack.hidden = true;
      this.sheetStack.replaceChildren();
      if (!items.length) {
        this.actionBar.hidden = true;
        this.doc.documentElement.classList.remove("has-cart");
        this.formula.textContent = "";
        this.sheetFormula.textContent = "";
        this.sheetLine.textContent = "";
        this.sendLabel.textContent = "Pošalji Unu";
        this.setTotals(0);
        log("paintCart", "empty");
        return;
      }
      const total = items.reduce((sum, item) => sum + item.product.price * item.qty, 0);
      const summary = items.map((item) => item.product.name + " × " + item.qty).join("\n");
      this.actionBar.hidden = false;
      this.doc.documentElement.classList.add("has-cart");
      this.formula.textContent = items.length === 1
        ? items[0].product.name + " × " + items[0].qty
        : this.pieceWord(items.length);
      this.sheetFormula.textContent = this.money.format(total);
      this.sheetLine.textContent = summary;
      this.noteInput.placeholder = items.some((item) => item.product.category === "torte" || item.product.category === "kolaci")
        ? "Ukus, veličina, koji dan"
        : "Npr. preuzimanje u subotu";
      this.restoreSendLabel();
      this.setTotals(total);
      log("paintCart", total + " KM");
    }

    pieceWord(count) {
      if (count === 1) {
        return "1 stavka";
      }
      if (count >= 2 && count <= 4) {
        return count + " stavke";
      }
      return count + " stavki";
    }

    setTotals(amount) {
      const changed = this.total.set(amount);
      this.sheetTotal.set(amount);
      if (changed && amount > 0) {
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
  }

  root.SweetUna.App = App;
  App.boot();
})(window);
