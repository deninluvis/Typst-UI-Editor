import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const version = (path) => JSON.parse(readFileSync(path, 'utf8')).version
// Short commit id of this build, so you can tell which deploy a device is running.
const commit = () => { try { return execSync('git rev-parse --short HEAD').toString().trim() } catch { return 'dev' } }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // relative, so it also works under a sub-path such as GitHub Pages' /Typst-UI-Editor/
  // Shown in the Settings dialog.
  define: {
    __APP_VERSION__: JSON.stringify(`${version('./package.json')} (${commit()})`),
    __TYPST_TS_VERSION__: JSON.stringify(version('./node_modules/@myriaddreamin/typst.ts/package.json')),
  },
})
