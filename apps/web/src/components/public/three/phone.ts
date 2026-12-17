/**
 * Phone scene (PhoneNest). "Nest" here means the home where phones gather, so the scene is a
 * flagship store's display table: a solid surface with a row of handsets in clear acrylic stands,
 * each tethered by a coiled security cable, with small spec cards in front. Every handset is built
 * like a real flagship: an anodised aluminium frame with rounded edges, antenna bands, buttons, a
 * USB-C port and speaker holes; frosted back glass with a raised glass camera plateau holding three
 * lenses (metal rings, coated black glass with an iridescent sheen), a flash and a sensor; an OLED
 * panel behind glossy front glass showing a lock screen.
 * Story: the camera walks along the table, the centre phone lifts out of its stand and shows its
 * back, the camera moves in on the lenses, the phone turns, unlocks into the store's interface and
 * scrolls, then tilts toward the viewer.
 */
import * as THREE from 'three'
import { type Builder, lerp, seg, smooth } from './engine'
import { drawn, wood, wrap } from './tex'

const SANS = 'Inter, "Segoe UI", "Noto Sans", "DejaVu Sans", Arial, sans-serif'

function rrect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}
/** A flat rounded panel with UVs spanning 0 → 1 over its bounds. */
function panel(w: number, h: number, r: number, seg = 12) {
  const g = new THREE.ShapeGeometry(rrect(w, h, r), seg)
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  return g
}
const rr = (x: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(X, Y, w, h, r) }

