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
        id: "jagode",
        name: "Jagode i bijela čokolada",
        price: 70,
        category: "torte",
        unitLabel: "po torti",
        pictured: true,
        tags: ["torta", "jagode"],
        line: "Torta s jagodama i bijelom čokoladom. Za proslavu i goste.",
        image: "assets/torta-jagode.jpg",
        alt: "Torta s jagodama i bijelom čokoladom"
      },
      {
        id: "orasi",
        name: "Torta s orasima",
        price: 70,
        category: "torte",
        unitLabel: "po torti",
        pictured: true,
        tags: ["torta", "orasi"],
        line: "Bijela torta s orasima. Uz kavu, kad dođu gosti.",
        image: "assets/torta-orasi-bijela.jpg",
        alt: "Bijela torta s orasima"
      },
      {
        id: "rodjendan",
        name: "Rođendanska torta",
        price: 70,
        category: "torte",
        unitLabel: "po torti",
        pictured: true,
        tags: ["torta", "rođendan"],
        line: "Rođendanska torta s orasima. Napišite kome je i koji dan.",
        image: "assets/torta-rodjendanska.jpg",
        alt: "Rođendanska torta s orasima"
      },
      {
        id: "bijela-glazura",
        name: "Bijela glazura",
        price: 70,
        category: "torte",
        unitLabel: "po torti",
        pictured: true,
        tags: ["torta", "jagode"],
        line: "Torta s bijelom glazurom i jagodama. Za kavu ili poklon.",
        image: "assets/torta-bijela-glazura.jpg",
        alt: "Torta s bijelom glazurom i jagodama"
      },
      {
        id: "pladanj-kolacica",
        name: "Pladanj kolačića",
        price: 28,
        category: "kolacici",
        unitLabel: "po pladnju",
        pictured: true,
        tags: ["kolačići"],
        line: "Pladanj kolačića za goste.",
        image: "assets/pladanj.jpg",
        alt: "Pladanj kolačića"
      },
      {
        id: "poklon-kutija",
        name: "Poklon kutija",
        price: 45,
        category: "kutije",
        unitLabel: "po kutiji",
        pictured: true,
        tags: ["kutija", "poklon"],
        line: "Miješana kutija za poklon.",
        image: "assets/poklon-kutija.jpg",
        alt: "Poklon kutija kolačića"
      },
      {
        id: "bozicna-kutija",
        name: "Božićna kutija",
        price: 55,
        category: "kutije",
        unitLabel: "po kutiji",
        pictured: true,
        badge: "Decembar",
        tags: ["božić", "kutija"],
        line: "Božićna kutija, samo u decembru.",
        image: "assets/bozicna-kutija.jpg",
        alt: "Božićna kutija kolačića"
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
        ["id", "name", "category", "unitLabel", "line"].forEach((key) => {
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
        } else if (product.image || product.alt) {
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
