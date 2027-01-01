// Builds the two versions to compare with: dist-eval/plain.mjs
import { defineConfig } from 'vite'
export default defineConfig({ logLevel: 'error', publicDir: false, ssr: { noExternal: true, target: 'node' }, build: { ssr: 'eval/plain.js', outDir: 'dist-eval', emptyOutDir: true, target: 'node20', minify: false, rollupOptions: { output: { entryFileNames: 'plain.mjs', inlineDynamicImports: true } } } })
