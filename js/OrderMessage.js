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
      const qty = order.qty;
      if (!Number.isInteger(qty) || qty < 1 || qty > 12) {
        throw new Error("[build] Quantity is out of range.");
      }
      if (!order.product) {
        throw new Error("[build] No product.");
      }
      if (!order.name || order.name.trim() === "") {
        throw new Error("[build] Name is empty.");
      }
      if (!OrderMessage.validPhone(order.phone)) {
        throw new Error("[build] Phone is invalid.");
      }
      const total = order.product.price * qty;
      const lines = [
        "Zdravo Una, narudžba sa stranice Sweet Una:",
        order.product.name + " × " + qty + " = " + total + " KM",
        "Ukupno: " + total + " KM",
        "Ime: " + order.name.trim(),
        "Telefon: " + order.phone.trim()
      ];
      if (order.note && order.note.trim() !== "") {
        lines.push("Napomena: " + order.note.trim());
      }
      lines.push("Javi mi kada mogu preuzeti.");
      const text = lines.join("\n");
      const url = "https://wa.me/" + this.phoneE164 + "?text=" + encodeURIComponent(text);
      log("build", order.product.id + " x" + qty + " = " + total);
      return { text: text, url: url, total: total };
    }
  }

  root.SweetUna.OrderMessage = OrderMessage;
})(window);