/** A lock screen: a soft wallpaper with the clock. */
function lock(x: CanvasRenderingContext2D, w: number, h: number, c1: string, c2: string) {
  const g = x.createLinearGradient(0, 0, w * 0.4, h)
  g.addColorStop(0, c1); g.addColorStop(1, c2)
  x.fillStyle = g; x.fillRect(0, 0, w, h)
  for (let k = 0; k < 3; k++) { const rg = x.createRadialGradient(w * (0.2 + k * 0.35), h * (0.55 + k * 0.12), 10, w * (0.2 + k * 0.35), h * (0.55 + k * 0.12), w * 0.7); rg.addColorStop(0, 'rgba(255,255,255,0.22)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, w, h) }
  x.fillStyle = 'rgba(255,255,255,0.92)'; x.textAlign = 'center'
  const k = w / 720
  x.font = `300 ${Math.round(170 * k)}px ${SANS}`; x.fillText('09:41', w / 2, h * 0.24)
  x.fillStyle = '#000'; rr(x, w / 2 - 110 * k, 22 * k, 220 * k, 62 * k, 31 * k); x.fill()
  x.fillStyle = 'rgba(255,255,255,0.85)'; rr(x, w / 2 - 110 * k, h - 26 * k, 220 * k, 10 * k, 5 * k); x.fill()
  for (const cx of [110 * k, w - 110 * k]) { x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(cx, h - 120 * k, 46 * k, 0, Math.PI * 2); x.fill() }
  x.textAlign = 'left'
}

export const buildPhone: Builder = ({ scene, camera, accent, bg, dark, mobile, q, texts }) => {
  const vi = texts.lang === 'vi'
  scene.fog = new THREE.Fog(bg, 16, 40)
  scene.environmentIntensity = dark ? 0.55 : 0.9
  const acc = `#${accent.getHexString()}`

  /* ------------------------------------------------ store lighting: soft ceiling key, rim lights */
  scene.add(new THREE.HemisphereLight(dark ? '#30384a' : '#ffffff', dark ? '#0a0a0c' : '#c9c4ba', dark ? 0.35 : 0.85))
  const key = new THREE.SpotLight('#ffffff', dark ? 80 : 90, 40, 0.55, 0.8, 1.4)
  key.position.set(4, 12, 2)
  key.target.position.set(0, 1.5, 0)
  key.castShadow = true
  key.shadow.mapSize.set(q === 2 ? 2048 : 1024, q === 2 ? 2048 : 1024)
  key.shadow.bias = -0.0003
  key.shadow.radius = 5
  scene.add(key, key.target)
  const softFill = new THREE.DirectionalLight('#ffffff', dark ? 0.45 : 0.8); softFill.position.set(-3, 3, 10); scene.add(softFill)
  const rimA = new THREE.DirectionalLight(acc, dark ? 1.8 : 0.9); rimA.position.set(-6, 3, -5); scene.add(rimA)
  const rimB = new THREE.DirectionalLight('#ffd8b0', dark ? 1.0 : 0.7); rimB.position.set(6, 2, -4); scene.add(rimB)

  /* ------------------------------------------------ the display table: solid top with an eased edge */
  const TW = 26, TD = 7
  {
    const top = dark ? wood(1024, 21) : null
    if (top) { top.map.repeat.set(3, 1); top.bump.repeat.set(3, 1) }
    const mat = dark
      ? new THREE.MeshPhysicalMaterial({ map: top!.map, bumpMap: top!.bump, bumpScale: 0.4, color: '#7a5a44', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 })
      : new THREE.MeshPhysicalMaterial({ color: '#f1efea', roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 }) // a solid-surface (Corian-like) top
    const s = rrect(TW, TD, 0.6)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 12 })
    g.rotateX(-Math.PI / 2)
    const table = new THREE.Mesh(g, mat)
    table.position.set(0, -0.42, 0.6)
    table.receiveShadow = true
    scene.add(table)
    // a soft light strip under the edge
    const glow = new THREE.Mesh(new THREE.BoxGeometry(TW - 1, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: dark ? acc : '#ffffff', toneMapped: false }))
    glow.position.set(0, -0.5, 0.6 + TD / 2 - 0.2)
    if (dark) scene.add(glow)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: dark ? '#0d0f12' : '#e7e4de', roughness: 0.8 }))
    floor.rotation.x = -Math.PI / 2; floor.position.y = -4
    scene.add(floor)
  }

  /* ------------------------------------------------ one handset (3 × real size) */
  const W = 2.16, H = 4.41, D = 0.25, R = 0.36, bev = 0.05
  const SW = W - bev * 2 - 0.08, SH = H - bev * 2 - 0.08
  const holeMat = new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.9 })
  const frameGeo = (() => {
    const s = rrect(W - bev * 2, H - bev * 2, R - bev)
    const g = new THREE.ExtrudeGeometry(s, { depth: D - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.98, bevelSegments: q === 0 ? 3 : 6, curveSegments: q === 0 ? 12 : 24 })
    g.translate(0, 0, -(D - bev * 2) / 2)
    return g
  })()
  const glassGeo = panel(W - bev * 2 + 0.01, H - bev * 2 + 0.01, R - bev)
  const screenGeo = panel(SW, SH, R - bev - 0.05)
  const frontMat = new THREE.MeshPhysicalMaterial({ color: '#030304', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0 })
  const lensMat = new THREE.MeshPhysicalMaterial({ color: '#05070a', roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 520] })
  const innerMat = new THREE.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.3, metalness: 0.8 })

  const makePhone = (frameCol: THREE.Color, backCol: THREE.Color, screenMat: THREE.Material, full: boolean) => {
    const body = new THREE.Group()
    const frameMat = new THREE.MeshPhysicalMaterial({ color: frameCol, metalness: 1, roughness: 0.26, clearcoat: 0.3, clearcoatRoughness: 0.2 })
    const frame = new THREE.Mesh(frameGeo, frameMat); frame.castShadow = true; body.add(frame)
    const bandMat = new THREE.MeshStandardMaterial({ color: frameCol.clone().multiplyScalar(0.7), roughness: 0.6 })
    for (const [x, y, w, h] of [[-W / 2, 1.5, 0.012, 0.03], [W / 2, 1.5, 0.012, 0.03], [-W / 2, -1.6, 0.012, 0.03], [W / 2, -1.6, 0.012, 0.03], [0.6, H / 2, 0.03, 0.012], [-0.6, -H / 2, 0.03, 0.012]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, D * 0.55), bandMat); b.position.set(x, y, 0); body.add(b)
    }
    const btn = (x: number, y: number, len: number) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, len, 4, 12), frameMat); m.scale.set(1, 1, 1.4); m.position.set(x, y, 0); m.castShadow = true; body.add(m) }
    btn(-W / 2 - 0.012, 1.25, 0.12); btn(-W / 2 - 0.012, 0.86, 0.32); btn(-W / 2 - 0.012, 0.42, 0.32); btn(W / 2 + 0.012, 0.75, 0.55)
    const port = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.2, 4, 12), holeMat); port.rotation.z = Math.PI / 2; port.position.set(0, -H / 2 + 0.03, 0); body.add(port)
    if (full) {
      const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 10), holeMat, 12)
      const m4 = new THREE.Matrix4()
      for (let i = 0; i < 12; i++) { const side = i < 6 ? -1 : 1, k = i % 6; m4.makeTranslation(side * (0.32 + k * 0.075), -H / 2 + 0.02, 0); holes.setMatrixAt(i, m4) }
      body.add(holes)
    }
    const backMat = new THREE.MeshPhysicalMaterial({ color: backCol, roughness: 0.55, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.45 })
    const backGlass = new THREE.Mesh(glassGeo, backMat); backGlass.position.z = -D / 2 - 0.0015; backGlass.rotation.y = Math.PI; body.add(backGlass)
    const cam = new THREE.Group(); cam.position.set(-W / 2 + 0.62, H / 2 - 0.62, -D / 2); cam.rotation.y = Math.PI; body.add(cam)
    const s = rrect(1.0, 1.0, 0.24)
    const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4, curveSegments: 16 }), new THREE.MeshPhysicalMaterial({ color: backCol, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02, metalness: 0.15 }))
    plate.castShadow = true; cam.add(plate)
    const ringMat = new THREE.MeshPhysicalMaterial({ color: frameCol, metalness: 1, roughness: 0.18 })
    for (const [x, y] of [[-0.24, 0.24], [-0.24, -0.24], [0.24, 0]]) {
      const l = new THREE.Group(); l.position.set(x, y, 0.04)
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.09, 48, 1, true), ringMat); ring.rotation.x = Math.PI / 2; ring.position.z = 0.045
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.012, 10, 48), ringMat); lip.position.z = 0.09
      const base = new THREE.Mesh(new THREE.CircleGeometry(0.18, 48), new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.5 })); base.position.z = 0.03
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 40, 12, 0, Math.PI * 2, 0, 0.47), lensMat); dome.rotation.x = Math.PI / 2; dome.position.z = 0.085 - 0.4 * Math.cos(0.47)
      l.add(ring, lip, base, dome)
      if (full) {
        const ir1 = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.008, 8, 40), innerMat); ir1.position.z = 0.05
        const ir2 = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 8, 40), innerMat); ir2.position.z = 0.055
        const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), new THREE.MeshBasicMaterial({ color: '#000' })); pupil.position.z = 0.06
        l.add(ir1, ir2, pupil)
      }
      cam.add(l)
    }
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.07, 32), new THREE.MeshStandardMaterial({ color: '#fff4d6', roughness: 0.4, emissive: '#ffe9b0', emissiveIntensity: 0.15 })); flash.position.set(0.25, 0.3, 0.045)
    const sensor = new THREE.Mesh(new THREE.CircleGeometry(0.06, 32), new THREE.MeshPhysicalMaterial({ color: '#101114', roughness: 0.1, clearcoat: 1 })); sensor.position.set(0.25, -0.3, 0.045)
    cam.add(flash, sensor)
    const front = new THREE.Mesh(glassGeo, frontMat); front.position.z = D / 2 + 0.0015; body.add(front)
    const screen = new THREE.Mesh(screenGeo, screenMat); screen.position.z = D / 2 + 0.003; body.add(screen)
    return { body, cam }
  }

  /* ------------------------------------------------ stands, tethers and spec cards */
  const LEAN = 0.24
  const acrylic = new THREE.MeshPhysicalMaterial({ color: dark ? '#9fb0c4' : '#dfe8f0', roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: dark ? 0.16 : 0.12, depthWrite: false, envMapIntensity: 0.6 })
  const standY = 0.12 + (H / 2) * Math.cos(LEAN)
  const stand = (x: number, z: number, ry: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.9), acrylic); base.position.set(0, 0.06, 0); g.add(base)
    const backP = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.1), acrylic); backP.position.set(0, 1.35, -0.02); backP.rotation.x = -LEAN; g.add(backP)
    const lip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.1), acrylic); lip.position.set(0, 0.2, 0.72); g.add(lip)
    scene.add(g)
    return g
  }
  const tether = (x: number, z: number, ry: number, puckCol: string) => {
    // coiled security cable from the phone's port down into a puck on the table
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 160; i++) { const u = i / 160, a = u * Math.PI * 2 * 14; pts.push(new THREE.Vector3(Math.cos(a) * 0.07, 0.16 + Math.sin(a) * 0.07 * 0.2, 0.62 + u * 0.95).add(new THREE.Vector3(0, u * u * -0.04, 0))) }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.012, 5), new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.4 }))
    g.add(coil)
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.1, 28), new THREE.MeshStandardMaterial({ color: puckCol, metalness: 0.6, roughness: 0.35 })); puck.position.set(0, 0.05, 1.68); g.add(puck)
    scene.add(g)
  }
  const card = (x: number, z: number, ry: number, swatch: string) => {
    const t = drawn(256, 160, (c, w, h) => {
      c.fillStyle = dark ? '#16191e' : '#ffffff'; c.fillRect(0, 0, w, h)
      c.strokeStyle = acc; c.lineWidth = 4
      for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(34, 40, 8 + k * 5, 3.5 + k * 2.2, 0, 0, Math.PI * 2); c.stroke() }
      c.fillStyle = dark ? '#e6edf3' : '#0f172a'; c.font = `700 24px ${SANS}`; c.fillText(texts.name, 64, 48)
      c.fillStyle = swatch; c.beginPath(); c.arc(40, 104, 16, 0, Math.PI * 2); c.fill()
      c.strokeStyle = dark ? '#444' : '#ccc'; c.lineWidth = 2; c.stroke()
      c.fillStyle = dark ? '#7a8594' : '#8a93a0'; for (let k = 0; k < 3; k++) c.fillRect(72, 92 + k * 14, 140 - k * 30, 6)
    })
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.56, 0.02), [acrylic, acrylic, acrylic, acrylic, new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.5 }), acrylic])
    m.position.set(x + Math.cos(ry) * 0.95 + Math.sin(ry) * 1.7, 0.3, z - Math.sin(ry) * 0.95 + Math.cos(ry) * 1.7); m.rotation.set(-0.5, ry, 0)
    scene.add(m)
  }

  /* ------------------------------------------------ the row of display phones */
  const tones = [['#2b2d31', '#2e3036'], ['#cfc9bf', '#d8d2c8'], ['#3c4c6a', '#44567a'], ['#d9c6ad', '#e4d4be'], ['#4c5a4e', '#56665a'], ['#bfc3c9', '#cdd1d6']]
  const wall = [['#1d2b4a', '#6a3a6a'], ['#3a2a1a', '#c08a50'], ['#0f2a4a', '#3a7ac0'], ['#4a3020', '#e0b080'], ['#16302a', '#5a9a7a'], ['#2a2e36', '#9aa4b0']]
  const nSide = mobile || q === 0 ? 2 : 3
  const displayMats: THREE.MeshPhysicalMaterial[] = []
  for (let k = -nSide; k <= nSide; k++) {
    if (k === 0) continue
    const x = k * 3.6, z = -Math.abs(k) * 0.6, ry = -k * 0.08
    const ti = (k + 3 + (k > 0 ? -1 : 0)) % tones.length
    const lockTex = drawn(360, Math.round((360 * SH) / SW), (c, w, h) => lock(c, w, h, wall[ti][0], wall[ti][1]))
    const sm = new THREE.MeshPhysicalMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: lockTex.tex, emissiveIntensity: dark ? 0.75 : 0.85, roughness: 0.12, clearcoat: 0.4, envMapIntensity: 0.3 })
    displayMats.push(sm)
    const ph = makePhone(new THREE.Color(tones[ti][0]), new THREE.Color(tones[ti][1]), sm, false)
    ph.body.position.set(x, standY, z)
    ph.body.rotation.set(-LEAN, ry, 0, 'YXZ')
    scene.add(ph.body)
    stand(x, z, ry); tether(x, z, ry, tones[ti][0]); card(x, z, ry, tones[ti][1])
  }
  stand(0, 0, 0); card(0, 0, 0, acc)

  /* ------------------------------------------------ the hero handset with the store interface */
  const PX = 720, PY = Math.round((PX * SH) / SW)
  let scroll = 0, boot = 0
  const page = (x: CanvasRenderingContext2D, w: number, h: number) => {
    const light = !dark
    const bgc = light ? '#f5f6f8' : '#0d1117', fg = light ? '#0f172a' : '#e6edf3', fg2 = light ? '#5b6474' : '#94a3b8', card = light ? '#ffffff' : '#161b22'
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h)
    if (boot < 0) { lock(x, w, h, '#0b1f4a', acc); return }
    if (boot < 1) { // splash: the nest mark grows in the dark
      x.globalAlpha = Math.min(1, boot * 2)
      x.strokeStyle = acc; x.lineWidth = 10
      for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(w / 2, h * 0.46, 70 + k * 26, 30 + k * 12, 0, 0, Math.PI * (0.25 + boot * 0.75) * 2); x.stroke() }
      x.fillStyle = '#fff'; x.font = `700 54px ${SANS}`; x.textAlign = 'center'; x.fillText(texts.name, w / 2, h * 0.62)
      x.globalAlpha = 1
      return
    }
    x.fillStyle = bgc; x.fillRect(0, 0, w, h)
    x.save(); x.translate(0, -scroll)
    let y = 150
    // header
    x.textAlign = 'left'
    x.strokeStyle = acc; x.lineWidth = 6
    for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(70, y, 16 + k * 8, 7 + k * 3.5, 0, 0, Math.PI * 2); x.stroke() }
    x.fillStyle = fg; x.font = `800 46px ${SANS}`; x.fillText(texts.name, 120, y + 16)
    x.fillStyle = card; rr(x, w - 110, y - 34, 70, 70, 35); x.fill()
    x.strokeStyle = fg; x.lineWidth = 4; x.beginPath(); x.moveTo(w - 92, y - 8); x.lineTo(w - 82, y + 14); x.lineTo(w - 58, y + 14); x.lineTo(w - 52, y - 4); x.lineTo(w - 86, y - 4); x.stroke()
    x.fillStyle = acc; x.beginPath(); x.arc(w - 50, y - 26, 13, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.font = `700 18px ${SANS}`; x.textAlign = 'center'; x.fillText('2', w - 50, y - 20); x.textAlign = 'left'
    y += 70
    // search
    x.fillStyle = card; rr(x, 40, y, w - 80, 84, 42); x.fill()
    x.strokeStyle = fg2; x.lineWidth = 4; x.beginPath(); x.arc(92, y + 40, 15, 0, Math.PI * 2); x.moveTo(103, y + 51); x.lineTo(116, y + 64); x.stroke()
    x.fillStyle = fg2; x.font = `30px ${SANS}`; x.fillText(vi ? 'Tìm điện thoại…' : 'Search phones…', 136, y + 52)
    y += 120
    // hero banner
    const g = x.createLinearGradient(40, y, w - 40, y + 300)
    g.addColorStop(0, acc); g.addColorStop(1, '#0b1f4a')
    x.fillStyle = g; rr(x, 40, y, w - 80, 300, 36); x.fill()
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.arc(w - 120, y + 90, 150, 0, Math.PI * 2); x.fill()
    // a phone silhouette in the banner
    x.fillStyle = '#e8edf6'; rr(x, w - 240, y + 46, 130, 230, 26); x.fill(); x.fillStyle = '#0b1f4a'; rr(x, w - 232, y + 54, 114, 214, 20); x.fill()
    x.fillStyle = '#fff'; x.font = `700 36px ${SANS}`
    wrap(x, texts.tagline, w - 360).slice(0, 4).forEach((l, i) => x.fillText(l, 76, y + 74 + i * 44))
    y += 340
    // highlight tiles
    x.fillStyle = fg; x.font = `700 34px ${SANS}`; x.fillText(vi ? 'Điểm nổi bật' : 'Highlights', 40, y); y += 30
    texts.highlights.slice(0, 4).forEach((t, i) => {
      const cx = 40 + (i % 2) * ((w - 100) / 2 + 20), cy = y + Math.floor(i / 2) * 330, cw = (w - 100) / 2
      x.fillStyle = card; rr(x, cx, cy, cw, 310, 28); x.fill()
      x.fillStyle = light ? '#eef2f8' : '#0f141b'; rr(x, cx + 16, cy + 16, cw - 32, 150, 20); x.fill()
      x.fillStyle = acc; x.font = `800 72px ${SANS}`; x.fillText(String(i + 1).padStart(2, '0'), cx + 34, cy + 120)
      x.fillStyle = fg; x.font = `600 26px ${SANS}`
      wrap(x, t, cw - 40).slice(0, 4).forEach((l, k) => x.fillText(l, cx + 20, cy + 206 + k * 32))
    })
    y += 680
    // numbers
    x.fillStyle = fg; x.font = `700 34px ${SANS}`; x.fillText(vi ? 'Con số' : 'In numbers', 40, y); y += 30
    texts.metrics.forEach((m, i) => {
      const cy = y + i * 120
      x.fillStyle = card; rr(x, 40, cy, w - 80, 104, 24); x.fill()
      x.fillStyle = acc; x.font = `800 52px ${SANS}`; x.fillText(m.value, 70, cy + 70)
      x.fillStyle = fg2; x.font = `28px ${SANS}`; x.fillText(m.label, 250, cy + 64)
    })
    x.restore()
    // fixed chrome: status bar with the camera island, bottom tab bar, home indicator
    x.fillStyle = bgc; x.fillRect(0, 0, w, 96)
    x.fillStyle = fg; x.font = `600 30px ${SANS}`; x.fillText('09:41', 64, 64)
    x.fillRect(w - 150, 46, 8, 18); x.fillRect(w - 138, 40, 8, 24); x.fillRect(w - 126, 34, 8, 30)
    rr(x, w - 104, 38, 52, 26, 8); x.lineWidth = 3; x.strokeStyle = fg; x.stroke(); x.fillRect(w - 100, 42, 38, 18)
    x.fillStyle = '#000'; rr(x, w / 2 - 110, 22, 220, 62, 31); x.fill()
    x.fillStyle = light ? 'rgba(255,255,255,0.94)' : 'rgba(13,17,23,0.94)'; x.fillRect(0, h - 150, w, 150)
    x.fillStyle = light ? '#e2e5ea' : '#232a33'; x.fillRect(0, h - 150, w, 2)
    for (let k = 0; k < 4; k++) { const cx = w * (0.125 + k * 0.25); x.fillStyle = k === 0 ? acc : fg2; rr(x, cx - 22, h - 120, 44, 44, k === 3 ? 22 : 10); x.fill() }
    x.fillStyle = fg; rr(x, w / 2 - 110, h - 26, 220, 10, 5); x.fill()
  }
  const ui = drawn(PX, PY, page)
  const screenMat = new THREE.MeshPhysicalMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: ui.tex, emissiveIntensity: dark ? 0.8 : 0.85, roughness: 0.14, clearcoat: 0.35, clearcoatRoughness: 0.05, envMapIntensity: dark ? 0.6 : 0.15 })
  const heroCol = new THREE.Color(acc).lerp(new THREE.Color('#9aa0a8'), 0.7)
  const heroBack = new THREE.Color(acc).lerp(new THREE.Color(dark ? '#2a2e36' : '#c9ccd2'), 0.8)
  const hero = makePhone(heroCol, heroBack, screenMat, true)
  const phone = new THREE.Group()
  phone.add(hero.body)
  scene.add(phone)
  const aCam = new THREE.Object3D(); aCam.position.set(0, 0, 0.12); hero.cam.add(aCam)
  const aScreen = new THREE.Object3D(); aScreen.position.set(0.2, -0.3, D / 2 + 0.01); hero.body.add(aScreen)
  const aTop = new THREE.Object3D(); aTop.position.set(-0.4, 1.4, D / 2 + 0.01); hero.body.add(aTop)
  const aSide = new THREE.Object3D(); aSide.position.set(W / 2 + 0.03, 0.75, 0); hero.body.add(aSide)

  /* ------------------------------------------------ story */
  const look = new THREE.Vector3()
  const HZ = 3.2 // the hero comes forward of the row when it lifts
  const keys: [number, number[], number[]][] = mobile
    ? [[0, [0, 6, 22], [0, 1.6, 0]], [0.25, [-0.4, 4.6, HZ + 8.5], [-0.3, 3.9, HZ]], [0.5, [0, 3.5, HZ + 13.5], [0, 3.2, HZ]], [0.75, [0, 3.4, HZ + 12.5], [0, 3.2, HZ]], [1, [0, 3.3, HZ + 8.5], [0, 3.2, HZ]]]
    : [[0, [-11, 6.5, 21], [-8.4, 1.8, 0]], [0.25, [-1.0, 4.6, HZ + 5.8], [-0.3, 4.0, HZ]], [0.5, [-2.2, 3.5, HZ + 9.5], [-1.2, 3.1, HZ]], [0.75, [-2.0, 3.3, HZ + 8.6], [-1.1, 3.1, HZ]], [1, [-1.5, 3.5, HZ + 6.6], [-0.8, 3.3, HZ]]]
  const camAt = (p: number) => {
    let i = 0
    while (i < keys.length - 2 && p > keys[i + 1][0]) i++
    const [p0, c0, l0] = keys[i], [p1, c1, l1] = keys[i + 1]
    const t = smooth(seg(p, p0, p1))
    camera.position.set(lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t))
    look.set(lerp(l0[0], l1[0], t), lerp(l0[1], l1[1], t), lerp(l0[2], l1[2], t))
  }
  let lastScroll = -1, lastBoot = -2

  return {
    anchors: [aCam, aSide, aScreen, aTop],
    exposure: dark ? 1.0 : 0.95,
    ao: 0.35,
    bloom: dark ? { strength: 0.22, radius: 0.4, threshold: 0.9 } : undefined,
    update(p, t) {
      const lift = smooth(seg(p, 0.04, 0.16))
      const show = smooth(seg(p, 0.1, 0.22))
      const turn = smooth(seg(p, 0.3, 0.48))
      const tilt = smooth(seg(p, 0.78, 1))
      phone.position.set(0, lerp(standY, 3.3, lift) + Math.sin(t * 1.1) * 0.04 * lift, lerp(0, HZ, lift))
      const spin = (Math.PI + 0.35) * show - (Math.PI + 0.35) * turn
      phone.rotation.set(lerp(-LEAN, -0.05, lift) - tilt * 0.28, spin + 0.18 * (show - turn) * Math.sin(t * 0.5) - tilt * 0.2, 0, 'YXZ')
      // screen: lock screen, unlock splash, then the store
      const b = p < 0.4 ? -1 : seg(p, 0.4, 0.5) + seg(p, 0.5, 0.52)
      const sc = smooth(seg(p, 0.54, 0.78)) * 560
      if (Math.abs(b - lastBoot) > 0.01 || Math.abs(sc - lastScroll) > 1) { boot = b; scroll = sc; ui.redraw(); lastBoot = b; lastScroll = sc }
      displayMats.forEach((m) => { m.emissiveIntensity = (dark ? 0.75 : 0.85) * (1 - 0.7 * seg(p, 0.12, 0.3)) })
      camAt(p)
      camera.lookAt(look)
    },
  }
}
