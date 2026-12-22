// PCT Lite has no camera (Ronald, 22 Dec 2026), so its iPhone app leaves out the QR scanner, the one
// Capacitor plugin that uses it. Run before `cap sync` in .github/workflows/pctlite-testflight.yml:
// it writes capacitor.config.json's ios.includePlugins for that build only, never committed. Apple
// refuses an upload that can use the camera without a camera permission text.
import { readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../../frontend/', import.meta.url)
const pkg = JSON.parse(readFileSync(new URL('package.json', dir), 'utf8'))
const file = new URL('capacitor.config.json', dir)
const cfg = JSON.parse(readFileSync(file, 'utf8'))
const keep = Object.keys(pkg.dependencies).filter(n => /capacitor/.test(n) && n !== '@capacitor/core' && n !== '@capacitor-mlkit/barcode-scanning')
cfg.ios = { ...(cfg.ios || {}), includePlugins: keep }
writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n')
console.log('PCT Lite plugins:', keep.join(', '))
