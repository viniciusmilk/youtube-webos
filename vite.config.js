import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const previewHosts = ['.e2b.app']

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'webos-file-entry',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'dm-sans.txt',
          source: readFileSync('node_modules/@fontsource-variable/dm-sans/LICENSE'),
        })
        const file = 'dash.mediaplayer.min.js.LICENSE.txt'
        this.emitFile({
          type: 'asset',
          fileName: `assets/${file}`,
          source: readFileSync(`node_modules/dashjs/dist/legacy/umd/${file}`),
        })
      },
      // Packaged webOS apps start at file://. A module script would require CORS.
      transformIndexHtml: {
        order: 'post',
        handler: html =>
          html.replace('<script type="module"', '<script defer').replaceAll(' crossorigin', ''),
      },
    },
  ],
  // Keep ?url a string in dev as well as in the installed app.
  optimizeDeps: { exclude: ['tv-dash'] },
  resolve: {
    alias: {
      'tv-dash': fileURLToPath(new URL('./node_modules/dashjs/dist/legacy/umd', import.meta.url)),
    },
  },
  build: {
    target: 'chrome87', // webOS TV 22
    cssTarget: 'chrome87',
    modulePreload: false,
    rolldownOptions: { output: { format: 'iife', codeSplitting: false } },
    license: { fileName: 'licenses.txt' },
  },
  server: { allowedHosts: previewHosts },
  preview: { allowedHosts: previewHosts },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    restoreMocks: true,
  },
})
