// Makes the MCP server into one file that Node can run: dist-mcp/server.mjs (npm run build:mcp).
import { chmodSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  logLevel: 'warn', publicDir: false,
  ssr: { noExternal: true, target: 'node' },
  plugins: [{ name: 'runnable', closeBundle() { chmodSync('dist-mcp/server.mjs', 0o755) } }],
  build: { ssr: 'mcp/main.js', outDir: 'dist-mcp', emptyOutDir: true, target: 'node20', minify: false, rollupOptions: { output: { entryFileNames: 'server.mjs', inlineDynamicImports: true, banner: '#!/usr/bin/env node' } } },
})
