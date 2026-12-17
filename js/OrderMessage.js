(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[OrderMessage] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class OrderMessage {
    constructor(catalog) {
      if (!catalog || !catalog.phoneE164) {
        throw new Error("[constructor] Missing phone.");
      }
      this.phoneE164 = catalog.phoneE164;
    }

    static validPhone(value) {
      if (typeof value !== "string") {
        return false;
      }
      const digits = value.replace(/[^\d+]/g, "");
      return /^(?:\+?387|0)6\d{7}$/.test(digits);
    }

    build(order) {
      if (!Array.isArray(order.items) || order.items.length === 0) {
        throw new Error("[build] Cart is empty.");
      }
      if (!order.name || order.name.trim() === "") {
        throw new Error("[build] Name is empty.");
      }
      if (!OrderMessage.validPhone(order.phone)) {
        throw new Error("[build] Phone is invalid.");
      }
      const lines = ["Zdravo Una, narudžba sa stranice Sweet Una:"];
      let total = 0;
      order.items.forEach((item) => {
        if (!item.product) {
          throw new Error("[build] Cart line has no product.");
        }
        if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 12) {
          throw new Error("[build] Quantity is out of range for " + item.product.id);
        }
        const lineTotal = item.product.price * item.qty;
        total += lineTotal;
        lines.push(item.product.name + " × " + item.qty + " = " + lineTotal + " KM");
      });
      lines.push("Ukupno: " + total + " KM");
      lines.push("Ime: " + order.name.trim());
      lines.push("Telefon: " + order.phone.trim());
      if (order.note && order.note.trim() !== "") {
        lines.push("Napomena: " + order.note.trim());
      }
      lines.push("Javite mi kada mogu preuzeti.");
      const text = lines.join("\n");
      const url = "https://wa.me/" + this.phoneE164 + "?text=" + encodeURIComponent(text);
      log("build", order.items.length + " lines = " + total);
      return { text: text, url: url, total: total };
    }
  }

  root.SweetUna.OrderMessage = OrderMessage;
})(window);
