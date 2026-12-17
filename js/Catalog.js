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
        id: "torta",
        name: "Torta",
        price: 70,
        category: "torte",
        unitLabel: "po torti",
        pictured: false,
        tags: ["torta"],
        line: "Cijela torta. Ukus i veličina idu u napomenu.",
        summary: "Ovo pravi stalno, ne samo za praznik. U napomenu upiši ukus, veličinu i dan, pa Una potvrdi."
      },
      {
        id: "kolac",
        name: "Kolač",
        price: 36,
        category: "kolaci",
        unitLabel: "po kolaču",
        pictured: false,
        tags: ["kolač"],
        line: "Iz kalupa, za kuću ili goste. Ukus po dogovoru.",
        summary: "Kolač iz kalupa. Napiši ukus i koliko vas je, Una ti javi kad je gotov."
      },
      {
        id: "pladanj-kolacica",
        name: "Pladanj kolačića",
        price: 28,
        category: "kolacici",
        unitLabel: "po pladnju",
        pictured: true,
        tags: ["kolačići", "čokolada"],
        line: "Čokoladni kolačići, izneseni onako kako stoje.",
        image: "assets/pladanj.jpg",
        alt: "Pladanj čokoladnih kolačića na stolu, s karticom Sweet Una i teglom za kolačiće iza",
        summary: "Pun pladanj čokoladnih kolačića, istih onih sa slike, kad neko svrati.",
        inside: ["Čokoladni kolačići"]
      },
      {
        id: "poklon-kutija",
        name: "Poklon kutija",
        price: 45,
        category: "kutije",
        unitLabel: "po kutiji",
        pictured: true,
        tags: ["kutija", "poklon", "čokolada"],
        line: "Miješano i spakovano, za nositi.",
        image: "assets/poklon-kutija.jpg",
        alt: "Otvorena poklon kutija: keksi u šećeru, čokoladne kocke, bijela glazura, sezam kuglice i kartica na poklopcu",
        summary: "Kutija za poklon. Unutra je miješano, spakovano, s karticom na poklopcu.",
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
        id: "bozicna-kutija",
        name: "Božićna kutija",
        price: 55,
        category: "kutije",
        unitLabel: "po kutiji",
        pictured: true,
        badge: "Decembar",
        tags: ["božić", "kutija", "čokolada", "orah", "kokos"],
        line: "Samo decembar. Miješana kutija sa stola.",
        image: "assets/bozicna-kutija.jpg",
        alt: "Otvorena božićna kutija: čokoladni kolačići, brownie s orahom, kokos, kuglice i keksi s posipom",
        summary: "Praznična kutija sa stola. Čokoladni kolačići, brownie s orahom, kokos, kuglice, keksi s posipom i čokoladne pločice.",
        inside: [
          "Čokoladni kolačići",
          "Brownie s orahom",
          "Kokos štapić",
          "Čokoladne kuglice",
          "Keksi s posipom",
          "Čokoladne pločice"
        ]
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
        ["id", "name", "category", "unitLabel", "line", "summary"].forEach((key) => {
          if (typeof product[key] !== "string" || product[key].trim() === "") {
            throw new Error("[assert] " + product.id + " is missing " + key);
          }
        });
        if (!Number.isInteger(product.price) || product.price <= 0) {
          throw new Error("[assert] Price must be a positive whole KM amount for " + product.id);
        }
        const categories = { kutije: true, kolacici: true, torte: true, kolaci: true };
        if (!categories[product.category]) {
          throw new Error("[assert] Unknown category " + product.category);
        }
        if (typeof product.pictured !== "boolean") {
          throw new Error("[assert] " + product.id + " needs pictured true or false.");
        }
        if (product.pictured) {
          if (!/^assets\/[a-z0-9-]+\.jpg$/.test(product.image)) {
            throw new Error("[assert] Unexpected image path " + product.image);
          }
          if (typeof product.alt !== "string" || product.alt.trim() === "") {
            throw new Error("[assert] " + product.id + " is missing alt.");
          }
          if (!Array.isArray(product.inside) || product.inside.length === 0) {
            throw new Error("[assert] " + product.id + " has no inside list.");
          }
        } else if (product.image || product.alt || product.inside) {
          throw new Error("[assert] " + product.id + " has no photo, so it cannot carry an image or an inside list.");
        }
        if (Array.isArray(product.inside)) {
          product.inside.forEach((line) => {
            if (typeof line !== "string" || line.trim() === "") {
              throw new Error("[assert] Empty inside line on " + product.id);
            }
          });
        }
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
