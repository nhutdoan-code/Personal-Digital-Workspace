/**
 * Book scene (Zenith Books), built like a real case-bound hardcover lying on a varnished desk:
 * two boards with a small overhang, a leather cover with gilt rules and title, a rounded spine with
 * raised bands, headbands, a text block whose edges show the stacked pages, marbled endpapers, and
 * a satin ribbon marker. A desk lamp lights it; a mug, a pencil and two other books share the desk.
 * Story: the book lands, the cover swings open, three leaves turn with a real paper curl (each a
 * deformed strip, printed on both sides), and the camera dives into the last page.
 */
import * as THREE from 'three'
import { type Builder, flatFrames, lerp, rng, seg, smooth, sweep } from './engine'
import { drawn, leatherBump, makeNoise, pageEdges, wood, wrap } from './tex'

// Noto Serif and Inter both carry the full Vietnamese set (loaded before the scene draws); the fallbacks do too
const SERIF = '"Noto Serif", "Times New Roman", "DejaVu Serif", serif'
const SANS = 'Inter, "Segoe UI", "Noto Sans", "DejaVu Sans", Arial, sans-serif'

export const buildBook: Builder = ({ scene, camera, accent, bg, dark, mobile, q, texts }) => {
  const r = rng(5)
  scene.fog = new THREE.Fog(bg, 9, 22)
  scene.environmentIntensity = dark ? 0.18 : 0.55

  /* ------------------------------------------------ light: a warm desk lamp, plus a cool window */
  scene.add(new THREE.HemisphereLight(dark ? '#3a4058' : '#f4f1ea', dark ? '#120c08' : '#7a6650', dark ? 0.25 : 0.9))
  const lamp = new THREE.SpotLight(dark ? '#ffc98a' : '#fff0da', dark ? 90 : 55, 22, 0.62, 0.55, 1.6)
  lamp.position.set(-3.2, 6.2, -1.6)
  lamp.target.position.set(0.6, 0, 0.2)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(q === 2 ? 2048 : 1024, q === 2 ? 2048 : 1024)
  lamp.shadow.bias = -0.0004
  lamp.shadow.radius = 4
  scene.add(lamp, lamp.target)
  const win = new THREE.DirectionalLight(dark ? '#5a6a9a' : '#dfe9ff', dark ? 0.25 : 1.1)
  win.position.set(5, 4, 6)
  scene.add(win)

  /* ------------------------------------------------ desk: varnished planks */
  {
    const w = wood(1024, 13, !dark)
    w.map.repeat.set(2.2, 2.2); w.bump.repeat.set(2.2, 2.2)
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshPhysicalMaterial({ map: w.map, bumpMap: w.bump, bumpScale: 0.6, roughness: 0.5, clearcoat: dark ? 0.55 : 0.35, clearcoatRoughness: 0.3, color: dark ? '#8a6e58' : '#ffffff' }),
    )
    desk.rotation.x = -Math.PI / 2
    desk.receiveShadow = true
    scene.add(desk)
  }

  /* ------------------------------------------------ textures printed for this book */
  const leather = new THREE.Color(accent).lerp(new THREE.Color('#2a0d06'), 0.55)
  const lth = `#${leather.getHexString()}`
  const gold = '#d4ad55'
  const noise = makeNoise(41)
  const coverDraw = (metal: boolean) => (x: CanvasRenderingContext2D, w: number, h: number) => {
    if (metal) { x.fillStyle = 'rgb(0,175,0)'; x.fillRect(0, 0, w, h) } else {
      x.fillStyle = lth; x.fillRect(0, 0, w, h)
      // mottling computed at a quarter of the size and scaled up: same look, a sixteenth of the work
      const sw = w >> 2, sh = h >> 2, small = document.createElement('canvas'); small.width = sw; small.height = sh
      const sx = small.getContext('2d')!, img = sx.createImageData(sw, sh)
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const k = (j * sw + i) * 4, a = (noise(i / sw, j / sh, 5, 3) - 0.5); img.data[k] = a > 0 ? 255 : 0; img.data[k + 1] = a > 0 ? 235 : 0; img.data[k + 2] = a > 0 ? 220 : 0; img.data[k + 3] = Math.abs(a) * 150 }
      sx.putImageData(img, 0, 0)
      x.imageSmoothingEnabled = true; x.drawImage(small, 0, 0, w, h)
      // wear: lighter edges and corners where hands rub the leather
      const e = x.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85)
      e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(255,220,190,0.16)')
      x.fillStyle = e; x.fillRect(0, 0, w, h)
      // blind-tooled frame (pressed, darker, no gold)
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 5; x.strokeRect(w * 0.1, h * 0.075, w * 0.8, h * 0.85)
    }
    const g = metal ? 'rgb(0,60,255)' : gold
    x.strokeStyle = g; x.fillStyle = g
    x.lineWidth = 4; x.strokeRect(w * 0.06, h * 0.045, w * 0.88, h * 0.91)
    x.lineWidth = 1.6; x.strokeRect(w * 0.075, h * 0.056, w * 0.85, h * 0.888)
    // corner fleurons
    for (const [cx, cy] of [[0.06, 0.045], [0.94, 0.045], [0.06, 0.955], [0.94, 0.955]]) {
      x.save(); x.translate(cx * w, cy * h)
      for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, 22, 7, 18, 0, 0, Math.PI * 2); x.fill() }
      x.beginPath(); x.arc(0, 0, 8, 0, Math.PI * 2); x.fill(); x.restore()
    }
    // emblem: an open book in a ring of dots
    x.save(); x.translate(w / 2, h * 0.3)
    x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 92, 0, Math.PI * 2); x.stroke()
    for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; x.beginPath(); x.arc(Math.cos(a) * 108, Math.sin(a) * 108, 3.2, 0, Math.PI * 2); x.fill() }
    x.lineWidth = 5
    x.beginPath(); x.moveTo(0, 30); x.quadraticCurveTo(-28, 10, -62, 18); x.lineTo(-62, -36); x.quadraticCurveTo(-28, -44, 0, -24); x.quadraticCurveTo(28, -44, 62, -36); x.lineTo(62, 18); x.quadraticCurveTo(28, 10, 0, 30); x.closePath(); x.stroke()
    x.beginPath(); x.moveTo(0, -24); x.lineTo(0, 30); x.stroke()
    x.beginPath(); x.moveTo(0, -48); x.lineTo(8, -62); x.lineTo(0, -76); x.lineTo(-8, -62); x.closePath(); x.fill()
    x.restore()
    // title in spaced capitals
    const words = texts.name.toUpperCase().split(' ')
    x.textAlign = 'center'; x.textBaseline = 'middle'
    words.forEach((wd, i) => {
      let size = 118
      x.font = `600 ${size}px ${SERIF}`
      while (x.measureText(wd.split('').join(' ')).width > w * 0.7 && size > 40) { size -= 4; x.font = `600 ${size}px ${SERIF}` }
      x.fillText(wd.split('').join(' '), w / 2, h * 0.53 + i * size * 1.15)
    })
    x.lineWidth = 2.5
    const yl = h * 0.53 + words.length * 118 * 1.15 - 30
    x.beginPath(); x.moveTo(w * 0.32, yl); x.lineTo(w * 0.68, yl); x.stroke()
    x.beginPath(); x.arc(w / 2, yl, 7, 0, Math.PI * 2); x.fill()
  }
  const cover = drawn(1024, 1440, coverDraw(false))
  const coverMR = drawn(1024, 1440, coverDraw(true))
  coverMR.tex.colorSpace = THREE.NoColorSpace
  const lb = leatherBump(512, 17)
  lb.repeat.set(2, 2.8)

  const marble = drawn(384, 540, (x, w, h) => {
    const n2 = makeNoise(57)
    const img = x.createImageData(w, h)
    // combed stone marbling: fine veins dragged sideways, in muted indigo, ochre and cream
    const pal = [[46, 58, 84], [70, 86, 112], [214, 196, 160], [168, 128, 70], [236, 226, 204], [96, 48, 40]]
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i / w, v = j / h
      const comb = Math.sin(v * 140) * 0.012
      const warp = n2(u + comb, v, 5, 6) * 2.2 + n2(u * 2, v * 2, 3, 8) * 0.6
      const t = (Math.sin((v * 22 + warp * 6) * Math.PI) * 0.5 + 0.5) * 0.55 + n2(u + 3 + comb, v, 4, 10) * 0.45
      const c = pal[Math.min(pal.length - 1, Math.floor(t * pal.length))]
      const vein = Math.abs(Math.sin((v * 22 + warp * 6) * Math.PI)) < 0.06 ? 0.6 : 1
      const k = (j * w + i) * 4
      img.data[k] = c[0] * vein; img.data[k + 1] = c[1] * vein; img.data[k + 2] = c[2] * vein; img.data[k + 3] = 255
    }
    x.putImageData(img, 0, 0)
  })

  /** A printed page: cream paper with fibre speckle and a soft gutter shadow on the spine side. */
  const page = (gutterLeft: boolean, body: (x: CanvasRenderingContext2D, w: number, h: number) => void) => drawn(720, 1000, (x, w, h) => {
    x.fillStyle = '#f3ead8'; x.fillRect(0, 0, w, h)
    for (let k = 0; k < 2600; k++) { x.fillStyle = `rgba(120,96,60,${r() * 0.06})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1) }
    const g = gutterLeft ? x.createLinearGradient(0, 0, w * 0.16, 0) : x.createLinearGradient(w, 0, w * 0.84, 0)
    g.addColorStop(0, 'rgba(70,50,30,0.32)'); g.addColorStop(1, 'rgba(70,50,30,0)')
    x.fillStyle = g; x.fillRect(0, 0, w, h)
    x.fillStyle = '#2a2018'; x.strokeStyle = '#2a2018'
    body(x, w, h)
  })
  const folio = (x: CanvasRenderingContext2D, w: number, h: number, n: number) => { x.font = `italic 22px ${SERIF}`; x.textAlign = 'center'; x.fillStyle = '#6b5a48'; x.fillText(String(n), w / 2, h * 0.95) }
  const rule = (x: CanvasRenderingContext2D, w: number, y: number) => { x.fillStyle = accentHex; x.fillRect(w * 0.42, y, w * 0.16, 3) }
  const accentHex = `#${accent.getHexString()}`
  const hl = texts.highlights
  const para = (x: CanvasRenderingContext2D, text: string, X: number, Y: number, maxW: number, size: number, lh = 1.45) => {
    x.font = `${size}px ${SERIF}`; x.textAlign = 'left'
    const lines = wrap(x, text, maxW)
    lines.forEach((l, i) => x.fillText(l, X, Y + i * size * lh))
    return Y + lines.length * size * lh
  }
  const engraving = (x: CanvasRenderingContext2D, cx: number, cy: number, s: number) => {
    // a pen-and-ink stack of books with hatching
    x.save(); x.translate(cx, cy); x.lineWidth = 2; x.strokeStyle = '#3a2c20'
    const books = [[-150, 40, 300, 46], [-130, -8, 260, 48], [-160, -58, 290, 50], [-110, -100, 220, 42]]
    books.forEach(([bx, by, bw, bh], i) => {
      x.strokeRect(bx * s, by * s, bw * s, bh * s)
      x.beginPath(); for (let k = 6; k < bw; k += 7) { x.moveTo((bx + k) * s, (by + bh) * s); x.lineTo((bx + k - 4) * s, (by + bh - 10) * s) } x.lineWidth = 0.8; x.stroke(); x.lineWidth = 2
      x.beginPath(); x.moveTo((bx + 18 + i * 6) * s, by * s); x.lineTo((bx + 18 + i * 6) * s, (by + bh) * s); x.moveTo((bx + bw - 30) * s, by * s); x.lineTo((bx + bw - 30) * s, (by + bh) * s); x.stroke()
    })
    x.beginPath(); x.moveTo(-200 * s, 86 * s); x.lineTo(200 * s, 86 * s); x.stroke()
    x.restore()
  }
  // spreads: [left, right]. Leaf k carries spread k's right page on its front and spread k+1's left page on its back.
  const pages = [
    page(true, (x, w, h) => { // title page
      x.textAlign = 'center'; x.font = `600 64px ${SERIF}`; x.fillText(texts.name, w / 2, h * 0.36)
      rule(x, w, h * 0.41)
      x.font = `italic 28px ${SERIF}`; wrap(x, texts.tagline, w * 0.7).forEach((l, i) => x.fillText(l, w / 2, h * 0.49 + i * 40))
      engraving(x, w / 2, h * 0.76, 0.75)
    }),
    page(false, (x, w, h) => {
      x.textAlign = 'left'; x.font = `600 30px ${SERIF}`; x.fillText('I', w * 0.14, h * 0.12)
      let y = h * 0.2
      hl.slice(0, 2).forEach((t, i) => { x.font = `700 ${150}px ${SERIF}`; x.fillStyle = accentHex; x.fillText(String(i + 1).padStart(2, '0'), w * 0.12, y + 110); x.fillStyle = '#2a2018'; y = para(x, t, w * 0.12, y + 170, w * 0.74, 34) + 60 })
      folio(x, w, h, 2)
    }),
    page(true, (x, w, h) => {
      x.textAlign = 'left'; x.font = `600 30px ${SERIF}`; x.fillText('II', w * 0.14, h * 0.12)
      let y = h * 0.2
      hl.slice(2, 4).forEach((t, i) => { x.font = `700 ${150}px ${SERIF}`; x.fillStyle = accentHex; x.fillText(String(i + 3).padStart(2, '0'), w * 0.14, y + 110); x.fillStyle = '#2a2018'; y = para(x, t, w * 0.14, y + 170, w * 0.72, 34) + 60 })
      folio(x, w, h, 3)
    }),
    page(false, (x, w, h) => {
      x.textAlign = 'left'; x.font = `600 30px ${SERIF}`; x.fillText('III', w * 0.12, h * 0.12)
      texts.metrics.slice(0, 4).forEach((m, i) => {
        const y = h * 0.24 + i * h * 0.17
        x.font = `600 96px ${SERIF}`; x.fillStyle = accentHex; x.fillText(m.value, w * 0.12, y + 70)
        x.fillStyle = '#4a3a2c'; x.font = `26px ${SANS}`; x.fillText(m.label, w * 0.12, y + 112)
        x.fillStyle = 'rgba(42,32,24,0.25)'; x.fillRect(w * 0.12, y + 134, w * 0.76, 1.5)
      })
      folio(x, w, h, 4)
    }),
    page(true, (x, w, h) => {
      engraving(x, w / 2, h * 0.42, 1.05)
      x.textAlign = 'center'; x.font = `italic 30px ${SERIF}`; x.fillStyle = '#4a3a2c'; x.fillText(texts.name, w / 2, h * 0.66)
      folio(x, w, h, 5)
    }),
    page(false, (x, w, h) => {
      x.textAlign = 'center'; x.font = `600 40px ${SERIF}`; x.fillText(texts.name, w / 2, h * 0.2); rule(x, w, h * 0.24)
      let y = h * 0.32
      hl.forEach((t, i) => { x.textAlign = 'left'; x.font = `600 26px ${SANS}`; x.fillStyle = accentHex; x.fillText(String(i + 1).padStart(2, '0'), w * 0.12, y); x.fillStyle = '#2a2018'; y = para(x, t, w * 0.22, y, w * 0.66, 28) + 26 })
      folio(x, w, h, 6)
    }),
    page(true, (x, w, h) => { // last right page, under all leaves: where the camera lands
      x.textAlign = 'center'; x.font = `700 92px ${SERIF}`; x.fillStyle = accentHex; x.fillText(texts.metrics[0]?.value ?? '', w / 2, h * 0.3)
      x.fillStyle = '#4a3a2c'; x.font = `28px ${SANS}`; x.fillText(texts.metrics[0]?.label ?? '', w / 2, h * 0.35)
      rule(x, w, h * 0.42)
      x.fillStyle = '#2a2018'; x.font = `italic 32px ${SERIF}`; wrap(x, texts.tagline, w * 0.72).forEach((l, i) => x.fillText(l, w / 2, h * 0.52 + i * 46))
      x.font = `600 44px ${SERIF}`; x.fillText(texts.name, w / 2, h * 0.8)
      folio(x, w, h, 7)
    }),
  ]

  /* ------------------------------------------------ the hardcover */
  const W = 1.7, L = 2.4, T = 0.34, bt = 0.034, ov = 0.05
  const yP = bt + T / 2
  const BX = mobile ? 0 : 0.55
  const book = new THREE.Group()
  book.position.set(BX, 0, 0)
  scene.add(book)

  const leatherMat = new THREE.MeshPhysicalMaterial({ color: lth, roughness: 0.62, bumpMap: lb, bumpScale: 0.9, sheen: 0.4, sheenColor: new THREE.Color('#ffd6b0'), sheenRoughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.6 })
  const coverMat = new THREE.MeshPhysicalMaterial({ map: cover.tex, metalnessMap: coverMR.tex, roughnessMap: coverMR.tex, metalness: 1, roughness: 1, bumpMap: lb, bumpScale: 0.9, sheen: 0.35, sheenColor: new THREE.Color('#ffd6b0'), clearcoat: 0.12, clearcoatRoughness: 0.5 })
  const endMat = new THREE.MeshStandardMaterial({ map: marble.tex, roughness: 0.8 })
  const boardGeo = new THREE.BoxGeometry(W + ov, bt, L + ov * 2)
  boardGeo.translate((W + ov) / 2, 0, 0)

  const back = new THREE.Mesh(boardGeo, leatherMat)
  back.position.y = bt / 2
  back.castShadow = back.receiveShadow = true
  book.add(back)

  const edges = pageEdges(256)
  edges.repeat.set(1, 1)
  const edgeMat = new THREE.MeshStandardMaterial({ map: edges, roughness: 0.9, color: '#f6ecda' })
  const block = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, T, L), [edgeMat, edgeMat, new THREE.MeshStandardMaterial({ map: pages[6].tex, roughness: 0.85 }), edgeMat, edgeMat, edgeMat])
  block.position.set((W - 0.02) / 2 + 0.02, bt + T / 2, 0)
  block.castShadow = block.receiveShadow = true
  book.add(block)

  // rounded spine with raised bands (the cords the sections are sewn on)
  const spine = new THREE.Group()
  spine.position.set(0.01, yP, 0)
  book.add(spine)
  const spR = T / 2 + bt
  const spineGeo = new THREE.CylinderGeometry(spR, spR, L + ov * 2, 28, 1, true, Math.PI, Math.PI)
  spineGeo.rotateX(Math.PI / 2)
  const spineMesh = new THREE.Mesh(spineGeo, new THREE.MeshPhysicalMaterial({ color: lth, roughness: 0.6, bumpMap: lb, bumpScale: 0.9, sheen: 0.4, sheenColor: new THREE.Color('#ffd6b0'), side: THREE.DoubleSide }))
  spineMesh.scale.set(0.42, 1, 1)
  spineMesh.castShadow = true
  spine.add(spineMesh)
  const goldMat = new THREE.MeshStandardMaterial({ color: gold, metalness: 1, roughness: 0.3 })
  for (let k = 0; k < 5; k++) {
    const g = new THREE.CylinderGeometry(spR + 0.012, spR + 0.012, 0.05, 24, 1, true, Math.PI, Math.PI)
    g.rotateX(Math.PI / 2)
    const band = new THREE.Mesh(g, k === 0 || k === 4 ? goldMat : leatherMat)
    band.scale.set(0.42, 1, 1)
    band.position.z = -L * 0.4 + (k * L * 0.8) / 4
    spine.add(band)
  }
  // headbands: striped silk rolls at head and tail
  const hbTex = drawn(64, 64, (x, w, h) => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#f1e6cc' : accentHex; x.fillRect(0, (k * h) / 8, w, h / 8) } })
  hbTex.tex.wrapS = hbTex.tex.wrapT = THREE.RepeatWrapping; hbTex.tex.repeat.set(1, 3)
  for (const s of [-1, 1]) {
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, T - 0.02, 12), new THREE.MeshStandardMaterial({ map: hbTex.tex, roughness: 0.5 }))
    hb.position.set(0.035, bt + T / 2, s * (L / 2 - 0.012))
    book.add(hb)
  }

  // the front board swings around the joint
  const front = new THREE.Group()
  front.position.set(0, yP, 0)
  book.add(front)
  const frontBoard = new THREE.Mesh(boardGeo, [leatherMat, leatherMat, coverMat, endMat, leatherMat, leatherMat])
  frontBoard.position.y = T / 2 + bt / 2
  frontBoard.castShadow = frontBoard.receiveShadow = true
  front.add(frontBoard)
  const aCover = new THREE.Object3D(); aCover.position.set(W * 0.5, T / 2 + bt, -L * 0.18); front.add(aCover)

  // ribbon marker: laid in the gutter beside the spine (where a real one rests, clear of the text),
  // running out at the tail and over the desk
  {
    const yTop = bt + T + 0.0007
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.055, yTop, -0.4), new THREE.Vector3(0.058, yTop, L / 2 - 0.02), new THREE.Vector3(0.07, yTop - 0.06, L / 2 + 0.05),
      new THREE.Vector3(0.1, bt * 2, L / 2 + 0.16), new THREE.Vector3(0.18, 0.004, L / 2 + 0.36), new THREE.Vector3(0.34, 0.003, L / 2 + 0.62),
    ])
    const prof = [new THREE.Vector2(-0.024, 0), new THREE.Vector2(0.024, 0)]
    const fr = flatFrames(c, 60)
    // tilt the strip as it rolls over the edge so it hangs flat against it
    fr.forEach((f) => { const tilt = new THREE.Vector3().crossVectors(f.side, f.t).normalize(); f.up.copy(tilt) })
    const rib = new THREE.Mesh(sweep(prof, fr), new THREE.MeshPhysicalMaterial({ color: '#7a1020', roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ff9aa8'), sheenRoughness: 0.3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }))
    rib.castShadow = true
    book.add(rib)
  }
  const aRibbon = new THREE.Object3D(); aRibbon.position.set(0.34, 0.01, L / 2 + 0.6); book.add(aRibbon)
  const aEdge = new THREE.Object3D(); aEdge.position.set(W, bt + T / 2, L * 0.22); book.add(aEdge)
  const aPage = new THREE.Object3D(); aPage.position.set(W * 0.55, bt + T + 0.01, -L * 0.1); book.add(aPage)

  /* ------------------------------------------------ the turning leaves */
  const NX = q === 0 ? 18 : 32
  const PW = W - 0.04
  const NL = 3
  type Leaf = { geo: THREE.BufferGeometry; pos: THREE.BufferAttribute }
  const leaves: Leaf[] = []
  for (let k = 0; k < NL; k++) {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array((NX + 1) * 2 * 3), uv: number[] = [], idx: number[] = []
    for (let i = 0; i <= NX; i++) for (let j = 0; j < 2; j++) uv.push(i / NX, 1 - j)
    for (let i = 0; i < NX; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d) }
    const attr = new THREE.BufferAttribute(pos, 3)
    g.setAttribute('position', attr); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
    const backTex = pages[k * 2 + 1].tex.clone()
    backTex.repeat.x = -1; backTex.offset.x = 1; backTex.needsUpdate = true
    const fm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: pages[k * 2].tex, roughness: 0.85, side: THREE.FrontSide }))
    const bm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.85, side: THREE.BackSide }))
    fm.castShadow = bm.castShadow = true; fm.receiveShadow = bm.receiveShadow = true
    book.add(fm, bm)
    leaves.push({ geo: g, pos: attr })
  }
  /** Lays leaf k along a bending strip: f = 0 flat on the right, 1 flat on the left. */
  const setLeaf = (k: number, f: number) => {
    const { geo, pos } = leaves[k]
    const yR = bt + T + 0.0022 + (NL - k) * 0.0012, yL = bt + 0.002 + k * 0.0012
    const th0 = f * Math.PI
    const curl = -1.1 * Math.sin(Math.PI * f) // the free edge lags behind the root, as paper does
    const lift = Math.sin(Math.PI * f)
    let x = 0.02, y = lerp(yR, yL, smooth(f)) + lift * 0.02
    const ds = PW / NX
    for (let i = 0; i <= NX; i++) {
      const s = i / NX
      // near the gutter the paper is held by the sewing, so the bend concentrates in the first fifth
      const th = th0 + curl * Math.pow(s, 1.3) - (1 - f) * f * 0.6 * Math.max(0, 0.2 - s)
      if (i) { x += Math.cos(th) * ds; y += Math.sin(th) * ds }
      const yy = Math.max(y, f < 0.5 ? yR : yL) // never sink into the stacks
      pos.setXYZ(i * 2, x, yy, -L / 2 + 0.01)
      pos.setXYZ(i * 2 + 1, x, yy, L / 2 - 0.01)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }

  /* ------------------------------------------------ desk props */
  // two more books, closed, at the back
  for (const [px, pz, ry, c, h] of [[-2.9, -2.2, 0.32, '#1f3a32', 0.3], [-2.85, -2.15, 0.2, '#3a2a4a', 0.26]] as [number, number, number, string, number][]) {
    const g = new THREE.Group()
    const bm = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.6, bumpMap: lb, bumpScale: 0.8, sheen: 0.3 })
    const bb = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 2.1), [edgeMat, bm, bm, bm, edgeMat, edgeMat])
    bb.castShadow = bb.receiveShadow = true
    g.add(bb)
    g.position.set(px, h / 2 + (c === '#3a2a4a' ? 0.3 : 0), pz)
    g.rotation.y = ry
    scene.add(g)
  }
  // ceramic mug with coffee
  {
    const prof = [[0, 0], [0.33, 0], [0.36, 0.02], [0.37, 0.5], [0.385, 0.84], [0.37, 0.86], [0.345, 0.84], [0.335, 0.5], [0.31, 0.06], [0, 0.06]].map(([a, b]) => new THREE.Vector2(a, b))
    const mugMat = new THREE.MeshPhysicalMaterial({ color: dark ? '#d9d2c4' : '#efe9de', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 })
    const mug = new THREE.Group()
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mugMat)
    body.castShadow = body.receiveShadow = true
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 14, 32, Math.PI * 1.25), mugMat)
    handle.position.set(0.37, 0.44, 0); handle.rotation.z = -Math.PI * 0.62
    handle.castShadow = true
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.338, 40), new THREE.MeshPhysicalMaterial({ color: '#2a160b', roughness: 0.15, clearcoat: 1 }))
    coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.72
    mug.add(body, handle, coffee)
    mug.position.set(mobile ? -2.0 : -1.7, 0, -1.9)
    mug.rotation.y = 0.8
    scene.add(mug)
  }
  // pencil: hexagonal lacquered barrel, ferrule, eraser, sharpened cone with graphite
  {
    const pencil = new THREE.Group()
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 6), new THREE.MeshPhysicalMaterial({ color: '#e0a92a', roughness: 0.35, clearcoat: 0.8 }))
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.008, 0.2, 6), new THREE.MeshStandardMaterial({ color: '#d8b58a', roughness: 0.9 }))
    cone.position.y = 0.85
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.04, 8), new THREE.MeshStandardMaterial({ color: '#333', metalness: 0.5, roughness: 0.4 }))
    tip.position.y = 0.97
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.12, 20), new THREE.MeshStandardMaterial({ color: '#c8c8c0', metalness: 1, roughness: 0.3 }))
    ferrule.position.y = -0.81
    const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.1, 20), new THREE.MeshStandardMaterial({ color: '#e58a8a', roughness: 0.9 }))
    eraser.position.y = -0.92
    pencil.add(barrel, cone, tip, ferrule, eraser)
    pencil.traverse((o) => { o.castShadow = true })
    pencil.rotation.set(Math.PI / 2, 0, -1.1)
    pencil.position.set(BX + 2.35, 0.045, 0.7)
    scene.add(pencil)
  }
  // dust in the lamp light (night only)
  let dust: THREE.Points | null = null
  if (dark && q > 0) {
    const n = 260, pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { pos[i * 3] = -2 + r() * 5; pos[i * 3 + 1] = 0.3 + r() * 3.5; pos[i * 3 + 2] = -2 + r() * 3 }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffd9a0', size: 0.018, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }))
    scene.add(dust)
  }

  /* ------------------------------------------------ story */
  const look = new THREE.Vector3()
  const keys: [number, number[], number[]][] = mobile
    ? [[0, [0.2, 10, 6], [0, 0, 0]], [0.3, [0.4, 6.6, 6.4], [0, 0, 0.3]], [0.75, [0.1, 6.2, 5.4], [0, 0, 0.2]], [1, [0.95, 1.6, 0.9], [0.95, 0, -0.1]]]
    : [[0, [BX + 0.4, 8.5, 5.2], [BX, 0, 0]], [0.3, [BX + 1.1, 4.4, 4.9], [BX - 0.1, 0, 0.15]], [0.75, [BX + 0.6, 4.1, 4.3], [BX - 0.3, 0, 0.05]], [1, [BX + 1.0, 2.05, 1.55], [BX + 0.82, 0, -0.1]]]
  const camAt = (p: number) => {
    let i = 0
    while (i < keys.length - 2 && p > keys[i + 1][0]) i++
    const [p0, c0, l0] = keys[i], [p1, c1, l1] = keys[i + 1]
    const t = smooth(seg(p, p0, p1))
    camera.position.set(lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t))
    look.set(lerp(l0[0], l1[0], t), lerp(l0[1], l1[1], t), lerp(l0[2], l1[2], t))
  }

  return {
    anchors: [aCover, aPage, aEdge, aRibbon],
    exposure: dark ? 1.05 : 1,
    ao: 0.18,
    bloom: dark ? { strength: 0.25, radius: 0.4, threshold: 0.85 } : undefined,
    update(p, t) {
      // land: drops in with a small settle
      const land = seg(p, 0, 0.12)
      const drop = (1 - smooth(land))
      book.position.y = drop * 1.6 + Math.sin(land * Math.PI) * 0.0
      book.rotation.set(drop * 0.25, drop * -0.5, drop * 0.08)
      // cover opens; the spine flattens as the book lies open
      const open = smooth(seg(p, 0.15, 0.3))
      front.rotation.z = open * Math.PI
      spineMesh.scale.x = lerp(0.42, 0.16, open)
      spine.children.forEach((c) => { if (c !== spineMesh) c.scale.x = lerp(0.42, 0.16, open) })
      for (let k = 0; k < NL; k++) setLeaf(k, smooth(seg(p, 0.33 + k * 0.14, 0.45 + k * 0.14)))
      camAt(p)
      camera.position.x += Math.sin(t * 0.25) * 0.04
      camera.lookAt(look)
      if (dust) { const a = dust.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + 0.0016; if (y > 3.8) y = 0.3; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t * 0.4 + i) * 0.0006) } a.needsUpdate = true }
    },
  }
}
