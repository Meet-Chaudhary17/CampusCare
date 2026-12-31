import process from 'node:process'
import { readdirSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_API_')
  const VITE_API_URL = env.VITE_API_URL || env.VITE_API_BASE_URL
  const address = VITE_API_URL || '/api/v1'
  const relative = /^\/(?!\/)/.test(address)
  let api
  try {
    api = relative ? new URL(address, 'https://localhost') : new URL(address)
  } catch {
    throw new Error('Invalid API URL.')
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(api.hostname)
  if ((process.env.VERCEL && (relative || local)) || /[\\\s?#]/.test(address) ||
    api.username || api.password || (api.protocol !== 'https:' && !(local && api.protocol === 'http:'))) {
    throw new Error('Use a public HTTPS API URL without credentials or query parameters.')
  }
  return {
    // Only the public endpoint is needed by the browser. Never expose arbitrary VITE_* values.
    envPrefix: [],
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(VITE_API_URL || ''),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'campuscare-content-policy',
        apply: 'build',
        configResolved(config) {
          // Vite copies public/ verbatim, even files ignored by Git.
          for (const file of readdirSync(config.publicDir, { recursive: true, withFileTypes: true })) {
            if (file.isSymbolicLink() || /^\.|\.env(?:\.|$)|\.(?:pem|key|pfx|p12|sql|dump|log|bak|map)$/i.test(file.name)) {
              throw new Error('Remove private files and symlinks from the public assets directory.')
            }
          }
        },
        transformIndexHtml() {
          return [{
            tag: 'meta', injectTo: 'head-prepend',
            attrs: {
              'http-equiv':'Content-Security-Policy',
              content: "default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'" + (relative ? '' : ' ' + api.origin)
            }
          }]
        }
      }
    ]
  }
})
