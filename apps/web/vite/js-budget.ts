import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

/**
 * Fails the build when the first screen needs more than `maxKb` of compressed JavaScript.
 *
 * The first screen needs the entry file and everything it imports, directly or through other files.
 * Code loaded later with `import()`, such as the map, doesn't count.
 */
export function jsBudget(maxKb: number): Plugin {
  return {
    name: 'js-budget',
    apply: 'build',

    writeBundle(_options, bundle) {
      const needed = Object.values(bundle)
        .filter((file) => file.type === 'chunk' && file.isEntry)
        .map((file) => file.fileName);
      let kb = 0;

      // The array grows while we walk it, which also covers imports of imports.
      for (const fileName of needed) {
        const file = bundle[fileName];
        if (file?.type !== 'chunk') continue;

        kb += gzipSync(file.code).length / 1000;
        needed.push(...file.imports.filter((name) => !needed.includes(name)));
      }

      const summary = `The first screen needs ${kb.toFixed(1)} KB of JavaScript (gzip)`;
      if (kb > maxKb) {
        this.error(`${summary}, over the limit of ${maxKb} KB. Load what it can do without later.`);
      }
      this.info(`${summary}. The limit is ${maxKb} KB.`);
    },
  };
}
