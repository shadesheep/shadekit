import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'node:path';
import Vue from '@vitejs/plugin-vue';
import UnoCSS from 'unocss/vite';
import { defineConfig } from 'vite';
import unoConfig from '../uno.config';

/**
 * 网页版构建：直接复用 entrypoints/ 的 Vue 工具页源码与共享模块，
 * 因此扩展工具页的任何改动会自动同步到网页版。仅多一个
 * chrome.storage → localStorage 的 shim（见 web/chrome-shim.ts）。
 *
 * 多页入口：index.html（工具总览）+ 单个工具页。
 */
export default defineConfig({
  root: import.meta.dirname,
  base: './',
  plugins: [Vue(), UnoCSS(unoConfig)],
  resolve: {
    alias: {
      '@entrypoints': fileURLToPath(new URL('../entrypoints', import.meta.url)),
      '~shared': fileURLToPath(new URL('../entrypoints/shared', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        'json-format': resolve(import.meta.dirname, 'json-format.html'),
        'json-diff': resolve(import.meta.dirname, 'json-diff.html'),
        'image-base64': resolve(import.meta.dirname, 'image-base64.html'),
        'code-beautify': resolve(import.meta.dirname, 'code-beautify.html'),
        'mock-data': resolve(import.meta.dirname, 'mock-data.html'),
      },
    },
  },
  server: {
    port: 5174,
  },
});