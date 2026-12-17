/**
 * Workspace scene (this website, v0.1.19): the developer's desk where the site is built, replacing
 * the server cabinet. Modelled on a real setup, part by part (units: 1 = 10 cm):
 * - an oak desk top on a black steel frame against a plaster wall, a felt desk mat with stitching;
 * - a 27-inch monitor (thin bezel, rounded back, neck and foot) showing this site's bento overview,
 *   switching between Vietnamese and English, with a bias-light strip behind it;
 * - a laptop open at an angle with a terminal running `docker compose ps` (the five services, only
 *   web and api published on localhost, as in docker-compose.yml);
 * - a small-form-factor home server with a perforated front and one status LED per service;
 * - a 60% mechanical keyboard (sculpted keycaps, accent Esc and Enter, coiled cable), a mouse;
 * - a spiral notebook with the release check list being ticked, a pencil, a mug of coffee,
 *   a succulent in a terracotta pot, an architect lamp that lights the desk at night.
 * Story: the lamp and the screens wake, the terminal lists the services, the server LEDs come up,
 * the monitor flips languages, the check list fills, then the camera moves into the monitor.
 */
import * as THREE from 'three'
import { type Builder, bake, lerp, roundedBox, seg, smooth } from './engine'
import { drawn, makeNoise, wood } from './tex'

const MONO = '"JetBrains Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace'
const SANS = 'Inter, "Segoe UI", "Noto Sans", "DejaVu Sans", Arial, sans-serif'
const SERIF = '"Noto Serif", "Times New Roman", "DejaVu Serif", serif'

