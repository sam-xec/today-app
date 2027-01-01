import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * After each build, writes dist/sw.js with the list of files to keep offline
 * and a build id made from their contents. A new build means a new id,
 * which is how phones notice there is an update.
 */
function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'today-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
        .map((entry) => relative(outDir, join(entry.parentPath, entry.name)))
        .sort();
      const source = readFileSync('sw/sw.js', 'utf8');
      const hash = createHash('sha256').update(source);
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)));
      const build = hash.digest('hex').slice(0, 10);
      writeFileSync(
        join(outDir, 'sw.js'),
        source.replace("'__BUILD__'", `'${build}'`).replace("['__FILES__']", JSON.stringify(files)),
      );
    },
  };
}

export default defineConfig({
  base: '/today-app/',
  plugins: [react(), serviceWorker()],
  test: { include: ['src/**/*.test.ts'] },
});
