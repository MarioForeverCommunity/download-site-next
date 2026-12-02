// import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Markdown from 'unplugin-vue-markdown/vite'
import { resolve } from 'path'
import { execSync } from 'node:child_process'
import viteCompression from 'vite-plugin-compression'
import { constants } from 'zlib'

// Full commit hash of the build, so the deployed site can link to exactly the
// source it was built from. Falls back to an empty string when the build runs
// outside a git checkout (e.g. a source archive).
function readCommitHash() {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  define: {
    BUILD_TIME: JSON.stringify(new Date()),
    COMMIT_HASH: JSON.stringify(readCommitHash())
  },
  plugins: [
    vue({
      include: [/\.vue$/, /\.md$/]
    }),
    Markdown({
      markdownItOptions: { breaks: true },
      markdownItSetup(md) {
        // 外链自动在新窗口打开
        const defaultLinkRender = md.renderer.rules.link_open ||
          ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
        md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
          const href = tokens[idx].attrGet('href')
          if (href && /^https?:\/\//.test(href)) {
            tokens[idx].attrSet('target', '_blank')
            tokens[idx].attrSet('rel', 'noopener noreferrer')
          }
          return defaultLinkRender(tokens, idx, options, env, self)
        }
      }
    }),
    viteCompression({
      algorithm: 'gzip',
      ext: '.gz',
      threshold: 5120,
      deleteOriginFile: false,
      compressionOptions: {
        level: 9
      }
    }),
    viteCompression({
      algorithm: 'brotliCompress',
      ext: '.br',
      threshold: 5120,
      deleteOriginFile: false,
      compressionOptions: {
        params: {
          [constants.BROTLI_PARAM_QUALITY]: 11
        }
      }
    }),
  ],
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        index: resolve(".", "index.html"),
        "mf-games": resolve(".", "mf-games.html"),
        "mw-levels": resolve(".", "mw-levels.html"),
        "mwr-levels": resolve(".", "mwr-levels.html"),
        "assets": resolve(".", "assets.html"),
        "mario-worker": resolve(".", "mario-worker.html"),
        softendo: resolve(".", "softendo.html"),
        engines: resolve(".", "engines.html"),
        about: resolve(".", "about.html"),
      },
      output: {
        chunkFileNames: "js/[name]-[hash].js",
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: "[ext]/[name]-[hash].[ext]",
        manualChunks(id) {
          if (id.includes('node_modules/vue/')) {
            return 'vue-vendor'
          }
          if (id.includes('node_modules/@floating-ui/') || id.includes('node_modules/vue3-carousel/')) {
            return 'ui-vendor'
          }
          if (id.includes('node_modules/js-yaml/') || id.includes('node_modules/axios/')) {
            return 'utils-vendor'
          }
          // Font Awesome is shared by both interfaces and changes far less often
          // than the pages that use it, so it gets its own cacheable chunk.
          if (id.includes('node_modules/@fortawesome/')) {
            return 'fontawesome'
          }
        }
      }
    },
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true
      },
    },
    // The only chunk above 500 kB is the lazily imported opencc `cn2t`
    // dictionary; it is fetched only for a Traditional Chinese interface.
    chunkSizeWarningLimit: 1200,
    cssCodeSplit: true,
    assetsInlineLimit: 8192,
    reportCompressedSize: true,
    sourcemap: false
  },
  optimizeDeps: {
    include: [
      'vue',
      'axios',
      'js-yaml',
      '@floating-ui/vue',
      'vue3-carousel',
      'markdown-it'
    ]
  },
  server: {
    hmr: true,
    host: '0.0.0.0'
  }
})