export const buildDesk: Builder = ({ scene, camera, accent, bg, dark, mobile, q, texts }) => {
  const acc = `#${accent.getHexString()}`
  const vi = texts.lang === 'vi'
  scene.fog = new THREE.Fog(bg, 40, 90)
  scene.environmentIntensity = dark ? 0.18 : 0.7

  /* ------------------------------------------------ light: a window on the left by day, the lamp and screens by night */
  scene.add(new THREE.HemisphereLight(dark ? '#2c3648' : '#f3f6fb', dark ? '#0b0a09' : '#8c7a66', dark ? 0.25 : 0.9))
  const sun = new THREE.DirectionalLight(dark ? '#7f95c8' : '#fff2df', dark ? 0.25 : 2.6)
  sun.position.set(-18, 22, 14); sun.target.position.set(0, 0, -1)
  sun.castShadow = true
  sun.shadow.mapSize.set(q === 2 ? 2048 : 1024, q === 2 ? 2048 : 1024)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -8, near: 5, far: 70 })
  scene.add(sun, sun.target)

  const OX = mobile ? 0 : 3.4
  const desk = new THREE.Group(); desk.position.x = OX; scene.add(desk)
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = desk) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o
  }
  const rbox = (w: number, h: number, d: number, rad: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = desk) => {
    const o = new THREE.Mesh(roundedBox(w, h, d, rad, 3), m); o.position.set(x, y, z); parent.add(o); return o
  }
  const tube = (pts: THREE.Vector3[], rad: number, m: THREE.Material, parent: THREE.Object3D = desk, seg = 64) => {
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, rad, 8), m); parent.add(o); return o
  }
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

  /* ------------------------------------------------ materials */
  const wd = wood(1024, 31, !dark)
  wd.map.repeat.set(1.2, 1); wd.bump.repeat.set(1.2, 1)
  const oak = new THREE.MeshPhysicalMaterial({ map: wd.map, bumpMap: wd.bump, bumpScale: 0.6, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 })
  const steel = new THREE.MeshStandardMaterial({ color: '#1d1f22', metalness: 0.6, roughness: 0.45 })
  const alu = new THREE.MeshStandardMaterial({ color: dark ? '#8d9196' : '#b9bdc2', metalness: 0.9, roughness: 0.32 })
  const blackPlastic = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.55, metalness: 0.1 })
  const satin = new THREE.MeshStandardMaterial({ color: '#232528', roughness: 0.38, metalness: 0.2 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#111213', roughness: 0.9 })
  const felt = new THREE.MeshStandardMaterial({ color: dark ? '#2b2e31' : '#3d4145', roughness: 1 })
  const stitch = new THREE.MeshStandardMaterial({ color: '#6b7075', roughness: 1 })
  const ceramic = new THREE.MeshPhysicalMaterial({ color: '#f2efe8', roughness: 0.2, clearcoat: 0.6 })
  const coffee = new THREE.MeshStandardMaterial({ color: '#2a1608', roughness: 0.15 })
  const terracotta = new THREE.MeshStandardMaterial({ color: '#b5653f', roughness: 0.9 })
  const soilM = new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 1 })
  const paper = new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.92 })
  const accentM = new THREE.MeshStandardMaterial({ color: acc, roughness: 0.45 })

  /* ------------------------------------------------ room: wall, skirting, floor */
  {
    const n = makeNoise(5)
    const plaster = drawn(512, 512, (x, w, h) => {
      const img = x.createImageData(w, h)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, a = n(i / w, j / h, 5, 8); const c = (dark ? 46 : 226) + (a - 0.5) * (dark ? 10 : 16); img.data[k] = c; img.data[k + 1] = c * 0.99; img.data[k + 2] = c * 0.96; img.data[k + 3] = 255 }
      x.putImageData(img, 0, 0)
    })
    plaster.tex.wrapS = plaster.tex.wrapT = THREE.RepeatWrapping; plaster.tex.repeat.set(4, 2)
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ map: plaster.tex, roughness: 0.95 }))
    wall.position.set(0, 8, -4.8); wall.receiveShadow = true; scene.add(wall)
    const fl = wood(1024, 7, !dark); fl.map.repeat.set(8, 8); fl.bump.repeat.set(8, 8)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ map: fl.map, bumpMap: fl.bump, roughness: 0.7 }))
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -7.4, 15); floor.receiveShadow = true; scene.add(floor)
    box(90, 0.8, 0.15, new THREE.MeshStandardMaterial({ color: dark ? '#2b2d30' : '#f4f2ee', roughness: 0.6 }), 0, -7.0, -4.72, scene)
  }

  /* ------------------------------------------------ desk: oak top with eased edges on a steel frame */
  const deskTop = rbox(17, 0.4, 7.6, 0.08, oak, 0, -0.28, 0) // the bevel adds 0.08: top face at y = 0
  deskTop.receiveShadow = true
  for (const sx of [-1, 1]) {
    box(0.5, 7.0, 0.5, steel, sx * 7.6, -3.9, 2.9); box(0.5, 7.0, 0.5, steel, sx * 7.6, -3.9, -2.9)
    box(0.5, 0.4, 6.3, steel, sx * 7.6, -0.6, 0); box(0.5, 0.25, 7.4, steel, sx * 7.6, -7.25, 0)
  }
  box(14.8, 0.6, 0.4, steel, 0, -0.7, -3.0)
  // cable tray under the back edge and a grommet
  box(8, 0.5, 0.8, steel, 0, -1.2, -2.8)
  { const gr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 24), blackPlastic); gr.rotation.x = Math.PI / 2; gr.position.set(1.8, 0.005, -3.3); desk.add(gr) }

  // felt desk mat with stitched border
  rbox(9.2, 0.05, 4.0, 0.02, felt, 0.4, 0.025, 1.55)
  for (const [w, d, x, z] of [[9.0, 0.02, 0.4, -0.38], [9.0, 0.02, 0.4, 3.48], [0.02, 3.86, -4.08, 1.55], [0.02, 3.86, 4.88, 1.55]] as const) box(w, 0.012, d, stitch, x, 0.074, z)

  /* ------------------------------------------------ monitor with the site on screen */
  const MW = 6.0, MH = 3.38, MY = 3.45, MZ = -2.25
  const screenVi = drawn(1600, 900, (x, w, h) => site(x, w, h, true))
  const screenEn = drawn(1600, 900, (x, w, h) => site(x, w, h, false))
  function site(x: CanvasRenderingContext2D, w: number, h: number, isVi: boolean) {
    const bgc = dark ? '#151917' : '#f6f7f5', card = dark ? '#1d2220' : '#ffffff', line = dark ? '#2a302d' : '#e3e6e2', fg = dark ? '#e8ece9' : '#1a1f1c', fg2 = dark ? '#9aa39e' : '#5f6862'
    x.fillStyle = bgc; x.fillRect(0, 0, w, h)
    // header: avatar, name, nav pills, language chip
    x.fillStyle = acc; x.beginPath(); x.arc(70, 52, 22, 0, Math.PI * 2); x.fill()
    x.fillStyle = fg; x.font = `600 24px ${SANS}`; x.textAlign = 'left'; x.fillText('NHUTDOAN', 104, 60)
    const nav = isVi ? ['Tổng quan', 'Giới thiệu', 'Dự án', 'Kỹ năng'] : ['Overview', 'About', 'Projects', 'Skills']
    let nx = 520
    nav.forEach((n, i) => { x.font = `500 20px ${SANS}`; const tw = x.measureText(n).width + 36; if (i === 2) { x.fillStyle = card; rr(x, nx, 32, tw, 40, 20); x.fill(); x.strokeStyle = line; x.lineWidth = 2; x.stroke() } x.fillStyle = i === 2 ? fg : fg2; x.fillText(n, nx + 18, 59); nx += tw + 8 })
    x.fillStyle = card; rr(x, w - 150, 30, 90, 44, 22); x.fill(); x.strokeStyle = line; x.lineWidth = 2; x.stroke()
    x.fillStyle = acc; x.font = `700 20px ${MONO}`; x.textAlign = 'center'; x.fillText(isVi ? 'VI' : 'EN', w - 105, 59); x.textAlign = 'left'
    x.fillStyle = line; x.fillRect(0, 100, w, 2)
    // bento grid
    const G = 18, X0 = 60, Y0 = 130, CW = (w - X0 * 2 - G * 3) / 4, RH = (h - Y0 - 50 - G * 2) / 3
    const cell = (c: number, rr0: number, cs: number, rs: number) => [X0 + c * (CW + G), Y0 + rr0 * (RH + G), cs * CW + (cs - 1) * G, rs * RH + (rs - 1) * G] as const
    const drawCard = (c: number, r0: number, cs: number, rs: number, fill = card) => { const [cx, cy, cw, ch] = cell(c, r0, cs, rs); x.fillStyle = fill; rr(x, cx, cy, cw, ch, 22); x.fill(); x.strokeStyle = line; x.lineWidth = 2; x.stroke(); return [cx, cy, cw, ch] as const }
    {
      const [cx, cy, cw] = drawCard(0, 0, 2, 2)
      x.fillStyle = acc; x.font = `500 18px ${MONO}`; x.fillText(isVi ? 'DỰ ÁN · ĐANG XEM' : 'PROJECT · YOU ARE HERE', cx + 34, cy + 52)
      x.fillStyle = fg; x.font = `700 50px ${SANS}`
      words(x, texts.name, cw - 68).forEach((l, i) => x.fillText(l, cx + 34, cy + 120 + i * 58))
      x.fillStyle = fg2; x.font = `400 22px ${SANS}`
      words(x, isVi === vi ? texts.tagline : texts.other?.tagline ?? texts.tagline, cw - 68).slice(0, 3).forEach((l, i) => x.fillText(l, cx + 34, cy + 270 + i * 32))
    }
    texts.metrics.slice(0, 2).forEach((m, i) => {
      const [cx, cy] = drawCard(2 + i, 0, 1, 1)
      x.fillStyle = acc; x.font = `700 64px ${SANS}`; x.fillText(m.value, cx + 28, cy + 92)
      x.fillStyle = fg2; x.font = `400 20px ${SANS}`; x.fillText(isVi === vi ? m.label : texts.other?.metrics[i] ?? m.label, cx + 28, cy + 128)
    })
    {
      const [cx, cy, cw, ch] = drawCard(2, 1, 2, 1, dark ? '#0f1412' : '#0f1412')
      x.font = `400 17px ${MONO}`
      const code = ['const t = useT()', `<h1>{t('${isVi ? 'Dự án' : 'Projects'}', 'Projects')}</h1>`, '<Bento cols={4} gap={18}>', '  <Stage3D scene="workspace" />', '</Bento>']
      code.forEach((l, i) => { x.fillStyle = i === 3 ? acc : '#c9d4cc'; x.fillText(l, cx + 28, cy + 44 + i * 28) })
      x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(cx + cw - 120, cy + 20, 90, ch - 40)
    }
    const labels = isVi ? ['Kỹ năng', 'Học vấn & Kinh nghiệm', 'Dự án', 'Liên hệ'] : ['Skills', 'Education & Experience', 'Projects', 'Contact']
    labels.forEach((l, i) => {
      const [cx, cy, cw, ch] = drawCard(i, 2, 1, 1)
      x.fillStyle = fg; x.font = `600 24px ${SANS}`; words(x, l, cw - 56).forEach((s, k) => x.fillText(s, cx + 28, cy + 50 + k * 30))
      // small bar chart / progress strokes for texture
      for (let k = 0; k < 6; k++) { x.fillStyle = k === i + 1 ? acc : line; const bh = 14 + ((k * 37 + i * 11) % 50); x.fillRect(cx + 28 + k * 26, cy + ch - 28 - bh, 16, bh) }
    })
  }
  function rr(x: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, R: number) { x.beginPath(); x.roundRect(X, Y, W, H, R) }
  function words(x: CanvasRenderingContext2D, s: string, maxW: number) { const out: string[] = []; let line = ''; for (const wd2 of s.split(' ')) { const t = line ? line + ' ' + wd2 : wd2; if (x.measureText(t).width > maxW && line) { out.push(line); line = wd2 } else line = t } if (line) out.push(line); return out }
  const screenMat = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: vi ? screenVi.tex : screenEn.tex, emissiveIntensity: 0, roughness: 0.5, metalness: 0, envMapIntensity: 0.08 })
  const monitor = new THREE.Group(); monitor.position.set(0, MY, MZ); monitor.rotation.x = -0.04; desk.add(monitor)
  rbox(MW + 0.14, MH + 0.16, 0.14, 0.04, satin, 0, -0.02, 0, monitor)
  box(MW + 0.1, 0.32, 0.02, blackPlastic, 0, -MH / 2 - 0.1, 0.07, monitor) // chin
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), screenMat); screen.position.z = 0.072; monitor.add(screen)
  rbox(3.4, 2.4, 0.5, 0.2, satin, 0, 0.1, -0.28, monitor)
  for (let k = -4; k <= 4; k++) box(0.06, 0.02, 0.3, blackPlastic, k * 0.3, 1.25, -0.3, monitor) // vents
  box(0.5, 2.6, 0.22, alu, 0, -2.0, -0.58, monitor)
  rbox(2.3, 0.08, 1.7, 0.04, alu, 0, 0.04, MZ - 0.25)
  // bias light behind the monitor
  const strip = new THREE.Mesh(new THREE.BoxGeometry(MW - 0.6, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: acc }))
  strip.position.set(0, MH / 2 - 0.2, -0.56); monitor.add(strip)
  const bias = new THREE.PointLight(acc, 0, 9, 1.6); bias.position.set(0, MY + 0.8, -3.6); desk.add(bias)
  const glow = new THREE.SpotLight('#cfe3ff', 0, 12, 0.9, 0.8, 1.5); glow.position.set(0, MY, MZ + 0.4); glow.target.position.set(0, 0, 2.5); desk.add(glow, glow.target)
  // a sticky note on the bezel (the check list lives in the notebook)
  const note = drawn(256, 256, (x, w, h) => { x.fillStyle = '#ffe680'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,0.06)'; x.fillRect(0, 0, w, 40); x.fillStyle = '#3b3320'; x.font = `600 46px ${MONO}`; x.textAlign = 'center'; x.fillText('v0.1.19', w / 2, h * 0.55); x.font = `400 26px ${SANS}`; x.fillText(vi ? 'kiểm tra' : 'to check', w / 2, h * 0.78) })
  { const nm = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: note.tex, roughness: 0.9 })); nm.position.set(MW / 2 - 0.25, -MH / 2 + 0.05, 0.085); nm.rotation.z = -0.06; monitor.add(nm) }

  /* ------------------------------------------------ laptop with a terminal */
  let termN = 0
  const term = drawn(1024, 640, (x, w, h) => {
    x.fillStyle = '#0d1110'; x.fillRect(0, 0, w, h)
    x.fillStyle = '#1b2220'; x.fillRect(0, 0, w, 40)
    ;['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(26 + i * 24, 20, 7, 0, Math.PI * 2); x.fill() })
    x.fillStyle = '#8d9892'; x.font = `500 18px ${MONO}`; x.textAlign = 'center'; x.fillText('~/pdw — zsh', w / 2, 26); x.textAlign = 'left'
    const rows: [string, string][] = [
      ['~/pdw $ docker compose ps', '#e6ede8'],
      ['NAME    STATUS          PORTS', '#7d8a83'],
      ['web     Up (healthy)    127.0.0.1:3000->80', '#e6ede8'],
      ['api     Up (healthy)    127.0.0.1:8080->8080', '#e6ede8'],
      ['intel   Up (healthy)    (internal)', '#9fb3a8'],
      ['db      Up (healthy)    (internal)', '#9fb3a8'],
      ['redis   Up (healthy)    (internal)', '#9fb3a8'],
      ['~/pdw $ ', '#e6ede8'],
    ]
    x.font = `400 26px ${MONO}`
    rows.slice(0, termN).forEach(([s, c], i) => {
      x.fillStyle = c; x.fillText(s, 34, 96 + i * 54)
      if (i >= 2 && i <= 6) { x.fillStyle = '#28c840'; x.beginPath(); x.arc(20, 88 + i * 54, 5, 0, Math.PI * 2); x.fill() }
    })
    if (termN >= rows.length) { x.fillStyle = acc; x.fillRect(150, 74 + 7 * 54, 14, 28) }
  })
  const termMat = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: term.tex, emissiveIntensity: 0, roughness: 0.5, envMapIntensity: 0.08 })
  const laptop = new THREE.Group(); laptop.position.set(5.6, 0.06, 0.2); laptop.rotation.y = -0.42; desk.add(laptop)
  rbox(3.1, 0.12, 2.15, 0.05, alu, 0, 0.06, 0, laptop)
  const kb = drawn(512, 256, (x, w, h) => {
    x.fillStyle = '#1a1c1e'; x.fillRect(0, 0, w, h)
    for (let row = 0; row < 6; row++) for (let c = 0; c < 14; c++) { x.fillStyle = '#0c0d0e'; x.fillRect(8 + c * 35.5, 8 + row * 41, 31, 36) }
  })
  { const k = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.05), new THREE.MeshStandardMaterial({ map: kb.tex, roughness: 0.7 })); k.rotation.x = -Math.PI / 2; k.position.set(0, 0.172, -0.35); laptop.add(k) }
  { const tp = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.68), new THREE.MeshStandardMaterial({ color: dark ? '#7f8388' : '#a9adb2', metalness: 0.6, roughness: 0.25 })); tp.rotation.x = -Math.PI / 2; tp.position.set(0, 0.172, 0.62); laptop.add(tp) }
  const lid = new THREE.Group(); lid.position.set(0, 0.17, -1.07); lid.rotation.x = -0.32; laptop.add(lid)
  rbox(3.1, 2.1, 0.07, 0.04, alu, 0, 1.05, -0.035, lid)
  box(2.98, 1.98, 0.01, blackPlastic, 0, 1.06, 0.012, lid)
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.82, 1.76), termMat); s.position.set(0, 1.08, 0.019); lid.add(s) }

  /* ------------------------------------------------ home server: perforated front, one LED per service */
  const server = new THREE.Group(); server.position.set(-5.6, 0, -2.6); server.rotation.y = 0.32; desk.add(server)
  rbox(1.7, 2.3, 2.2, 0.08, satin, 0, 1.15, 0, server)
  const mesh = drawn(256, 256, (x, w, h) => { x.fillStyle = '#2a2c2f'; x.fillRect(0, 0, w, h); x.fillStyle = '#0a0a0b'; for (let j = 0; j < 22; j++) for (let i = 0; i < 18; i++) { x.beginPath(); x.arc(14 + i * 13 + (j % 2) * 6, 14 + j * 11, 4, 0, Math.PI * 2); x.fill() } })
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.7), new THREE.MeshStandardMaterial({ map: mesh.tex, bumpMap: mesh.tex, bumpScale: 1.5, roughness: 0.6, metalness: 0.4 })); f.position.set(0, 1.35, 1.102); server.add(f) }
  const leds: THREE.MeshStandardMaterial[] = []
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshStandardMaterial({ color: '#111', emissive: i === 0 ? acc : '#2fd06a', emissiveIntensity: 0 })
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), m); l.position.set(-0.55 + i * 0.16, 0.3, 1.103); server.add(l); leds.push(m)
  }
  { const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 20), alu); pb.rotation.x = Math.PI / 2; pb.position.set(0.55, 0.3, 1.11); server.add(pb) }
  for (const sx of [-0.75, 0.75]) for (const sz of [-0.9, 0.9]) { const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), rubber); ft.position.set(sx, 0.025, sz); server.add(ft) }
  tube([V(-5.3, 0.8, -3.7), V(-4.8, 0.3, -4.2), V(-3.0, 0.02, -4.1), V(-0.5, 0.02, -3.7), V(1.8, 0.0, -3.35)], 0.04, blackPlastic) // ethernet to the grommet

  /* ------------------------------------------------ 60% mechanical keyboard */
  const keyboard = new THREE.Group(); keyboard.position.set(-0.4, 0.075, 1.6); keyboard.rotation.y = 0.03; desk.add(keyboard)
  const KU = 0.19
  rbox(15 * KU + 0.22, 0.26, 5 * KU + 0.22, 0.05, dark ? satin : new THREE.MeshStandardMaterial({ color: '#d9dcdf', metalness: 0.6, roughness: 0.35 }), 0, 0.13, 0, keyboard)
  const rows = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25], [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75], [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]]
  const capAlpha = new THREE.MeshStandardMaterial({ color: dark ? '#d8d4cc' : '#efece6', roughness: 0.55 })
  const capMod = new THREE.MeshStandardMaterial({ color: dark ? '#6c7177' : '#8d9399', roughness: 0.55 })
  const capGeo = new Map<number, THREE.BufferGeometry>()
  rows.forEach((row, ri) => {
    let xu = -7.5
    row.forEach((wu, ci) => {
      const g = capGeo.get(wu) ?? roundedBox(wu * KU - 0.03, 0.13, KU - 0.03, 0.035, 2)
      capGeo.set(wu, g)
      const mod = wu !== 1 || (ri === 0 && ci === 0)
      const special = (ri === 0 && ci === 0) || (ri === 2 && ci === row.length - 1)
      const cap = new THREE.Mesh(g, special ? accentM : mod ? capMod : capAlpha)
      // sculpted rows: each row sits a touch higher and tilts towards the typist
      cap.position.set((xu + wu / 2) * KU, 0.33 + (ri === 4 ? 0 : (4 - ri) * 0.012), (ri - 2) * KU)
      cap.rotation.x = (ri - 2) * 0.06
      keyboard.add(cap)
      xu += wu
    })
  })
  tube([V(-0.4, 0.2, 0.92), V(-0.35, 0.15, 0.2), V(-0.2, 0.06, -0.6), V(0.6, 0.06, -1.2), V(1.6, 0.04, -2.6), V(1.8, 0.01, -3.3)], 0.035, new THREE.MeshStandardMaterial({ color: acc, roughness: 0.6 }))

  /* ------------------------------------------------ mouse */
  const mouse = new THREE.Group(); mouse.position.set(3.4, 0.07, 1.9); mouse.rotation.y = -0.12; desk.add(mouse)
  { const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), satin); shell.scale.set(0.34, 0.22, 0.6); mouse.add(shell)
    box(0.012, 0.05, 0.3, blackPlastic, 0, 0.2, -0.26, mouse).rotation.x = -0.5
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), rubber); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, 0.2, -0.24); mouse.add(wheel) }

  /* ------------------------------------------------ notebook with the release check list, pencil */
  let ticks = 0
  const page = drawn(512, 680, (x, w, h) => {
    x.fillStyle = '#f7f4ec'; x.fillRect(0, 0, w, h)
    x.strokeStyle = '#c9d6e6'; x.lineWidth = 2
    for (let y = 120; y < h; y += 46) { x.beginPath(); x.moveTo(30, y); x.lineTo(w - 30, y); x.stroke() }
    x.strokeStyle = '#e6a1a1'; x.beginPath(); x.moveTo(78, 0); x.lineTo(78, h); x.stroke()
    x.fillStyle = '#2b2b30'; x.font = `italic 600 34px ${SERIF}`; x.fillText(vi ? 'Danh sách kiểm tra' : 'Check list', 96, 96)
    const items = vi ? ['v0.1.16  chân dung, About', 'v0.1.17  3D bán chân thực', 'v0.1.18  hiệu năng, sáng/tối', 'v0.1.19  tàu diesel, cuộn mượt', 'Kiểm tra & giao bản'] : ['v0.1.16  portrait, About', 'v0.1.17  semi-realistic 3D', 'v0.1.18  speed, light/dark', 'v0.1.19  diesel train, smooth scroll', 'Check & ship']
    items.forEach((s, i) => {
      const y = 158 + i * 92
      x.strokeStyle = '#2b2b30'; x.lineWidth = 3; x.strokeRect(96, y - 26, 28, 28)
      if (i < ticks) { x.strokeStyle = acc; x.lineWidth = 5; x.beginPath(); x.moveTo(100, y - 12); x.lineTo(110, y - 2); x.lineTo(130, y - 34); x.stroke() }
      x.fillStyle = '#2b2b30'; x.font = `italic 26px ${SERIF}`; words(x, s, w - 180).forEach((l, k) => x.fillText(l, 140, y + k * 32))
    })
  })
  const notebook = new THREE.Group(); notebook.position.set(-5.4, 0.06, 1.5); notebook.rotation.y = 0.24; desk.add(notebook)
  rbox(2.3, 0.1, 3.0, 0.03, new THREE.MeshStandardMaterial({ color: '#2f3e4e', roughness: 0.8 }), 0, 0.05, 0, notebook)
  box(2.2, 0.05, 2.9, paper, 0, 0.125, 0.02, notebook)
  { const pg = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.8), new THREE.MeshStandardMaterial({ map: page.tex, roughness: 0.9 })); pg.rotation.x = -Math.PI / 2; pg.position.set(0, 0.152, 0.04); notebook.add(pg) }
  for (let i = 0; i < 13; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 6, 16), alu); ring.rotation.y = Math.PI / 2; ring.position.set(-0.96 + i * 0.16, 0.13, -1.48); notebook.add(ring) }
  {
    const pencil = new THREE.Group(); pencil.position.set(0.55, 0.22, 0.3); pencil.rotation.set(0, 0.5, Math.PI / 2); notebook.add(pencil)
    pencil.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), new THREE.MeshStandardMaterial({ color: '#e7b416', roughness: 0.5 })))
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), new THREE.MeshStandardMaterial({ color: '#e5c9a0', roughness: 0.8 })); tip.position.y = 0.88; pencil.add(tip)
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 6), blackPlastic); lead.position.y = 0.97; pencil.add(lead)
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 10), alu); fer.position.y = -0.86; pencil.add(fer)
    const er = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), new THREE.MeshStandardMaterial({ color: '#e88b8b', roughness: 0.9 })); er.position.y = -0.97; pencil.add(er)
  }

  /* ------------------------------------------------ mug of coffee */
  {
    const mug = new THREE.Group(); mug.position.set(-3.2, 0, -0.6); desk.add(mug)
    const prof = [[0, 0], [0.42, 0], [0.45, 0.03], [0.46, 0.9], [0.44, 0.92], [0.4, 0.9], [0.39, 0.1], [0, 0.1]].map(([a, b]) => new THREE.Vector2(a, b))
    mug.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 40), ceramic))
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.395, 32), coffee); c.rotation.x = -Math.PI / 2; c.position.y = 0.74; mug.add(c)
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 10, 24, Math.PI * 1.2), ceramic); h.position.set(0.46, 0.46, 0); h.rotation.z = -Math.PI * 0.6; mug.add(h)
  }

  /* ------------------------------------------------ succulent in a terracotta pot */
  {
    const pot = new THREE.Group(); pot.position.set(-7.2, 0, -1.2); desk.add(pot)
    const prof = [[0, 0], [0.38, 0], [0.48, 0.7], [0.54, 0.72], [0.54, 0.86], [0.48, 0.86], [0.46, 0.8], [0, 0.8]].map(([a, b]) => new THREE.Vector2(a, b))
    pot.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), terracotta))
    const s = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), soilM); s.rotation.x = -Math.PI / 2; s.position.y = 0.79; pot.add(s)
    const leafGeo = new THREE.SphereGeometry(1, 12, 8); leafGeo.translate(0, 0, 1); leafGeo.scale(0.09, 0.045, 0.2)
    const leafMat = new THREE.MeshStandardMaterial({ color: dark ? '#4f7a63' : '#7fae8f', roughness: 0.6 })
    for (let ring = 0; ring < 4; ring++) {
      const nL = 6 + ring * 2
      for (let i = 0; i < nL; i++) {
        const lf = new THREE.Mesh(leafGeo, leafMat)
        const a = (i / nL) * Math.PI * 2 + ring * 0.4
        const sc = 1.6 - ring * 0.3
        lf.scale.setScalar(sc); lf.position.set(0, 0.84 + ring * 0.05, 0)
        lf.rotation.set(0, a, 0); lf.rotateX(-0.25 - ring * 0.32)
        pot.add(lf)
      }
    }
  }

  /* ------------------------------------------------ architect lamp */
  const lampHead = new THREE.Group()
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe2b0', emissiveIntensity: 0 })
  const lampLight = new THREE.SpotLight('#ffd9a0', 0, 22, 0.7, 0.55, 1.4)
  {
    const lamp = new THREE.Group(); lamp.position.set(-7.3, 0, -3.0); desk.add(lamp)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.14, 32), steel); base.position.y = 0.07; lamp.add(base)
    const j1 = V(0, 0.2, 0), j2 = V(0.6, 3.6, 0.4), j3 = V(3.2, 4.8, 1.6)
    const arm = (a: THREE.Vector3, b: THREE.Vector3) => { for (const o of [-0.07, 0.07]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), steel); c.position.copy(a).add(b).multiplyScalar(0.5).add(V(0, 0, o)); c.scale.y = a.distanceTo(b); c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); lamp.add(c) } }
    arm(j1, j2); arm(j2, j3)
    for (const j of [j1, j2, j3]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 16), alu); k.rotation.x = Math.PI / 2; k.position.copy(j); lamp.add(k) }
    // springs along the lower arm
    tube(Array.from({ length: 60 }, (_, i) => { const u = i / 59, a = u * Math.PI * 2 * 14; return j1.clone().lerp(j2, 0.2 + u * 0.4).add(V(Math.cos(a) * 0.05 - 0.12, Math.sin(a) * 0.05, 0.12)) }), 0.01, alu, lamp, 200)
    lampHead.position.copy(j3); lamp.add(lampHead)
    desk.updateMatrixWorld(true)
    lampHead.lookAt(desk.localToWorld(V(-3.6, 0, 0.4)))
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.1, 32, 1, true), new THREE.MeshStandardMaterial({ color: dark ? '#25282b' : '#e9e6e0', metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide }))
    shade.rotation.x = -Math.PI / 2; shade.position.z = 0.35; lampHead.add(shade)
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), bulb); b.position.z = 0.75; lampHead.add(b)
    lampLight.position.set(0, 0, 0.6); lampLight.target.position.set(0, 0, 8)
    lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024)
    lampHead.add(lampLight, lampLight.target)
  }

  // shadows everywhere, then merge the static furniture into a few draw calls
  desk.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } })
  bake(server); bake(keyboard); bake(notebook); bake(mouse)

  /* ------------------------------------------------ anchors: laptop screen, server LEDs, monitor, notebook */
  const aTerm = new THREE.Object3D(); aTerm.position.set(0.9, 1.6, 0.02); lid.add(aTerm)
  const aServer = new THREE.Object3D(); aServer.position.set(0, 2.0, 0.6); server.add(aServer)
  const aSite = new THREE.Object3D(); aSite.position.set(1.8, 0.9, 0.08); monitor.add(aSite)
  const aNote = new THREE.Object3D(); aNote.position.set(0.5, 0.2, -0.2); notebook.add(aNote)

  /* ------------------------------------------------ story */
  const look = new THREE.Vector3()
  const C = (x: number, y: number, z: number) => [x + OX, y, z]
  const keys: [number, number[], number[]][] = mobile
    ? [[0, [0, 12, 26], [0, 1.5, -0.5]], [0.6, [0, 10, 19], [0, 1.8, -0.8]], [0.76, [0, 6.5, 12], [0, 3, -2]], [1, [0, MY, 4.6], [0, MY, MZ]]]
    : [[0, C(-4.5, 11.5, 21.5), C(-1.2, 1.2, -0.6)], [0.62, C(-2.5, 8.6, 15.5), C(-1.0, 1.6, -0.9)], [0.78, C(0.4, 6.0, 11), C(0.1, 3.0, -2.2)], [1, C(-2.6, MY, 7.4), C(-2.6, MY - 0.1, MZ)]]
  const camAt = (p: number) => {
    let i = 0
    while (i < keys.length - 2 && p > keys[i + 1][0]) i++
    const [p0, c0, l0] = keys[i], [p1, c1, l1] = keys[i + 1]
    const t = smooth(seg(p, p0, p1))
    camera.position.set(lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t))
    look.set(lerp(l0[0], l1[0], t), lerp(l0[1], l1[1], t), lerp(l0[2], l1[2], t))
  }
  camera.fov = 38
  let lastTerm = -1, lastTicks = -1, lastLang = vi

  return {
    anchors: [aTerm, aServer, aSite, aNote],
    exposure: dark ? 1.05 : 1.0,
    ao: 0.5,
    bloom: dark ? { strength: 0.55, radius: 0.4, threshold: 0.72 } : undefined,
    update(p, t, _dt, w, h) {
      const portrait = h > w * 1.1
      const fov = portrait ? 52 : 38
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
      // wake: lamp, monitor, laptop
      const lampOn = smooth(seg(p, 0.02, 0.08))
      bulb.emissiveIntensity = lampOn * (dark ? 2.6 : 1.2)
      lampLight.intensity = lampOn * (dark ? 120 : 40)
      const mon = smooth(seg(p, 0.05, 0.13))
      screenMat.emissiveIntensity = mon * (dark ? 0.9 : 1.0)
      glow.intensity = mon * (dark ? 60 : 0)
      bias.intensity = mon * (dark ? 40 : 6)
      ;(strip.material as THREE.MeshBasicMaterial).color.set(acc).multiplyScalar(0.2 + mon * (dark ? 1.6 : 0.9))
      termMat.emissiveIntensity = smooth(seg(p, 0.08, 0.14)) * 0.95
      const tn = Math.floor(seg(p, 0.12, 0.26) * 8.99)
      if (tn !== lastTerm) { termN = tn; term.redraw(); lastTerm = tn }
      // services come up one LED at a time; web (accent) blinks with traffic
      leds.forEach((m, i) => { const on = seg(p, 0.26 + i * 0.025, 0.28 + i * 0.025); m.emissiveIntensity = on * (i === 0 ? (Math.sin(t * 9) > 0 ? 3 : 1.2) : 2) * (dark ? 1.4 : 1) })
      // the site flips language every few seconds once it is in the story
      const en = p > 0.4 && p < 0.74 ? Math.floor(t / 2.6) % 2 === 1 : false
      const showVi = en ? !vi : vi
      if (showVi !== lastLang) { screenMat.emissiveMap = showVi ? screenVi.tex : screenEn.tex; screenMat.needsUpdate = true; lastLang = showVi }
      const tk = Math.floor(seg(p, 0.54, 0.7) * 5.99)
      if (tk !== lastTicks) { ticks = tk; page.redraw(); lastTicks = tk }
      camAt(p)
      camera.lookAt(look)
    },
  }
}
