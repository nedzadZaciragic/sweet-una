(function (root) {
  "use strict";

  if (!root.SweetUna || !root.SweetUna.Logger) {
    throw new Error("[Catalog] Logger is not loaded.");
  }

  const log = (method, message) => root.SweetUna.Logger.write(method, message);

  const CATALOG = {
    brand: "Sweet Una",
    phoneDisplay: "061 247 879",
    phoneE164: "38761247879",
    products: [
      {
        id: "bozicna-kutija",
        name: "Božićna kutija",
        price: 55,
        category: "kutije",
        unitLabel: "po kutiji",
        badge: "Božić",
        tags: ["čokolada", "orah", "kokos", "božić"],
        image: "assets/bozicna-kutija.jpg",
        alt: "Otvorena božićna kutija: čokoladni kolačići, brownie s orahom, kokos, kuglice i keksi s posipom",
        summary: "Mješovita praznična kutija sa stola: čokoladni kolačići, brownie s orahom, kokos štapić, čokoladne kuglice, keksi s posipom i čokoladne pločice.",
        inside: [
          "Čokoladni kolačići",
          "Brownie s orahom",
          "Kokos štapić",
          "Čokoladne kuglice",
          "Keksi s posipom",
          "Čokoladne pločice"
        ]
      },
      {
        id: "poklon-kutija",
        name: "Poklon kutija",
        price: 45,
        category: "kutije",
        unitLabel: "po kutiji",
        tags: ["čokolada", "poklon"],
        image: "assets/poklon-kutija.jpg",
        alt: "Poklon kutija miješanih kolačića, kocki i kuglica, s karticom na poklopcu",
        summary: "Zatvorena kutija za poklon. Unutra su keksi u šećeru, čokoladne kocke, kocke s bijelom glazurom, sezam kuglice, keksi s posipom i voćni kolačići.",
        inside: [
          "Keksi u šećeru",
          "Čokoladne kocke",
          "Kocke s bijelom glazurom",
          "Kuglice u sezamu",
          "Keksi s posipom",
          "Voćni kolačići"
        ]
      },
      {
        id: "pladanj-kolacica",
        name: "Pladanj kolačića",
        price: 28,
        category: "kolacici",
        unitLabel: "po pladnju",
        tags: ["čokolada"],
        image: "assets/pladanj.jpg",
        alt: "Pladanj pun čokoladnih kolačića",
        summary: "Pun pladanj čokoladnih kolačića, istih onih koji stoje na stolu kad neko svrati.",
        inside: ["Čokoladni kolačići"]
      }
    ]
  };

  class Catalog {
    constructor(data) {
      this.brand = data.brand;
      this.phoneDisplay = data.phoneDisplay;
      this.phoneE164 = data.phoneE164;
      this.products = data.products;
      this.assert();
      log("constructor", this.brand + " " + this.products.length);
    }

    static load() {
      if (!root.SweetUna.CATALOG) {
        throw new Error("[load] Catalog data is missing.");
      }
      return new Catalog(root.SweetUna.CATALOG);
    }

    assert() {
      if (typeof this.brand !== "string" || this.brand.trim() === "") {
        throw new Error("[assert] Brand is missing.");
      }
      if (!/^3876\d{7}$/.test(this.phoneE164)) {
        throw new Error("[assert] phoneE164 is not a Bosnian mobile: " + this.phoneE164);
      }
      const national = "0" + this.phoneE164.slice(3);
      if (this.phoneDisplay.replace(/\s/g, "") !== national) {
        throw new Error("[assert] Display phone does not match E164.");
      }
      if (!Array.isArray(this.products) || this.products.length === 0) {
        throw new Error("[assert] Catalog has no products.");
      }
      const ids = {};
      this.products.forEach((product) => {
        if (ids[product.id]) {
          throw new Error("[assert] Duplicate id " + product.id);
        }
        ids[product.id] = true;
        ["id", "name", "category", "unitLabel", "image", "alt", "summary"].forEach((key) => {
          if (typeof product[key] !== "string" || product[key].trim() === "") {
            throw new Error("[assert] " + product.id + " is missing " + key);
          }
        });
        if (!Number.isInteger(product.price) || product.price <= 0) {
          throw new Error("[assert] Price must be a positive whole KM amount for " + product.id);
        }
        if (product.category !== "kutije" && product.category !== "kolacici") {
          throw new Error("[assert] Unknown category " + product.category);
        }
        if (!/^assets\/[a-z0-9-]+\.jpg$/.test(product.image)) {
          throw new Error("[assert] Unexpected image path " + product.image);
        }
        if (!Array.isArray(product.inside) || product.inside.length === 0) {
          throw new Error("[assert] " + product.id + " has no inside list.");
        }
        product.inside.forEach((line) => {
          if (typeof line !== "string" || line.trim() === "") {
            throw new Error("[assert] Empty inside line on " + product.id);
          }
        });
        if (!Array.isArray(product.tags) || product.tags.length === 0) {
          throw new Error("[assert] " + product.id + " has no tags.");
        }
        if (product.badge !== undefined && (typeof product.badge !== "string" || product.badge.trim() === "")) {
          throw new Error("[assert] Empty badge on " + product.id);
        }
      });
    }

    product(id) {
      const found = this.products.find((item) => item.id === id);
      if (!found) {
        throw new Error("[product] Unknown id " + id);
      }
      return found;
    }

    telHref() {
      return "tel:+" + this.phoneE164;
    }
  }

  root.SweetUna.CATALOG = CATALOG;
  root.SweetUna.Catalog = Catalog;
})(window);
