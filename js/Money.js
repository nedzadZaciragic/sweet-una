(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[Money] Logger is not loaded.");
  }

  class Money {
    static format(amount) {
      if (!Number.isInteger(amount) || amount < 0) {
        throw new Error("[format] Expected a whole KM amount, got " + amount);
      }
      return amount + " KM";
    }
  }

  root.SweetUna.Money = Money;
})(window);
