/**
 * Procedural textures drawn on canvases, so the scenes need no image downloads: gravel, concrete,
 * wood, leather, soil, grass, paper edges and page prints. Each returns a colour map and, where it
 * helps, a matching bump/roughness map built from the same pattern.
 */
import * as THREE from 'three'
import { rng } from './engine'

function canvas(w: number, h = w) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  return [c, c.getContext('2d')!] as const
}

/** Tileable value noise with octaves (fbm), 0 → 1. */
export function makeNoise(seed = 7) {
  const r = rng(seed), P = 256
  const g = Array.from({ length: P * P }, () => r())
  const at = (x: number, y: number) => g[(((y % P) + P) % P) * P + (((x % P) + P) % P)]
  const n = (x: number, y: number, period: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
    const w = (k: number) => ((k % period) + period) % period
    const a = at(w(xi), w(yi)), b = at(w(xi + 1), w(yi)), c = at(w(xi), w(yi + 1)), d = at(w(xi + 1), w(yi + 1))
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  return (x: number, y: number, oct = 4, base = 8) => {
    let s = 0, amp = 0.5, f = base, norm = 0
    for (let o = 0; o < oct; o++) { s += n(x * f, y * f, f) * amp; norm += amp; amp *= 0.5; f *= 2 }
    return s / norm
  }
}

function toTex(c: HTMLCanvasElement, color: boolean, repeat: [number, number] = [1, 1]) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat[0], repeat[1])
  t.anisotropy = 8
  if (color) t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Fills a canvas pixel by pixel from f(u, v) → [r, g, b]. */
function paint(size: number, f: (u: number, v: number) => [number, number, number]) {
  const [c, x] = canvas(size)
  const img = x.createImageData(size, size)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const [r, g, b] = f(i / size, j / size)
    const k = (j * size + i) * 4
    img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255
  }
  x.putImageData(img, 0, 0)
  return c
}

/** Railway ballast: packed angular stones in greys and browns, with a bump map. */
export function gravel(size = 512, seed = 3) {
  const r = rng(seed)
  const [c, x] = canvas(size)
  const [b, y] = canvas(size)
  x.fillStyle = '#4a4744'; x.fillRect(0, 0, size, size)
  y.fillStyle = '#202020'; y.fillRect(0, 0, size, size)
  for (let k = 0; k < size * 7; k++) {
    const px = r() * size, py = r() * size, rad = 3 + r() * r() * 11
    const tone = 70 + r() * 90, warm = r() * 18
    const sides = 5 + Math.floor(r() * 3), rot = r() * 6
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const cx = px + dx, cy = py + dy
      if (cx < -20 || cy < -20 || cx > size + 20 || cy > size + 20) continue
      const poly = (ctx: CanvasRenderingContext2D, s: number) => { ctx.beginPath(); for (let i = 0; i < sides; i++) { const a = rot + (i / sides) * Math.PI * 2, rr = rad * s * (0.75 + 0.25 * Math.sin(i * 7.3 + k)); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85) } ctx.closePath() }
      const gr = x.createRadialGradient(cx - rad * 0.3, cy - rad * 0.4, 0, cx, cy, rad * 1.1)
      gr.addColorStop(0, `rgb(${tone + 40 + warm},${tone + 36},${tone + 30})`); gr.addColorStop(1, `rgb(${tone * 0.55 + warm},${tone * 0.52},${tone * 0.5})`)
      x.fillStyle = gr; poly(x, 1); x.fill()
      const gb = y.createRadialGradient(cx - rad * 0.2, cy - rad * 0.3, 0, cx, cy, rad)
      gb.addColorStop(0, '#fff'); gb.addColorStop(1, '#333')
      y.fillStyle = gb; poly(y, 1); y.fill()
    }
  }
  return { map: toTex(c, true), bump: toTex(b, false) }
}

/** Precast concrete: speckled grey with soft blotches. */
export function concrete(size = 256, seed = 11) {
  const n = makeNoise(seed), r = rng(seed)
  const c = paint(size, (u, v) => { const k = 128 + (n(u, v, 5, 4) - 0.5) * 70 + (r() - 0.5) * 26; return [k * 1.02, k, k * 0.96] })
  return { map: toTex(c, true), bump: toTex(c, false) }
}

