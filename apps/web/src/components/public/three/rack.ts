/**
 * Workspace scene (this website), built like a real 42U server cabinet in a data-centre aisle:
 * steel frame and side panels, a perforated front door on hinges, rails with square holes, blanking
 * plates, a patch panel and a switch with port LEDs, one 2U server per Compose service (web, api,
 * intel, db, redis) with drive trays, honeycomb vents and status LEDs, a UPS with a lit display,
 * patch cables sagging from the switch into each server, and a raised floor of perforated tiles.
 * Story: walk up the aisle, the door swings open, the servers wake and talk over the cables (only
 * web reaches the outside), then the api server slides out on its rails, its lid lifts, and the
 * camera drops into it: fans spinning, two CPU heatsinks, sixteen memory sticks, power supplies.
 */
import * as THREE from 'three'
import { type Builder, lerp, rng, seg, smooth } from './engine'
import { drawn, makeNoise } from './tex'

const MONO = '"JetBrains Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace'
const U = 0.4445

export const buildRack: Builder = ({ scene, camera, accent, bg, dark, mobile, q }) => {
  const r = rng(9)
  const acc = `#${accent.getHexString()}`
  scene.fog = new THREE.Fog(bg, 22, 70)
  scene.environmentIntensity = dark ? 0.3 : 0.75

  /* ------------------------------------------------ room light: ceiling strips, cold aisle */
  scene.add(new THREE.HemisphereLight(dark ? '#3a4a66' : '#f4f8ff', dark ? '#08090c' : '#9a9ea6', dark ? 0.45 : 1.0))
  const key = new THREE.SpotLight(dark ? '#cfe0ff' : '#ffffff', dark ? 900 : 1200, 60, 0.6, 0.6, 1.4)
  key.position.set(6, 30, 16)
  key.target.position.set(0, 9, 0)
  key.castShadow = true
  key.shadow.mapSize.set(q === 2 ? 2048 : 1024, q === 2 ? 2048 : 1024)
  key.shadow.bias = -0.0004
  scene.add(key, key.target)
  const fill = new THREE.DirectionalLight(dark ? '#5a7ab0' : '#ffffff', dark ? 0.5 : 1.0)
  fill.position.set(-8, 10, 14)
  scene.add(fill)

  /* ------------------------------------------------ raised floor and ceiling strips */
  {
    const tile = drawn(512, 512, (x, w, h) => {
      x.fillStyle = dark ? '#3a3f46' : '#c9ccd1'; x.fillRect(0, 0, w, h)
      for (let k = 0; k < 3000; k++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) }
      x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 6; x.strokeRect(0, 0, w, h)
      x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 2; x.strokeRect(5, 5, w - 10, h - 10)
    })
    tile.tex.wrapS = tile.tex.wrapT = THREE.RepeatWrapping
    tile.tex.repeat.set(10, 10)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshPhysicalMaterial({ map: tile.tex, roughness: 0.4, clearcoat: 0.4, clearcoatRoughness: 0.3 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)
    // perforated tiles in the cold aisle, in front of the racks
    const perf = drawn(256, 256, (x, w, h) => {
      x.fillStyle = dark ? '#3a3f46' : '#c9ccd1'; x.fillRect(0, 0, w, h)
      x.fillStyle = '#111'
      for (let j = 0; j < 22; j++) for (let i = 0; i < 22; i++) { x.beginPath(); x.arc(14 + i * 10.4, 14 + j * 10.4, 3.2, 0, Math.PI * 2); x.fill() }
      x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 4; x.strokeRect(0, 0, w, h)
    })
    for (let k = -4; k <= 4; k++) {
      const t = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshStandardMaterial({ map: perf.tex, roughness: 0.5, metalness: 0.4 }))
      t.rotation.x = -Math.PI / 2; t.position.set(k * 6, 0.005, 9); t.receiveShadow = true
      scene.add(t)
    }
    const stripMat = new THREE.MeshStandardMaterial({ color: '#fff', emissive: dark ? '#cfe2ff' : '#ffffff', emissiveIntensity: dark ? 1.6 : 1 })
    for (let k = -3; k <= 3; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 24), stripMat); s.position.set(k * 7, 30, 4); scene.add(s) }
  }

  /* ------------------------------------------------ cabinet */
  const RW = 6, RD = 10, RH = 21
  const steel = new THREE.MeshStandardMaterial({ color: '#1c1e22', metalness: 0.6, roughness: 0.45 })
  const rack = new THREE.Group()
  scene.add(rack)
  const cab = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = steel) => { const b: THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]> = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; rack.add(b); return b }
  cab(0.08, RH, RD, -RW / 2, RH / 2, 0); cab(0.08, RH, RD, RW / 2, RH / 2, 0)
  cab(RW, 0.12, RD, 0, RH, 0); cab(RW, 0.5, RD, 0, 0.25, 0)
  cab(RW, RH, 0.06, 0, RH / 2, -RD / 2)
  // feet and the cable tray on top
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cab(0.3, 0.15, 0.3, a * (RW / 2 - 0.3), 0.07, b * (RD / 2 - 0.3), new THREE.MeshStandardMaterial({ color: '#555', metalness: 0.8, roughness: 0.4 }))
  for (let k = 0; k < 8; k++) cab(0.06, 0.06, RD, -RW / 2 + 0.4 + k * 0.74, RH + 0.4, 0, new THREE.MeshStandardMaterial({ color: '#888c92', metalness: 0.9, roughness: 0.35 }))
  // front rails with square cage-nut holes
  const railTex = drawn(32, 512, (x, w, h) => { x.fillStyle = '#9aa0a8'; x.fillRect(0, 0, w, h); x.fillStyle = '#000'; for (let k = 0; k < 42 * 3; k++) { const y = 4 + k * (h / (42 * 3)); x.fillRect(10, y, 12, 2.4) } })
  railTex.tex.wrapT = THREE.RepeatWrapping
  const railMat = new THREE.MeshStandardMaterial({ map: railTex.tex, metalness: 0.8, roughness: 0.35 })
  const railH = 42 * U
  for (const s of [-1, 1]) { const rl = cab(0.34, railH, 0.25, s * 2.42, 0.6 + railH / 2, RD / 2 - 0.9); rl.material = [steel, steel, steel, steel, railMat, steel] }
  // vertical cable managers on both sides of the front
  for (const s of [-1, 1]) cab(0.38, railH, 0.6, s * 2.78, 0.6 + railH / 2, RD / 2 - 0.8)

  /* ------------------------------------------------ equipment */
  const yU = (u: number) => 0.6 + (u - 1) * U
  type Led = { x: number; y: number; z: number; c: THREE.Color; blink: number; on: number }
  const leds: Led[] = []
  const noise = makeNoise(3)
  const metalTex = (x: CanvasRenderingContext2D, w: number, h: number, base: string) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h)
    for (let j = 0; j < h; j += 2) { x.fillStyle = `rgba(255,255,255,${noise(0.1, j / h, 3, 32) * 0.06})`; x.fillRect(0, j, w, 1) }
  }
  /** Front bezel of one unit. Returns the texture and where its LEDs sit (0 → 1 over the face). */
  const bezel = (name: string, n: number, kind: 'server' | 'switch' | 'patch' | 'ups' | 'blank') => {
    const W = 1024, H = Math.round(W * (n * U) / 4.82)
    const spots: [number, number, string][] = []
    const t = drawn(W, H, (x) => {
      metalTex(x, W, H, kind === 'blank' ? '#141518' : kind === 'ups' ? '#202226' : '#2a2d32')
      // rack ears with screws
      for (const ex of [0, W - 36]) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(ex, 0, 36, H); for (let k = 0; k < n; k++) { const sy = H * ((k + 0.5) / n); const g = x.createRadialGradient(ex + 18, sy, 1, ex + 18, sy, 9); g.addColorStop(0, '#d8dbe0'); g.addColorStop(1, '#55595f'); x.fillStyle = g; x.beginPath(); x.arc(ex + 18, sy, 8, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#333'; x.lineWidth = 2; x.beginPath(); x.moveTo(ex + 13, sy); x.lineTo(ex + 23, sy); x.moveTo(ex + 18, sy - 5); x.lineTo(ex + 18, sy + 5); x.stroke() } }
      if (kind === 'blank') { x.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 1; k < n * 3; k++) x.fillRect(40, (H * k) / (n * 3), W - 80, 2); return }
      if (kind === 'server') {
        // 12 drive trays (4 × 3), each with a handle, a vent and two LEDs
        const bw = 150, bh = (H - 20) / 3
        for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
          const X = 50 + i * (bw + 6), Y = 10 + j * bh
          x.fillStyle = '#16181b'; x.fillRect(X, Y + 2, bw, bh - 4)
          x.fillStyle = '#3a3e44'; x.fillRect(X + 4, Y + 6, bw - 8, bh - 12)
          x.fillStyle = '#0c0d0f'
          for (let hy = 0; hy < 3; hy++) for (let hx = 0; hx < 12; hx++) { x.beginPath(); x.arc(X + 18 + hx * 9 + (hy % 2) * 4.5, Y + 14 + hy * 7, 2.6, 0, Math.PI * 2); x.fill() }
          x.fillStyle = '#5a5f66'; x.fillRect(X + 10, Y + bh - 22, bw - 50, 8)
          spots.push([(X + bw - 22) / W, 1 - (Y + bh - 18) / H, '#33ff88'], [(X + bw - 12) / W, 1 - (Y + bh - 18) / H, '#3aa0ff'])
        }
        // honeycomb vent, label and power button
        const vx = 680
        x.fillStyle = '#0c0d0f'
        for (let hy = 0; hy < 12; hy++) for (let hx = 0; hx < 22; hx++) { x.beginPath(); x.arc(vx + hx * 11 + (hy % 2) * 5.5, 16 + hy * ((H - 30) / 12), 4, 0, Math.PI * 2); x.fill() }
        x.fillStyle = '#b9b9b0'; x.fillRect(vx, H - 46, 200, 34)
        x.fillStyle = '#111'; x.font = `700 24px ${MONO}`; x.fillText(name, vx + 12, H - 21)
        x.fillStyle = acc; x.fillRect(vx + 170, H - 44, 28, 30)
        x.strokeStyle = '#999'; x.lineWidth = 3; x.beginPath(); x.arc(W - 90, H / 2, 16, 0, Math.PI * 2); x.stroke()
        spots.push([(W - 90) / W, 0.5, '#3aa0ff'], [(W - 60) / W, 0.7, '#33ff88'], [(W - 60) / W, 0.3, '#ffb020'])
      } else if (kind === 'switch') {
        for (let k = 0; k < 24; k++) {
          const col = Math.floor(k / 2), row = k % 2
          const X = 90 + col * 58, Y = H * (row ? 0.54 : 0.1)
          x.fillStyle = '#0a0a0a'; x.fillRect(X, Y, 44, H * 0.36)
          x.fillStyle = '#b08a30'; for (let p = 0; p < 8; p++) x.fillRect(X + 6 + p * 4.4, Y + 4, 2, 6)
          spots.push([(X + 8) / W, 1 - (Y - 4) / H, '#33ff88'], [(X + 36) / W, 1 - (Y - 4) / H, '#ffb020'])
        }
        for (let k = 0; k < 4; k++) { const X = 820 + k * 34; x.fillStyle = '#0a0a0a'; x.fillRect(X, H * 0.3, 26, H * 0.4) }
        x.fillStyle = '#ddd'; x.font = `600 18px ${MONO}`; x.fillText(name, 820, H * 0.22)
      } else if (kind === 'patch') {
        for (let k = 0; k < 24; k++) { const X = 70 + k * 37; x.fillStyle = '#0a0a0a'; x.fillRect(X, H * 0.35, 28, H * 0.4); x.fillStyle = '#fff'; x.font = `12px ${MONO}`; x.fillText(String(k + 1), X + 6, H * 0.25) }
      } else if (kind === 'ups') {
        x.fillStyle = '#0a0a0a'
        for (let hy = 0; hy < 10; hy++) for (let hx = 0; hx < 40; hx++) x.fillRect(60 + hx * 16, 20 + hy * ((H - 40) / 10), 10, 6)
        x.fillStyle = '#0d1a10'; x.fillRect(W - 300, H * 0.25, 200, H * 0.4)
        x.fillStyle = '#7dff9a'; x.font = `600 28px ${MONO}`; x.fillText('ONLINE', W - 280, H * 0.47); x.font = `20px ${MONO}`; x.fillText('LOAD ▮▮▮▯▯', W - 280, H * 0.58)
        spots.push([(W - 70) / W, 0.6, '#33ff88'])
      }
    })
    return { tex: t.tex, spots }
  }

  const frontZ = RD / 2 - 0.8
  type Unit = { g: THREE.Group; base: THREE.Vector3; n: number; name: string }
  const units: Record<string, Unit> = {}
  const chassisMat = new THREE.MeshStandardMaterial({ color: '#3a3e44', metalness: 0.7, roughness: 0.4 })
  const mount = (name: string, u: number, n: number, kind: 'server' | 'switch' | 'patch' | 'ups' | 'blank') => {
    const b = bezel(name, n, kind)
    const g = new THREE.Group()
    const h = n * U - 0.012
    const depth = kind === 'blank' ? 0.05 : kind === 'patch' ? 1.2 : 7
    const faceMat = new THREE.MeshStandardMaterial({ map: b.tex, metalness: 0.55, roughness: 0.45 })
    const face = new THREE.Mesh(new THREE.BoxGeometry(4.82, h, 0.06), [chassisMat, chassisMat, chassisMat, chassisMat, faceMat, chassisMat])
    face.position.z = 0.03
    face.castShadow = face.receiveShadow = true
    g.add(face)
    if (depth > 0.1 && name !== 'api') { const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, h, depth), chassisMat); body.position.z = -depth / 2; body.castShadow = true; g.add(body) }
    g.position.set(0, yU(u) + (n * U) / 2, frontZ)
    rack.add(g)
    b.spots.forEach(([sx, sy, c]) => leds.push({ x: (sx - 0.5) * 4.82, y: (sy - 0.5) * h, z: 0.065, c: new THREE.Color(c), blink: 0.5 + r() * 4, on: r() }))
    units[name] = { g, base: g.position.clone(), n, name }
    ;(g.userData as { from: number; to: number }).from = leds.length - b.spots.length
    ;(g.userData as { from: number; to: number }).to = leds.length
    return g
  }
  const blanks: [number, number][] = [[42, 1], [41, 1], [38, 1], [35, 1], [32, 1], [29, 1], [26, 1], [23, 1], [21, 2], [19, 2], [17, 2], [15, 2], [13, 2], [11, 2], [9, 2], [7, 2], [6, 1], [5, 1]]
  mount('patch', 40, 1, 'patch')
  mount('switch · 24p', 39, 1, 'switch')
  mount('web', 36, 2, 'server')
  mount('api', 33, 2, 'server')
  mount('intel', 30, 2, 'server')
  mount('db', 27, 2, 'server')
  mount('redis', 24, 2, 'server')
  mount('ups', 1, 4, 'ups')
  blanks.forEach(([u, n], i) => mount(`b${i}`, u, n, 'blank'))

  // every LED is one instance; owners move them with their unit
  const ledMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), leds.length)
  ledMesh.frustumCulled = false
  rack.add(ledMesh)
  const ledOwner: THREE.Group[] = []
  Object.values(units).forEach((u) => { const d = u.g.userData as { from: number; to: number }; for (let i = d.from; i < d.to; i++) ledOwner[i] = u.g })

  /* ------------------------------------------------ the api server, open-chassis build */
  const api = units.api.g
  const H2 = 2 * U - 0.012, DEPTH = 7
  const inside = new THREE.Group()
  api.add(inside)
  {
    const pcb = drawn(1024, 1024, (x, w, h) => {
      x.fillStyle = '#0d3a2a'; x.fillRect(0, 0, w, h)
      x.strokeStyle = 'rgba(200,170,90,0.35)'; x.lineWidth = 1.4
      for (let k = 0; k < 420; k++) { let px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 4; s++) { if (r() < 0.5) px += (r() - 0.5) * 160; else py += (r() - 0.5) * 160; x.lineTo(px, py) } x.stroke() }
      x.fillStyle = 'rgba(255,255,255,0.7)'; x.font = `14px ${MONO}`
      for (let k = 0; k < 40; k++) x.fillText(['C', 'R', 'U', 'Q', 'L'][k % 5] + Math.floor(r() * 400), r() * w, r() * h)
      x.fillStyle = '#c9a54a'; for (let k = 0; k < 160; k++) x.fillRect(r() * w, r() * h, 5, 5)
    })
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.04, DEPTH - 0.1), [chassisMat, chassisMat, new THREE.MeshStandardMaterial({ map: pcb.tex, roughness: 0.55 }), chassisMat, chassisMat, chassisMat])
    floor.position.set(0, -H2 / 2 + 0.03, -DEPTH / 2)
    floor.receiveShadow = true
    inside.add(floor)
    for (const s of [-1, 1]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(0.04, H2, DEPTH), chassisMat); wall.position.set(s * 2.18, 0, -DEPTH / 2); inside.add(wall) }
    const backW = new THREE.Mesh(new THREE.BoxGeometry(4.4, H2, 0.04), chassisMat); backW.position.set(0, 0, -DEPTH); inside.add(backW)
    // drive backplane
    const bp = new THREE.Mesh(new THREE.BoxGeometry(4.2, H2 - 0.1, 0.04), new THREE.MeshStandardMaterial({ map: pcb.tex, roughness: 0.6 })); bp.position.set(0, 0, -1.35); inside.add(bp)
    // fan wall: six fans in housings
    const fanBlade = new THREE.BoxGeometry(0.03, 0.32, 0.02)
    const fans: THREE.Group[] = []
    for (let k = 0; k < 6; k++) {
      const f = new THREE.Group()
      f.position.set(-1.8 + k * 0.72, 0, -1.75)
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.7, H2 - 0.06, 0.35), new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.6 })); f.add(housing)
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.36, 32), new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 })); hole.rotation.x = Math.PI / 2; hole.scale.set(1, 1, 1); hole.position.z = 0.001; f.add(hole)
      const rotor = new THREE.Group(); rotor.position.z = 0.19
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 20), new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.4 })); hub.rotation.x = Math.PI / 2; rotor.add(hub)
      for (let b = 0; b < 7; b++) { const bl = new THREE.Mesh(fanBlade, new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.5 })); bl.position.set(Math.cos((b / 7) * Math.PI * 2) * 0.17, Math.sin((b / 7) * Math.PI * 2) * 0.17, 0); bl.rotation.z = (b / 7) * Math.PI * 2 + Math.PI / 2; bl.rotation.y = 0.5; rotor.add(bl) }
      f.add(rotor)
      fans.push(rotor)
      inside.add(f)
    }
    inside.userData.fans = fans
    // two CPU sockets with copper bases and fin stacks
    const fin = new THREE.BoxGeometry(0.9, H2 - 0.16, 0.012)
    const finMat = new THREE.MeshStandardMaterial({ color: '#c0c6cc', metalness: 1, roughness: 0.28 })
    for (const cx of [-1.0, 1.0]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.95), new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 1, roughness: 0.3 }))
      base.position.set(cx, -H2 / 2 + 0.09, -3.2); inside.add(base)
      const fins = new THREE.InstancedMesh(fin, finMat, 40)
      const m4 = new THREE.Matrix4()
      for (let k = 0; k < 40; k++) { m4.makeTranslation(cx, 0.03, -3.65 + k * 0.023); fins.setMatrixAt(k, m4) }
      fins.castShadow = true
      inside.add(fins)
      for (const hx of [-0.25, 0, 0.25]) { const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, H2 - 0.1, 10), new THREE.MeshStandardMaterial({ color: '#b87333', metalness: 1, roughness: 0.25 })); pipe.position.set(cx + hx, 0.02, -3.2); inside.add(pipe) }
      // eight DIMMs either side of the socket
      const dimmTex = drawn(64, 256, (x, w, h) => { x.fillStyle = '#0f3d2c'; x.fillRect(0, 0, w, h); x.fillStyle = '#111'; for (let k = 0; k < 9; k++) x.fillRect(8, 10 + k * 27, w - 16, 20); x.fillStyle = '#c9a54a'; x.fillRect(0, h - 6, w, 6) })
      const dimms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, H2 - 0.2, 1.3), new THREE.MeshStandardMaterial({ map: dimmTex.tex, roughness: 0.5 }), 8)
      for (let k = 0; k < 8; k++) { const side = k < 4 ? -1 : 1; m4.makeTranslation(cx + side * (0.6 + (k % 4) * 0.08), -0.02, -3.2); dimms.setMatrixAt(k, m4) }
      inside.add(dimms)
    }
    // two power supplies at the back, a riser card, a couple of cables
    for (const px of [1.4, 1.9]) { const psu = new THREE.Mesh(new THREE.BoxGeometry(0.42, H2 - 0.1, 2.2), new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: 0.6, roughness: 0.45 })); psu.position.set(px, 0, -5.8); inside.add(psu) }
    const riser = new THREE.Mesh(new THREE.BoxGeometry(1.6, H2 - 0.2, 0.04), new THREE.MeshStandardMaterial({ map: pcb.tex, roughness: 0.6 })); riser.position.set(-1.1, 0, -6.2); inside.add(riser)
    const cable = (pts: number[][], c: string) => { const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([a, b, d]) => new THREE.Vector3(a, b, d))), 30, 0.025, 6), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); inside.add(tb) }
    cable([[1.6, -0.2, -4.7], [1.2, -0.25, -4.2], [0.3, -0.3, -4.1], [-0.2, -0.3, -2.6]], '#c22')
    cable([[1.7, -0.2, -4.7], [1.3, -0.3, -4.3], [0.4, -0.32, -4.25], [0.1, -0.32, -2.6]], '#111')
  }
  const lid = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.03, DEPTH), chassisMat)
  lid.position.set(0, H2 / 2, -DEPTH / 2)
  api.add(lid)

  /* ------------------------------------------------ patch cables from the switch into each server */
  const sw = units['switch · 24p'].g
  const cableMats = [acc, '#2b6cdf', '#e0b020', '#1f9a55', '#d04a3a'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }))
  type Cable = { mesh: THREE.Mesh; to: string; port: number; curve: THREE.CatmullRomCurve3; dot: THREE.Mesh; ph: number }
  const cables: Cable[] = []
  const dotMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true })
  const portWorld = (k: number) => new THREE.Vector3(-4.82 / 2 + (90 + Math.floor(k / 2) * 58 + 22) / 1024 * 4.82, 0.04 * (k % 2 ? -1 : 1), 0.1).add(sw.position)
  const nicLocal = new THREE.Vector3(2.0, -0.15, 0.1)
  const cableCurve = (k: number, to: string) => {
    const a = portWorld(k), u = units[to].g
    const b = nicLocal.clone().add(u.position)
    const m1 = a.clone().add(new THREE.Vector3(0, -0.05, 0.4)), m2 = new THREE.Vector3(2.75, (a.y + b.y) / 2, frontZ + 0.45), m3 = b.clone().add(new THREE.Vector3(0.4, 0.05, 0.4))
    return new THREE.CatmullRomCurve3([a, m1, new THREE.Vector3(2.7, a.y - 0.2, frontZ + 0.5), m2, m3, b])
  }
  ;['web', 'api', 'intel', 'db', 'redis'].forEach((name, i) => {
    const curve = cableCurve(i * 2 + 1, name)
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.035, 8), cableMats[i])
    mesh.castShadow = true
    rack.add(mesh)
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), dotMat.clone())
    rack.add(dot)
    cables.push({ mesh, to: name, port: i * 2 + 1, curve, dot, ph: r() })
  })
  // the uplink: only web reaches the outside, through the top of the cabinet
  const up = new THREE.CatmullRomCurve3([portWorld(23), portWorld(23).add(new THREE.Vector3(0.2, 0.2, 0.5)), new THREE.Vector3(1.8, RH - 0.2, frontZ + 0.3), new THREE.Vector3(1.2, RH + 0.5, 1), new THREE.Vector3(0.5, RH + 6, -3)])
  const upMesh = new THREE.Mesh(new THREE.TubeGeometry(up, 64, 0.045, 8), new THREE.MeshStandardMaterial({ color: '#e8e8e8', roughness: 0.5, emissive: acc, emissiveIntensity: 0 }))
  rack.add(upMesh)
  const upDot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), dotMat.clone()); rack.add(upDot)

  /* ------------------------------------------------ the door: perforated steel on hinges */
  const door = new THREE.Group()
  door.position.set(-RW / 2, 0, RD / 2)
  rack.add(door)
  {
    const mesh = drawn(512, 1024, (x, w, h) => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h)
      x.fillStyle = '#000'
      for (let j = 0; j < 150; j++) for (let i = 0; i < 74; i++) { x.beginPath(); x.ellipse(8 + i * 6.8 + (j % 2) * 3.4, 8 + j * 6.8, 2.4, 2.4, 0, 0, Math.PI * 2); x.fill() }
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, 30); x.fillRect(0, h - 30, w, 30); x.fillRect(0, 0, 30, h); x.fillRect(w - 30, 0, 30, h)
    })
    mesh.tex.colorSpace = THREE.NoColorSpace
    const panel = new THREE.Mesh(new THREE.BoxGeometry(RW, RH - 0.6, 0.05), new THREE.MeshStandardMaterial({ color: '#1a1c20', metalness: 0.7, roughness: 0.4, alphaMap: mesh.tex, alphaTest: 0.5, side: THREE.DoubleSide }))
    panel.position.set(RW / 2, RH / 2 + 0.1, 0.03)
    panel.castShadow = true
    door.add(panel)
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), new THREE.MeshStandardMaterial({ color: '#888', metalness: 1, roughness: 0.3 })); handle.position.set(RW - 0.35, RH / 2, 0.12); door.add(handle)
    for (const y of [2, RH - 2]) { const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 12), new THREE.MeshStandardMaterial({ color: '#777', metalness: 1, roughness: 0.3 })); hinge.position.set(0, y, 0.03); door.add(hinge) }
  }

  /* ------------------------------------------------ neighbouring cabinets down the aisle */
  {
    const front = drawn(256, 512, (x, w, h) => { x.fillStyle = dark ? '#16181b' : '#b8bcc2'; x.fillRect(0, 0, w, h); x.fillStyle = '#0a0b0d'; for (let j = 0; j < 90; j++) for (let i = 0; i < 40; i++) x.fillRect(8 + i * 6, 8 + j * 5.6, 3, 3) })
    const lit = drawn(256, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let k = 0; k < 120; k++) { x.fillStyle = ['#33ff88', '#3aa0ff', '#ffb020'][k % 3]; x.fillRect(30 + Math.random() * 190, 40 + Math.random() * 420, 3, 2) } })
    const m = new THREE.MeshStandardMaterial({ map: front.tex, emissiveMap: lit.tex, emissive: '#ffffff', emissiveIntensity: dark ? 1.4 : 0.6, metalness: 0.5, roughness: 0.5, color: dark ? '#ffffff' : '#e4e7ea' })
    // in daylight the neighbours are the pale grey cabinets many halls use, so the page text stays readable over them
    const side = dark ? steel : new THREE.MeshStandardMaterial({ color: '#c4c8cd', metalness: 0.3, roughness: 0.55 })
    for (const k of [-3, -2, -1, 1, 2, 3, 4]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.05, RH, RD), [side, side, side, side, m, side])
      c.position.set(k * RW, RH / 2, 0)
      c.castShadow = c.receiveShadow = true
      scene.add(c)
    }
  }

  /* ------------------------------------------------ anchors */
  const aRack = new THREE.Object3D(); aRack.position.set(-1.2, yU(30), frontZ + 0.2); rack.add(aRack)
  const aDb = new THREE.Object3D(); aDb.position.set(1.6, 0.2, 0.08); units.db.g.add(aDb)
  const aWeb = new THREE.Object3D(); aWeb.position.set(1.6, 0.2, 0.08); units.web.g.add(aWeb)
  const aInside = new THREE.Object3D(); aInside.position.set(-1.0, 0.25, -3.2); api.add(aInside)

  /* ------------------------------------------------ story */
  const look = new THREE.Vector3()
  const apiY = units.api.base.y
  const ox = mobile ? 0 : -4.2
  const keys: [number, number[], number[]][] = mobile
    ? [[0, [3, 13, 42], [0, 11, 0]], [0.28, [2, 13, 26], [0, 11, 0]], [0.5, [1.5, 14, 22], [0, 12, 2]], [0.75, [0.5, apiY + 5, 17], [-0.3, apiY, 7.5]], [1, [0.2, apiY + 2.8, 11.2], [-0.5, apiY - 0.3, 6.4]]]
    : [[0, [6 + ox, 14, 40], [ox, 11, 0]], [0.28, [4 + ox * 0.6, 13.5, 22], [ox * 0.8, 11.5, 0]], [0.5, [3 + ox * 0.5, 14.5, 18], [ox * 0.7, 12.5, 2]], [0.75, [1.6, apiY + 4.6, 15.5], [-1.6, apiY, 7.5]], [1, [0.3, apiY + 2.6, 10.9], [-0.6, apiY - 0.3, 6.2]]]
  const camAt = (p: number) => {
    let i = 0
    while (i < keys.length - 2 && p > keys[i + 1][0]) i++
    const [p0, c0, l0] = keys[i], [p1, c1, l1] = keys[i + 1]
    const t = smooth(seg(p, p0, p1))
    camera.position.set(lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t))
    look.set(lerp(l0[0], l1[0], t), lerp(l0[1], l1[1], t), lerp(l0[2], l1[2], t))
  }
  const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), off = new THREE.Color('#202020'), cc = new THREE.Color()
  let lastSlide = -1

  return {
    anchors: [aRack, aDb, aWeb, aInside],
    exposure: dark ? 1.0 : 1.0,
    ao: 0.45,
    bloom: dark ? { strength: 0.6, radius: 0.35, threshold: 0.7 } : undefined,
    update(p, t) {
      door.rotation.y = -smooth(seg(p, 0.1, 0.26)) * 1.95
      // servers wake in turn: a small pull on the rails as each one is named
      const wake = (name: string, a: number) => seg(p, a, a + 0.06)
      ;(['web', 'intel', 'db', 'redis'] as const).forEach((n, i) => { const u = units[n]; u.g.position.z = u.base.z + Math.sin(Math.PI * wake(n, 0.3 + i * 0.04)) * 0.35 })
      const slide = smooth(seg(p, 0.5, 0.66))
      api.position.z = units.api.base.z + slide * 6.2
      lid.position.y = H2 / 2 + smooth(seg(p, 0.62, 0.72)) * 3
      lid.position.z = -DEPTH / 2 - smooth(seg(p, 0.66, 0.76)) * 8
      ;(inside.userData.fans as THREE.Group[]).forEach((f, i) => { f.rotation.z = t * (14 + i) })
      // cables follow their servers; pulses run along them once the rack is awake
      if (Math.abs(slide - lastSlide) > 0.001 || lastSlide < 0) {
        cables.forEach((c) => { c.curve = cableCurve(c.port, c.to); c.mesh.geometry.dispose(); c.mesh.geometry = new THREE.TubeGeometry(c.curve, 64, 0.035, 8) })
        lastSlide = slide
      }
      const talk = seg(p, 0.3, 0.4)
      cables.forEach((c, i) => {
        const u = (t * 0.35 + c.ph + (i % 2 ? 0 : 0.5)) % 1
        c.curve.getPointAt(i % 2 ? u : 1 - u, c.dot.position)
        ;(c.dot.material as THREE.MeshBasicMaterial).opacity = talk * Math.sin(u * Math.PI)
        ;(c.dot.material as THREE.MeshBasicMaterial).color.set(i === 0 ? acc : '#ffffff')
      })
      const uu = (t * 0.3) % 1
      up.getPointAt(uu, upDot.position)
      ;(upDot.material as THREE.MeshBasicMaterial).opacity = talk * Math.sin(uu * Math.PI)
      ;(upMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = talk * (dark ? 0.6 : 0.2)
      // LEDs
      const power = seg(p, 0.02, 0.1)
      leds.forEach((l, i) => {
        const g = ledOwner[i]
        v.set(l.x, l.y, l.z).add(g.position)
        m4.makeTranslation(v.x, v.y, v.z)
        ledMesh.setMatrixAt(i, m4)
        const on = power > l.on * 0.9 && Math.sin(t * l.blink * 3 + i) > -0.4
        ledMesh.setColorAt(i, on ? cc.copy(l.c).multiplyScalar(dark ? 2.2 : 1.4) : off)
      })
      ledMesh.instanceMatrix.needsUpdate = true
      if (ledMesh.instanceColor) ledMesh.instanceColor.needsUpdate = true
      camAt(p)
      camera.lookAt(look)
    },
  }
}
