import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { cpSync, renameSync, existsSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'fs';

// Plugin to flatten HTML outputs and copy static assets
function chromeExtensionPlugin(): Plugin {
  return {
    name: 'chrome-extension-flatten',
    closeBundle() {
      const dist = resolve(__dirname, 'dist');

      // Move HTML files from nested dirs to root
      const htmlMappings = [
        ['src/devtools/devtools.html', 'devtools.html'],
        ['src/panel/panel.html', 'panel.html'],
      ];
      for (const [from, to] of htmlMappings) {
        const src = resolve(dist, from);
        const dest = resolve(dist, to);
        if (existsSync(src)) {
          // Read, fix relative paths, then write to new location
          let html = readFileSync(src, 'utf-8');
          // Fix paths like "../../panel.js" -> "./panel.js"
          html = html.replace(/(src|href)="\.\.\/\.\.\//g, '$1="./');
          writeFileSync(dest, html);
          rmSync(src);
        }
      }

      // Clean up empty nested dirs
      try {
        rmSync(resolve(dist, 'src'), { recursive: true, force: true });
      } catch {}

      // Copy manifest.json and icons
      cpSync(resolve(__dirname, 'manifest.json'), resolve(dist, 'manifest.json'));
      const iconsDir = resolve(dist, 'icons');
      if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true });
      cpSync(resolve(__dirname, 'icons'), iconsDir, { recursive: true });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), chromeExtensionPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        devtools: resolve(__dirname, 'src/devtools/devtools.html'),
        panel: resolve(__dirname, 'src/panel/panel.html'),
        background: resolve(__dirname, 'src/background/background.ts'),
        content_script: resolve(__dirname, 'src/content/content_script.ts'),
        injected: resolve(__dirname, 'src/inject/injected.ts'),
        'consoletags-lib': resolve(__dirname, 'src/consoletags-lib/consoletags.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
    target: 'chrome120',
    minify: false,
    sourcemap: process.env.NODE_ENV !== 'production' ? 'inline' : false,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
