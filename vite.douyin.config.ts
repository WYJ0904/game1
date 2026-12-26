import path from 'node:path';
import { defineConfig } from 'vite';

/**
 * Independent library build for the Douyin Canvas 2D detail engine bundle.
 * Emits a single self-contained ES module at dist-douyin/detail/assets/engine.js
 * reusing 100% of the pure Case 001 data pack and deduction/workbench engines.
 * Never touches dist/ or the standalone React web build.
 */
const outDir = process.env.DOUYIN_OUT_DIR || 'dist-douyin';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  publicDir: false,
  build: {
    outDir: `${outDir}/detail/assets`,
    emptyOutDir: false,
    sourcemap: false,
    target: 'es2020',
    minify: true,
    lib: {
      entry: path.resolve(import.meta.dirname, 'douyin/core/engine.ts'),
      formats: ['es'],
      fileName: () => 'engine.js',
    },
    rolldownOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
});
