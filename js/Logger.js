(function (root) {
  "use strict";

  class Logger {
    static write(method, message) {
      if (!method) {
        throw new Error("[write] Method name is required.");
      }
      console.log("[" + method + "] " + message);
    }
  }

  root.SweetUna = { Logger: Logger };
})(window);
