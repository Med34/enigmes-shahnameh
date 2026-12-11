// Lets Node run the TypeScript sources directly (it strips types natively): an extensionless relative
// import such as './clues' resolves to './clues.ts'. Used by `npm run sample`.
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (/^\.{1,2}\//.test(specifier) && !/\.[cm]?[jt]s$/.test(specifier)) {
      try {
        return nextResolve(`${specifier}.ts`, context);
      } catch {
        // not a .ts file: fall through to the default resolution
      }
    }
    return nextResolve(specifier, context);
  },
});
