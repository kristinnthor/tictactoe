// Rasterizes the arcade icon into the PNG sizes the PWA needs.
// Run: npm run gen:icons  (outputs are committed so a plain build needs no sharp).
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const marks = (scale = 1, cx = 256, cy = 256) => `
  <g stroke-linecap="round">
    <g stroke="#4A2F78" stroke-width="${10 * scale}" opacity="0.7">
      <line x1="${cx - 60 * scale}" y1="${cy - 136 * scale}" x2="${cx - 60 * scale}" y2="${cy + 136 * scale}"/>
      <line x1="${cx + 60 * scale}" y1="${cy - 136 * scale}" x2="${cx + 60 * scale}" y2="${cy + 136 * scale}"/>
      <line x1="${cx - 136 * scale}" y1="${cy - 60 * scale}" x2="${cx + 136 * scale}" y2="${cy - 60 * scale}"/>
      <line x1="${cx - 136 * scale}" y1="${cy + 60 * scale}" x2="${cx + 136 * scale}" y2="${cy + 60 * scale}"/>
    </g>
    <g stroke="#FF3D7F" stroke-width="${34 * scale}">
      <line x1="${cx - 124 * scale}" y1="${cy - 124 * scale}" x2="${cx - 72 * scale}" y2="${cy - 72 * scale}"/>
      <line x1="${cx - 72 * scale}" y1="${cy - 124 * scale}" x2="${cx - 124 * scale}" y2="${cy - 72 * scale}"/>
    </g>
    <circle cx="${cx + 98 * scale}" cy="${cy + 98 * scale}" r="${34 * scale}" fill="none" stroke="#00E5D4" stroke-width="${30 * scale}"/>
  </g>`

const svg = ({ maskable = false } = {}) => {
  const s = maskable ? 0.66 : 1
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <defs>
      <radialGradient id="bg" cx="50%" cy="18%" r="90%">
        <stop offset="0%" stop-color="#2A1250"/>
        <stop offset="70%" stop-color="#1A0B2E"/>
        <stop offset="100%" stop-color="#12071F"/>
      </radialGradient>
    </defs>
    <rect width="512" height="512" rx="${maskable ? 0 : 112}" fill="url(#bg)"/>
    ${marks(s)}
  </svg>`
}

const outDir = resolve(root, 'public/icons')
await mkdir(outDir, { recursive: true })

const jobs = [
  { svg: svg(), size: 192, file: 'public/icons/icon-192.png' },
  { svg: svg(), size: 512, file: 'public/icons/icon-512.png' },
  { svg: svg({ maskable: true }), size: 512, file: 'public/icons/maskable-512.png' },
  { svg: svg(), size: 180, file: 'public/apple-touch-icon.png' },
]

for (const j of jobs) {
  await sharp(Buffer.from(j.svg)).resize(j.size, j.size).png().toFile(resolve(root, j.file))
  console.log('wrote', j.file)
}
