import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { jsBudget } from './js-budget.ts';

/** Random text barely compresses, so this module stays close to 40 KB after gzip. */
const BIG_MODULE = `export default '${randomBytes(20_000).toString('base64url')}${randomBytes(20_000).toString('base64url')}';`;

describe('jsBudget', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'js-budget-'));
    await writeFile(join(root, 'index.html'), '<script type="module" src="/main.js"></script>');
    await writeFile(join(root, 'big.js'), BIG_MODULE);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  async function buildWith(mainJs: string, maxKb: number) {
    await writeFile(join(root, 'main.js'), mainJs);
    return build({ root, configFile: false, logLevel: 'silent', plugins: [jsBudget(maxKb)] });
  }

  it('fails the build when the first screen needs too much JavaScript', async () => {
    const usesBigModuleAtOnce = `import big from './big.js'; console.log(big);`;

    await expect(buildWith(usesBigModuleAtOnce, 20)).rejects.toThrow(/over the limit of 20 KB/);
  });

  it('allows the same code within a larger limit', async () => {
    const usesBigModuleAtOnce = `import big from './big.js'; console.log(big);`;

    await expect(buildWith(usesBigModuleAtOnce, 60)).resolves.toBeDefined();
  });

  it('ignores code that loads later', async () => {
    const loadsBigModuleLater = `import('./big.js').then((big) => console.log(big.default));`;

    await expect(buildWith(loadsBigModuleLater, 20)).resolves.toBeDefined();
  });

  it('counts files that are split off but still needed at the start', async () => {
    const sharesBigModule = `
      import big from './big.js';
      console.log(big);
      import('./later.js');
    `;
    await writeFile(join(root, 'later.js'), `import big from './big.js'; console.log(big, 2);`);

    await expect(buildWith(sharesBigModule, 20)).rejects.toThrow(/over the limit of 20 KB/);
  });
});
