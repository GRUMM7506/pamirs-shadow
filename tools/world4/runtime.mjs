import { URL } from "node:url";
// Run with Node 24 --experimental-transform-types. Resolve game imports as Vite does.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
registerHooks({
  resolve(name, context, next) {
    if (name.startsWith(".") && context.parentURL?.endsWith(".ts")) {
      for (const suffix of [".ts", "/index.ts"]) {
        const url = new URL(name + suffix, context.parentURL);
        if (existsSync(url)) return { url: url.href, shortCircuit: true };
      }
    }
    return next(name, context);
  },
});