/** Grass and soil seen from above, for the ground under the track or the dandelion. */
export function meadow(size = 512, seed = 5, dark = false) {
  const n = makeNoise(seed), r = rng(seed + 1)
  const c = paint(size, (u, v) => {
    const a = n(u, v, 5, 3), b = n(u + 0.3, v + 0.7, 3, 16), s = (r() - 0.5) * 30
    const dry = Math.max(0, a - 0.5) * 1.8
    let R = 92 + dry * 60 + b * 14 + s, G = 104 + b * 26 - dry * 4 + s, B = 66 + dry * 18 + s * 0.6
    if (dark) { R *= 0.55; G *= 0.6; B *= 0.65 }
    return [R, G, B]
  })
  return toTex(c, true)
}

export function soil(size = 512, seed = 9) {
  const n = makeNoise(seed), r = rng(seed)
  const c = paint(size, (u, v) => { const a = n(u, v, 5, 6), g = r() < 0.04 ? 40 : 0; const k = 52 + a * 46 + g + (r() - 0.5) * 18; return [k * 1.15, k * 0.86, k * 0.62] })
  return { map: toTex(c, true), bump: toTex(c, false) }
}

/** Wood planks with grain running along U. */
export function wood(size = 512, seed = 13, pale = false) {
  const n = makeNoise(seed)
  const c = paint(size, (u, v) => {
    const plank = Math.floor(v * 4), pv = v * 4 - plank
    const g = n(u * 0.25 + plank * 0.37, pv * 3 + plank, 4, 4)
    const ring = Math.sin((pv * 18 + g * 9) * Math.PI) * 0.5 + 0.5
    const k = 0.55 + ring * 0.18 + (g - 0.5) * 0.3 - (pv < 0.015 || pv > 0.985 ? 0.35 : 0)
    return pale ? [150 * k + 92, 122 * k + 80, 92 * k + 62] : [150 * k + 30, 98 * k + 18, 60 * k + 10]
  })
  return { map: toTex(c, true), bump: toTex(c, false) }
}

/** Leather: fine pebble grain (cellular), returned as a bump map. */
export function leatherBump(size = 512, seed = 17) {
  const r = rng(seed)
  const pts = Array.from({ length: 900 }, () => [r() * size, r() * size])
  const [c, x] = canvas(size)
  x.fillStyle = '#808080'; x.fillRect(0, 0, size, size)
  for (const [px, py] of pts) for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, 14)
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0.25)')
    x.fillStyle = g; x.beginPath(); x.arc(px + dx, py + dy, 14, 0, Math.PI * 2); x.fill()
  }
  return toTex(c, false, [3, 3])
}

/** Stacked page edges: thin cream lines. */
export function pageEdges(size = 256) {
  const r = rng(21)
  const [c, x] = canvas(size)
  for (let j = 0; j < size; j++) { const k = 228 + r() * 22 - (j % 3 === 0 ? 18 : 0); x.fillStyle = `rgb(${k},${k - 6},${k - 20})`; x.fillRect(0, j, size, 1) }
  return toTex(c, true)
}

/** Corrugated cardboard with a strip of tape, for parcels. */
export function cardboard(size = 256) {
  const n = makeNoise(23)
  const [c, x] = canvas(size)
  const img = x.createImageData(size, size)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = (j * size + i) * 4, a = n(i / size, j / size, 4, 6)
    const base = 0.82 + (a - 0.5) * 0.25
    img.data[k] = 196 * base; img.data[k + 1] = 150 * base; img.data[k + 2] = 98 * base; img.data[k + 3] = 255
  }
  x.putImageData(img, 0, 0)
  x.fillStyle = 'rgba(205,170,120,0.9)'; x.fillRect(size * 0.42, 0, size * 0.16, size)
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(size * 0.44, 0, size * 0.03, size)
  return toTex(c, true)
}

/** Draws on a canvas and wraps it as a texture (page prints, phone screens, signs). */
export function drawn(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const [c, x] = canvas(w, h)
  draw(x, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return { tex: t, canvas: c, ctx: x, redraw: () => { draw(x, w, h); t.needsUpdate = true } }
}

/** Wraps text to lines that fit maxWidth. */
export function wrap(x: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(' '), lines: string[] = []
  let line = ''
  for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxWidth && line) { lines.push(line); line = w } else line = t }
  if (line) lines.push(line)
  return lines
}
