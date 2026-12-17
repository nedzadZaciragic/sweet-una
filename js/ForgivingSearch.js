(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[ForgivingSearch] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  class ForgivingSearch {
    constructor(products) {
      if (!Array.isArray(products) || products.length === 0) {
        throw new Error("[constructor] Search has no products.");
      }
      this.products = products;
      log("constructor", String(products.length));
    }

    fold(value) {
      if (typeof value !== "string") {
        throw new Error("[fold] Expected text.");
      }
      return value
        .toLocaleLowerCase("bs")
        .replace(/đ/g, "d")
        .replace(/č/g, "c")
        .replace(/ć/g, "c")
        .replace(/š/g, "s")
        .replace(/ž/g, "z")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    }

    score(product, query) {
      const parts = [
        product.name,
        product.line,
        product.summary,
        product.category,
        product.tags.join(" ")
      ];
      if (Array.isArray(product.inside)) {
        parts.push(product.inside.join(" "));
      }
      if (product.badge) {
        parts.push(product.badge);
      }
      const hay = this.fold(parts.join(" "));
      if (hay.includes(query)) {
        return 5;
      }
      const tokens = query.split(/\s+/).filter(Boolean);
      if (tokens.length > 1 && tokens.every((token) => hay.includes(token))) {
        return 3;
      }
      if (tokens.some((token) => token.length >= 3 && hay.includes(token))) {
        return 1;
      }
      return 0;
    }

    matches(query) {
      const folded = this.fold(query).trim();
      if (!folded) {
        throw new Error("[matches] Query is empty.");
      }
      const ranked = this.products
        .map((product, index) => ({ product: product, index: index, score: this.score(product, folded) }))
        .filter((row) => row.score > 0)
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .map((row) => row.product);
      log("matches", folded + " -> " + ranked.length);
      return ranked;
    }
  }

  root.SweetUna.ForgivingSearch = ForgivingSearch;
})(window);
