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
        "Logger", "Dom", "Money", "Catalog", "CATALOG",
        "RollingNumber", "BottomSheet", "Toast", "ProgressRing", "OrderMessage"
      ];
      need.forEach((name) => {
        if (!root.SweetUna[name]) {
          throw new Error("[boot] Missing " + name);
        }
      });
      const app = new App(document);
      root.SweetUna.app = app;
      app.start();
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
      this.ring = new S.ProgressRing(this.ringNode);
      this.orderMessage = new S.OrderMessage(this.catalog);
      this.sheet = new S.BottomSheet(this.sheetRoot, () => this.onSheetClose());
      this.bind();
      this.paintMenu(this.catalog.products.filter((product) => product.category !== "torte"));
      this.paintCart();
      log("start", "ready");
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
    }

    bindCriticalImages() {
      this.doc.querySelectorAll("[data-critical]").forEach((img) => {
        const note = () => log("bindCriticalImages", "Image failed: " + img.getAttribute("src"));
        img.addEventListener("error", note);
        if (img.complete && img.naturalWidth === 0) {
          note();
        }
      });
    }

    assertInitial() {
      if (this.brandNode.textContent.trim() !== this.catalog.brand) {
        throw new Error("[assertInitial] Brand on the page does not match catalog.");
      }
      const hero = S.Dom.required(this.doc, ".hero-photo");
      const heroCake = this.catalog.product("jagode");
      if (hero.getAttribute("src") !== heroCake.image) {
        throw new Error("[assertInitial] Hero image is not the strawberry cake.");
      }
      const cards = Array.from(this.doc.querySelectorAll("[data-cake]"));
      const cakes = this.catalog.products.filter((product) => product.category === "torte");
      if (cards.length !== cakes.length) {
        throw new Error("[assertInitial] Cake cards do not match the catalog.");
      }
      cards.forEach((card) => {
        const product = this.catalog.product(card.getAttribute("data-cake"));
        if (product.category !== "torte") {
          throw new Error("[assertInitial] Card is not a cake: " + product.id);
        }
        const img = S.Dom.required(card, "img");
        if (img.getAttribute("src") !== product.image) {
          throw new Error("[assertInitial] Cake image does not match " + product.id);
        }
        const title = S.Dom.required(card, "h3").textContent.trim();
        if (title !== product.name) {
          throw new Error("[assertInitial] Cake title does not match " + product.id);
        }
      });
      if (!this.actionBar.hidden) {
        throw new Error("[assertInitial] Order bar is visible before anything is chosen.");
      }
    }

    bind() {
      this.orderButton.addEventListener("click", () => this.openOrder());
      this.form.addEventListener("submit", (event) => this.onSubmit(event));
      this.doc.querySelectorAll("[data-want]").forEach((button) => {
        button.addEventListener("click", () => this.onWant(button.getAttribute("data-want")));
      });
      this.doc.querySelectorAll("[data-minus]").forEach((button) => {
        button.addEventListener("click", () => this.takeFromCart(button.getAttribute("data-minus")));
      });
      this.nameInput.addEventListener("input", () => this.clearField(this.nameInput, this.errorName));
      this.phoneInput.addEventListener("input", () => this.clearField(this.phoneInput, this.errorPhone));
      this.doc.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && this.sheet.isOpen()) {
          this.sheet.close();
        }
      });
      window.addEventListener("scroll", () => {
        this.header.classList.toggle("is-stuck", window.scrollY > 8);
      }, { passive: true });
      this.header.classList.toggle("is-stuck", window.scrollY > 8);
    }

    onWant(id) {
      const product = this.catalog.product(id);
      this.addToCart(id, false);
      this.writeNote(product.name);
      this.paintCart();
      this.openOrder();
      log("onWant", product.id);
    }

    writeNote(name) {
      const current = this.noteInput.value.trim();
      if (current.indexOf(name) !== -1) {
        return;
      }
      this.noteInput.value = current ? current + "\n" + name : name;
    }

    addToCart(id, paint) {
      const product = this.catalog.product(id);
      const next = (this.cart[id] || 0) + 1;
      if (next > 12) {
        this.toast.show("Za više od 12 komada pozovite Unu.");
        return;
      }
      this.cart[id] = next;
      if (paint !== false) {
        this.paintCart();
      }
      log("addToCart", product.id + " " + next);
    }

    takeFromCart(id) {
      if (!this.cart[id]) {
        log("takeFromCart", id + " was already empty");
        return;
      }
      this.cart[id] -= 1;
      if (this.cart[id] === 0) {
        delete this.cart[id];
      }
      this.paintCart();
      log("takeFromCart", id + " " + (this.cart[id] || 0));
    }

    openOrder() {
      if (this.sheet.isOpen()) {
        this.noteInput.focus();
        return;
      }
      this.orderButton.classList.remove("is-anticipate");
      void this.orderButton.offsetWidth;
      this.orderButton.classList.add("is-anticipate");
      window.setTimeout(() => {
        this.orderButton.classList.remove("is-anticipate");
        this.sheet.open(this.orderButton);
        if (this.noteInput.value.trim()) {
          this.nameInput.focus();
        } else {
          this.noteInput.focus();
        }
      }, S.Dom.reducedMotion() ? 0 : 160);
    }

    onSubmit(event) {
      event.preventDefault();
      if (this.sending) {
        this.toast.show("Narudžba se već šalje.");
        return;
      }
      const items = this.cartItems();
      if (!items.length) {
        this.toast.show("Prvo odaberite tortu ili kutiju.");
        return;
      }
      const name = this.nameInput.value.trim();
      const phone = this.phoneInput.value.trim();
      const note = this.noteInput.value.trim();
      const nameOk = name.length > 0;
      const phoneOk = S.OrderMessage.validPhone(phone);
      this.errorName.textContent = nameOk ? "" : "Upišite ime.";
      this.errorPhone.textContent = phoneOk ? "" : "Broj treba izgledati kao 061 247 879.";
      this.markInvalid(this.nameInput, !nameOk);
      this.markInvalid(this.phoneInput, !phoneOk);
      if (!nameOk || !phoneOk) {
        this.toast.show("Provjerite ime i telefon.");
        (nameOk ? this.phoneInput : this.nameInput).focus();
        return;
      }
      const message = this.orderMessage.build({
        items: items,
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
      const total = this.cartItems().reduce((sum, item) => sum + item.product.price * item.qty, 0);
      this.sendLabel.textContent = total > 0
        ? "Pošalji Uni · " + this.money.format(total)
        : "Pošalji Uni";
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
        row.className = "row has-photo";
        row.dataset.id = product.id;
        const img = document.createElement("img");
        img.className = "row-thumb";
        img.src = product.image;
        img.alt = "";
        const copy = document.createElement("span");
        copy.className = "row-copy";
        const name = document.createElement("span");
        name.className = "row-name";
        name.textContent = product.name;
        const line = document.createElement("span");
        line.className = "row-line";
        line.textContent = product.line;
        copy.append(name, line);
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
        add.textContent = "Dodaj";
        add.addEventListener("click", () => this.addToCart(product.id));
        const count = document.createElement("span");
        count.className = "cart-count";
        count.dataset.count = product.id;
        count.hidden = true;
        end.append(minus, add, count);
        row.append(img, copy, end);
        this.menu.append(row);
      });
      log("paintMenu", String(list.length));
    }

    paintCart() {
      const items = this.cartItems();
      this.menu.querySelectorAll(".row").forEach((row) => {
        const id = row.dataset.id;
        const qty = this.cart[id] || 0;
        const product = this.catalog.product(id);
        const add = S.Dom.required(row, "[data-add]");
        const minus = S.Dom.required(row, "[data-minus]");
        const count = S.Dom.required(row, "[data-count]");
        add.setAttribute("aria-label", "Dodaj " + product.name);
        minus.hidden = qty === 0;
        minus.setAttribute("aria-label", "Skini " + product.name);
        count.hidden = qty === 0;
        count.textContent = qty > 0 ? String(qty) : "";
        row.classList.toggle("is-in", qty > 0);
      });
      this.doc.querySelectorAll("[data-cake]").forEach((card) => {
        const id = card.getAttribute("data-cake");
        const qty = this.cart[id] || 0;
        const minus = S.Dom.required(card, "[data-minus]");
        const want = S.Dom.required(card, "[data-want]");
        minus.hidden = qty === 0;
        want.setAttribute("aria-pressed", qty > 0 ? "true" : "false");
        card.classList.toggle("is-in", qty > 0);
      });
      this.sheetStack.hidden = true;
      if (!items.length) {
        this.actionBar.hidden = true;
        this.doc.documentElement.classList.remove("has-cart");
        this.formula.textContent = "";
        this.sheetFormula.textContent = "";
        this.sheetLine.textContent = "";
        this.sendLabel.textContent = "Pošalji Uni";
        this.setTotals(0);
        log("paintCart", "empty");
        return;
      }
      const total = items.reduce((sum, item) => sum + item.product.price * item.qty, 0);
      this.actionBar.hidden = false;
      this.doc.documentElement.classList.add("has-cart");
      const summary = items.map((item) => item.product.name + " × " + item.qty).join("\n");
      this.formula.textContent = items.length === 1
        ? items[0].product.name + " × " + items[0].qty
        : items.length + (items.length >= 5 ? " stavki" : " stavke");
      this.sheetFormula.textContent = this.money.format(total);
      this.sheetLine.textContent = summary;
      this.restoreSendLabel();
      this.setTotals(total);
      log("paintCart", total + " KM");
    }

    setTotals(amount) {
      const changed = this.total.set(amount);
      this.sheetTotal.set(amount);
      if (changed && amount > 0) {
        this.bump(this.totalNode.parentElement);
      }
    }

    bump(node) {
      if (!node || S.Dom.reducedMotion()) {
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
