/**
 * Marketplace scene (commerce-platform-mobile), built like an architect's scale model of a small
 * city on a wooden base: an asphalt road grid with lane marks and zebra crossings, raised kerbed
 * pavements, shop fronts with lit interiors and striped awnings under apartment blocks whose
 * windows light up one by one, rooftop plant (air-conditioning units, water tanks), street trees,
 * lamp posts, parked cars, delivery vans driving loops, parcels stacked at the shops, and the
 * real-time chat drawn as arcs of light between shops and homes, around a glass tower (the admin).
 * Story: dusk falls over the model, the city lights up, vans start their rounds and messages fly,
 * then the camera drops to street level and runs down an avenue.
 */
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Builder, lerp, rng, seg, smooth } from './engine'
import { cardboard, concrete, drawn, makeNoise, wood } from './tex'

export const buildMarket: Builder = ({ scene, camera, accent, bg, dark, mobile, q }) => {
  const r = rng(31)
  const acc = `#${accent.getHexString()}`
  scene.fog = new THREE.Fog(bg, 18, 46)
  scene.environmentIntensity = dark ? 0.15 : 0.6

  /* ------------------------------------------------ light: low evening sun, then night */
  const hemi = new THREE.HemisphereLight(dark ? '#2a3150' : '#dfe8ff', dark ? '#0c0a08' : '#8a7a62', dark ? 0.35 : 0.85)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(dark ? '#8fa2ff' : '#ffd2a0', dark ? 0.55 : 2.6)
  sun.position.set(-12, 9, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(q === 2 ? 2048 : 1024, q === 2 ? 2048 : 1024)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 })
  sun.shadow.bias = -0.0005
  scene.add(sun)

  /* ------------------------------------------------ layout */
  const N = 3, B = 3.2, RW = 1.0, S = N * B + (N + 1) * RW, h0 = -S / 2
  const roadC = (i: number) => h0 + i * (B + RW) + RW / 2
  const blockC = (j: number) => h0 + RW + j * (B + RW) + B / 2

  /* ------------------------------------------------ the model's wooden base */
  {
    const w = wood(512, 3, !dark)
    w.map.repeat.set(3, 0.4)
    const base = new THREE.Mesh(new THREE.BoxGeometry(S + 0.6, 0.6, S + 0.6), new THREE.MeshPhysicalMaterial({ map: w.map, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2 }))
    base.position.y = -0.304
    base.receiveShadow = true
    scene.add(base)
    const table = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: dark ? '#141619' : '#e6e2da', roughness: 0.9 }))
    table.rotation.x = -Math.PI / 2; table.position.y = -0.6; table.receiveShadow = true
    scene.add(table)
  }

  /* ------------------------------------------------ roads: one painted sheet */
  {
    const n = makeNoise(4)
    const road = drawn(1024, 1024, (x, w, h) => {
      const img = x.createImageData(w, h)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, v = 52 + n(i / w, j / h, 3, 24) * 26 + Math.random() * 10; img.data[k] = v; img.data[k + 1] = v + 1; img.data[k + 2] = v + 4; img.data[k + 3] = 255 }
      x.putImageData(img, 0, 0)
      const px = (u: number) => ((u - h0) / S) * w
      x.lineWidth = 3
      for (let i = 0; i <= N; i++) {
        const c = px(roadC(i))
        x.strokeStyle = 'rgba(240,236,220,0.85)'; x.setLineDash([13, 11])
        x.beginPath(); x.moveTo(c, 0); x.lineTo(c, h); x.moveTo(0, c); x.lineTo(w, c); x.stroke()
        x.setLineDash([])
        x.strokeStyle = 'rgba(240,236,220,0.5)'; x.lineWidth = 2
        for (const o of [-0.42, 0.42]) { const cc = px(roadC(i) + o); x.beginPath(); x.moveTo(cc, 0); x.lineTo(cc, h); x.moveTo(0, cc); x.lineTo(w, cc); x.stroke() }
        x.lineWidth = 3
      }
      // zebra crossings just before each junction
      x.fillStyle = 'rgba(245,242,230,0.9)'
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        const cx = px(roadC(i)), cy = px(roadC(j)), rw = (RW / S) * w
        for (let k = -4; k <= 4; k++) {
          x.fillRect(cx + k * rw * 0.09 - rw * 0.03, cy + rw * 0.62, rw * 0.06, rw * 0.22)
          x.fillRect(cx + k * rw * 0.09 - rw * 0.03, cy - rw * 0.84, rw * 0.06, rw * 0.22)
          x.fillRect(cx + rw * 0.62, cy + k * rw * 0.09 - rw * 0.03, rw * 0.22, rw * 0.06)
          x.fillRect(cx - rw * 0.84, cy + k * rw * 0.09 - rw * 0.03, rw * 0.22, rw * 0.06)
        }
      }
    })
    const g = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ map: road.tex, roughness: 0.85, color: dark ? '#9aa0aa' : '#ffffff' }))
    g.rotation.x = -Math.PI / 2
    g.receiveShadow = true
    scene.add(g)
  }

  /* ------------------------------------------------ facades */
  const facade = (variant: number) => {
    const map = drawn(512, 512, (x, w, h) => {
      const wall = ['#b4664a', '#e4d8c0', '#8d939a'][variant]
      x.fillStyle = wall; x.fillRect(0, 0, w, h)
      // material grain: brick courses, plaster speckle, concrete panels
      if (variant === 0) { x.fillStyle = 'rgba(60,20,10,0.18)'; for (let j = 0; j < h; j += 8) { x.fillRect(0, j, w, 1.5); for (let i = (j / 8) % 2 ? 0 : 12; i < w; i += 24) x.fillRect(i, j, 1.5, 8) } }
      else if (variant === 1) { for (let k = 0; k < 4000; k++) { x.fillStyle = `rgba(80,70,50,${Math.random() * 0.08})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) } }
      else { x.strokeStyle = 'rgba(40,44,50,0.35)'; x.lineWidth = 2; for (let j = 0; j <= h; j += 128) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke() } }
      for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
        const X = fx * 128 + 30, Y = fy * 128 + 26, ww = 68, hh = 78
        x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(X - 4, Y - 4, ww + 8, hh + 10)
        x.fillStyle = variant === 2 ? '#3d5468' : '#2b3440'; x.fillRect(X, Y, ww, hh)
        const g = x.createLinearGradient(X, Y, X + ww, Y + hh); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X, Y, ww, hh)
        x.fillStyle = 'rgba(230,230,225,0.85)'; x.fillRect(X + ww / 2 - 2, Y, 4, hh); x.fillRect(X, Y + hh * 0.4, ww, 3)
        x.fillStyle = 'rgba(240,236,226,0.9)'; x.fillRect(X - 6, Y + hh + 4, ww + 12, 6)
        if (Math.random() < 0.3) { x.fillStyle = 'rgba(220,210,190,0.75)'; x.fillRect(X, Y, ww, hh * (0.2 + Math.random() * 0.5)) }
        if (variant !== 2 && Math.random() < 0.25) { x.fillStyle = 'rgba(30,30,30,0.6)'; x.fillRect(X - 8, Y + hh - 8, ww + 16, 3); for (let k = 0; k < 7; k++) x.fillRect(X - 8 + k * (ww + 16) / 6, Y + hh - 26, 2, 20) }
      }
    })
    map.tex.wrapS = map.tex.wrapT = THREE.RepeatWrapping
    const lit = drawn(512, 512, (x, w, h) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h)
      for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
        if (Math.random() < 0.45) continue
        const X = fx * 128 + 30, Y = fy * 128 + 26
        const warm = Math.random() < 0.8
        const g = x.createRadialGradient(X + 34, Y + 30, 4, X + 34, Y + 40, 60)
        g.addColorStop(0, warm ? '#ffd9a0' : '#cfe4ff'); g.addColorStop(1, warm ? '#a8641e' : '#5a7aa8')
        x.fillStyle = g; x.fillRect(X, Y, 68, 78)
        x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(X + 32, Y, 4, 78); x.fillRect(X, Y + 30, 68, 3)
      }
    })
    lit.tex.wrapS = lit.tex.wrapT = THREE.RepeatWrapping
    return new THREE.MeshStandardMaterial({ map: map.tex, emissiveMap: lit.tex, emissive: '#ffffff', emissiveIntensity: 0, roughness: variant === 2 ? 0.35 : 0.85, metalness: variant === 2 ? 0.35 : 0 })
  }
  const walls = [facade(0), facade(1), facade(2)]
  const shopMap = drawn(1024, 256, (x, w, h) => {
    x.fillStyle = '#3a3532'; x.fillRect(0, 0, w, h)
    for (let s = 0; s < 4; s++) {
      const X = s * 256 + 14, ww = 228
      x.fillStyle = '#20262c'; x.fillRect(X, 40, ww, h - 52)
      // shelves with goods
      for (let k = 0; k < 3; k++) { const y = 70 + k * 52; x.fillStyle = '#6a5a48'; x.fillRect(X + 10, y + 34, ww - 20, 4); for (let g = 0; g < 12; g++) { x.fillStyle = `hsl(${Math.random() * 360},${40 + Math.random() * 30}%,${45 + Math.random() * 20}%)`; x.fillRect(X + 14 + g * 17, y + 34 - 10 - Math.random() * 18, 12, 30) } }
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.moveTo(X, 40); x.lineTo(X + 70, 40); x.lineTo(X + 20, h - 12); x.lineTo(X, h - 12); x.fill()
      x.fillStyle = '#c9c4bc'; x.fillRect(X - 2, 34, ww + 4, 8); x.fillRect(X + ww * 0.68, 40, 5, h - 52)
    }
  })
  shopMap.tex.wrapS = THREE.RepeatWrapping
  const shopLit = drawn(1024, 256, (x, w, h) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h)
    for (let s = 0; s < 4; s++) { const X = s * 256 + 14; const g = x.createLinearGradient(0, 40, 0, h); g.addColorStop(0, '#fff2d0'); g.addColorStop(1, '#c88a3a'); x.fillStyle = g; x.fillRect(X, 42, 228, h - 56) }
  })
  shopLit.tex.wrapS = THREE.RepeatWrapping
  const shopMat = new THREE.MeshStandardMaterial({ map: shopMap.tex, emissiveMap: shopLit.tex, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.4 })
  const roofMat = new THREE.MeshStandardMaterial({ color: '#77736c', roughness: 0.95 })
  const conc = concrete(256, 5)
  conc.map.repeat.set(2, 2)
  const walkMat = new THREE.MeshStandardMaterial({ map: conc.map, bumpMap: conc.bump, bumpScale: 0.3, roughness: 0.9, color: dark ? '#8a8a8a' : '#d6d2ca' })
  const kerbMat = new THREE.MeshStandardMaterial({ color: '#a9a59c', roughness: 0.8 })

  /** Box with façade UVs scaled to real size: one texture cell = 2 windows wide, 1 floor... */
  const scaledBox = (w: number, h: number, d: number, cellW: number, cellH: number) => {
    const g = new THREE.BoxGeometry(w, h, d)
    const uv = g.attributes.uv as THREE.BufferAttribute
    const ox = Math.floor(r() * 4) / 4, oy = Math.floor(r() * 4) / 4
    // faces: +x, -x, +y, -y, +z, -z; each has 4 vertices
    const widths = [d, d, w, w, w, w], heights = [h, h, d, d, h, h]
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
      const i = f * 4 + k
      uv.setXY(i, uv.getX(i) * (widths[f] / cellW) + ox, uv.getY(i) * (heights[f] / cellH) + oy)
    }
    return g
  }

  const all: THREE.Mesh[] = []
  const shopsFront: THREE.Vector3[] = []
  const homes: THREE.Vector3[] = []
  let tower: THREE.Object3D | null = null
  const stripe = (c: string) => drawn(128, 64, (x, w, h) => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#f4efe4' : c; x.fillRect((k * w) / 8, 0, w / 8, h) } x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(0, h - 6, w, 6) }).tex
  const awningCols = [acc, '#2f6f4f', '#b33a2e', '#2b4f8a', '#c8902a']

  for (let bi = 0; bi < N; bi++) for (let bj = 0; bj < N; bj++) {
    const cx = blockC(bi), cz = blockC(bj)
    // raised pavement with a kerb
    const walk = new THREE.Mesh(new THREE.BoxGeometry(B, 0.07, B), [kerbMat, kerbMat, walkMat, kerbMat, kerbMat, kerbMat])
    walk.position.set(cx, 0.035, cz)
    walk.receiveShadow = true
    scene.add(walk)
    const centre = bi === 1 && bj === 1
    if (centre) {
      // the admin: a glass tower on a plaza
      const tw = new THREE.Group()
      const glass = new THREE.MeshPhysicalMaterial({ color: '#7d93a8', metalness: 0.6, roughness: 0.08, clearcoat: 1, emissive: '#ffffff', emissiveMap: (walls[2].emissiveMap as THREE.Texture), emissiveIntensity: 0 })
      const body = new THREE.Mesh(scaledBox(1.5, 5.2, 1.5, 0.5, 0.5), glass)
      body.position.y = 2.67
      body.castShadow = body.receiveShadow = true
      tw.add(body)
      all.push(body)
      for (let k = 0; k < 12; k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.025, 1.54), new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.8, roughness: 0.3 })); fin.position.y = 0.5 + k * 0.42; tw.add(fin) }
      const crown = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 1.1), roofMat); crown.position.y = 5.42; tw.add(crown)
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 1.1, 8), new THREE.MeshStandardMaterial({ color: '#bbb', metalness: 0.9, roughness: 0.3 })); mast.position.y = 6.1; tw.add(mast)
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff2020', emissiveIntensity: 2 })); beacon.position.y = 6.66; beacon.name = 'beacon'; tw.add(beacon)
      tw.position.set(cx, 0.07, cz)
      scene.add(tw)
      tower = new THREE.Object3D(); tower.position.set(cx, 5.6, cz); scene.add(tower)
      // plaza benches and planters
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 16), kerbMat); pl.position.set(cx + Math.cos(a) * 1.2, 0.15, cz + Math.sin(a) * 1.2); scene.add(pl) }
      continue
    }
    // 2 × 2 lots, sometimes merged into one wide building
    const lots: [number, number, number, number][] = r() < 0.3 ? [[-0.8, 0, 1, 2], [0.8, -0.8, 1, 1], [0.8, 0.8, 1, 1]] : [[-0.8, -0.8, 1, 1], [0.8, -0.8, 1, 1], [-0.8, 0.8, 1, 1], [0.8, 0.8, 1, 1]]
    for (const [lx, lz, sx, sz] of lots) {
      const w = 1.3 * sx + (sx - 1) * 0.3, d = 1.3 * sz + (sz - 1) * 0.3
      const h = 0.9 + r() * r() * 2.6
      const v = Math.floor(r() * 3)
      const g = new THREE.Group()
      g.position.set(cx + lx, 0.07, cz + lz)
      scene.add(g)
      const gh = 0.42
      const shop = new THREE.Mesh(scaledBox(w - 0.04, gh, d - 0.04, 0.8, gh), [shopMat, shopMat, roofMat, roofMat, shopMat, shopMat])
      shop.position.y = gh / 2
      shop.castShadow = shop.receiveShadow = true
      g.add(shop)
      const up = new THREE.Mesh(scaledBox(w, h, d, 0.42, 0.42), [walls[v], walls[v], roofMat, roofMat, walls[v], walls[v]])
      up.position.y = gh + h / 2
      up.castShadow = up.receiveShadow = true
      g.add(up)
      all.push(up)
      // cornice
      const corn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.05, d + 0.06), kerbMat); corn.position.y = gh + h + 0.025; g.add(corn)
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.04, d + 0.04), kerbMat); band.position.y = gh; g.add(band)
      // awning on the side facing the nearest road
      const face = Math.abs(lx) > Math.abs(lz) ? new THREE.Vector3(Math.sign(lx), 0, 0) : new THREE.Vector3(0, 0, Math.sign(lz) || 1)
      const aw = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, (face.x ? d : w) * 0.8, 16, 1, true, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: stripe(awningCols[Math.floor(r() * awningCols.length)]), roughness: 0.8, side: THREE.DoubleSide }))
      aw.rotation.order = 'YXZ'
      aw.rotation.set(0, face.x ? (face.x > 0 ? Math.PI / 2 : -Math.PI / 2) : face.z > 0 ? 0 : Math.PI, Math.PI / 2)
      const off = (face.x ? w : d) / 2
      aw.position.set(face.x * off, gh - 0.18, face.z * off)
      aw.castShadow = true
      g.add(aw)
      shopsFront.push(new THREE.Vector3(g.position.x + face.x * (off + 0.2), 0.2, g.position.z + face.z * (off + 0.2)))
      homes.push(new THREE.Vector3(g.position.x, gh + h + 0.1, g.position.z))
      // parcels waiting outside some shops
      if (r() < 0.4) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.1), new THREE.MeshStandardMaterial({ map: cardboard(128), roughness: 0.9 }))
        box.position.set(face.x * (off + 0.12) + (face.z ? 0.3 : 0), 0.045, face.z * (off + 0.12) + (face.x ? 0.3 : 0))
        box.rotation.y = r()
        box.castShadow = true
        g.add(box)
        const box2 = box.clone(); box2.scale.setScalar(0.8); box2.position.y = 0.125; box2.rotation.y += 0.5; g.add(box2)
      }
      // rooftop plant
      const roofY = gh + h + 0.05
      for (let k = 0; k < 1 + Math.floor(r() * 3); k++) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.14), new THREE.MeshStandardMaterial({ color: '#c8c8c4', roughness: 0.5, metalness: 0.3 }))
        ac.position.set((r() - 0.5) * (w - 0.3), roofY + 0.05, (r() - 0.5) * (d - 0.3))
        ac.castShadow = true
        g.add(ac)
        const fan = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), new THREE.MeshStandardMaterial({ color: '#333' })); fan.rotation.x = -Math.PI / 2; fan.position.set(ac.position.x, roofY + 0.101, ac.position.z); g.add(fan)
      }
      if (r() < 0.5) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 18), new THREE.MeshStandardMaterial({ color: '#d8dade', metalness: 0.7, roughness: 0.3 }))
        tank.position.set((r() - 0.5) * (w - 0.4), roofY + 0.16, (r() - 0.5) * (d - 0.4)); tank.castShadow = true; g.add(tank)
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 4), kerbMat); leg.position.set(tank.position.x + a * 0.07, roofY + 0.03, tank.position.z + b * 0.07); g.add(leg) }
      }
    }
  }

  /* ------------------------------------------------ street trees and lamp posts */
  const treePts: THREE.Vector3[] = [], lampPts: THREE.Vector3[] = []
  for (let bi = 0; bi < N; bi++) for (let bj = 0; bj < N; bj++) {
    const cx = blockC(bi), cz = blockC(bj), e = B / 2 - 0.16
    for (let k = 0; k < 4; k++) {
      const t = -1.2 + k * 0.8
      treePts.push(new THREE.Vector3(cx + t, 0.07, cz + e), new THREE.Vector3(cx + t, 0.07, cz - e), new THREE.Vector3(cx + e, 0.07, cz + t), new THREE.Vector3(cx - e, 0.07, cz + t))
    }
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) lampPts.push(new THREE.Vector3(cx + a * e, 0.07, cz + b * e))
  }
  {
    const lump = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('normal').deleteAttribute('uv'))
    const n = makeNoise(9), p = lump.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.78 + n(v.x * 0.3 + 0.5, v.y * 0.3 + v.z * 0.2 + 0.5, 4, 4) * 0.5; p.setXYZ(i, v.x * k, v.y * k, v.z * k) }
    lump.computeVertexNormals()
    const crowns = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.9 }), treePts.length)
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.026, 0.3, 6), new THREE.MeshStandardMaterial({ color: '#4a3a2a', roughness: 1 }), treePts.length)
    const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color()
    treePts.forEach((t, i) => {
      const s = 0.14 + r() * 0.06
      m4.compose(t.clone().setY(0.07 + 0.15), qt, new THREE.Vector3(1, 1, 1)); trunks.setMatrixAt(i, m4)
      qt.setFromEuler(new THREE.Euler(0, r() * 6, 0))
      m4.compose(t.clone().setY(0.07 + 0.3 + s * 0.6), qt, new THREE.Vector3(s, s * 1.15, s)); crowns.setMatrixAt(i, m4)
      crowns.setColorAt(i, col.setRGB(0.16 + r() * 0.08, 0.3 + r() * 0.12, 0.12 + r() * 0.05))
      qt.identity()
    })
    crowns.castShadow = trunks.castShadow = true
    scene.add(crowns, trunks)
  }
  const lampHeads: THREE.Mesh[] = []
  {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#2c2f33', metalness: 0.7, roughness: 0.4 })
    const headMat = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#ffd590', emissiveIntensity: 0 })
    lampPts.forEach((p) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.62, 6), poleMat); pole.position.copy(p).setY(0.38); scene.add(pole)
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.05), headMat); head.position.copy(p).setY(0.69); scene.add(head)
      lampHeads.push(head)
    })
  }

  /* ------------------------------------------------ parked cars and delivery vans */
  const carBody = (len: number, col: string, van: boolean) => {
    const g = new THREE.Group()
    const paint = new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 })
    const glass = new THREE.MeshPhysicalMaterial({ color: '#0c1118', roughness: 0.05, metalness: 0.4, clearcoat: 1 })
    const lower = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.17), paint); lower.position.y = 0.065; g.add(lower)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(van ? len * 0.92 : len * 0.55, van ? 0.13 : 0.07, 0.155), van ? paint : glass)
    cab.position.set(van ? -len * 0.03 : -len * 0.04, van ? 0.16 : 0.13, 0); g.add(cab)
    if (van) {
      const ws = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.15), glass); ws.position.set(len * 0.44, 0.17, 0); g.add(ws)
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.158), glass); side.position.set(len * 0.34, 0.18, 0); g.add(side)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(len * 0.6, 0.025, 0.159), new THREE.MeshStandardMaterial({ color: acc, roughness: 0.5 })); strip.position.set(-len * 0.12, 0.15, 0); g.add(strip)
    }
    const wheel = new THREE.CylinderGeometry(0.032, 0.032, 0.03, 14); wheel.rotateX(Math.PI / 2)
    const wm = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.8 })
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const w = new THREE.Mesh(wheel, wm); w.position.set(a * len * 0.32, 0.032, b * 0.075); g.add(w) }
    const lights = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, 0.13), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff3d0', emissiveIntensity: dark ? 2 : 0.3 })); lights.position.set(len / 2, 0.08, 0); g.add(lights)
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, 0.13), new THREE.MeshStandardMaterial({ color: '#600', emissive: '#ff2020', emissiveIntensity: dark ? 1.5 : 0.2 })); tail.position.set(-len / 2, 0.08, 0); g.add(tail)
    g.traverse((o) => { o.castShadow = true })
    return g
  }
  const carCols = ['#c9ccd0', '#1d2a3a', '#8a1f1f', '#e8e4da', '#2f4a3a', '#444']
  for (let k = 0; k < 14; k++) {
    const i = Math.floor(r() * (N + 1)), along = h0 + RW + r() * (S - 2 * RW), horiz = r() < 0.5
    const off = (r() < 0.5 ? -1 : 1) * 0.4
    const c = carBody(0.3, carCols[k % carCols.length], false)
    if (horiz) { c.position.set(along, 0, roadC(i) + off) } else { c.position.set(roadC(i) + off, 0, along); c.rotation.y = Math.PI / 2 }
    scene.add(c)
  }
  // vans drive loops around blocks, keeping to the right
  const loop = (x0: number, z0: number, x1: number, z1: number) => {
    const pts: THREE.Vector3[] = []
    const c = 0.25
    for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) {
      const dx = Math.sign(bx - ax), dz = Math.sign(bz - az)
      pts.push(new THREE.Vector3(ax + dx * c, 0, az + dz * c), new THREE.Vector3(bx - dx * c, 0, bz - dz * c))
    }
    return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.1)
  }
  const routes = [
    loop(roadC(0) + 0.2, roadC(0) + 0.2, roadC(3) - 0.2, roadC(3) - 0.2),
    loop(roadC(1) + 0.2, roadC(1) + 0.2, roadC(2) - 0.2, roadC(2) - 0.2),
    loop(roadC(2) - 0.2, roadC(0) + 0.2, roadC(3) - 0.2, roadC(2) - 0.2),
  ]
  const vans = [0, 1, 2, 3, 4].map((k) => ({ g: carBody(0.38, k % 2 ? '#f2f0ea' : '#e9e6de', true), route: routes[k % routes.length], u0: k * 0.23 }))
  vans.forEach((v) => scene.add(v.g))

  /* ------------------------------------------------ chat: arcs of light from shops to homes */
  const arcs: { curve: THREE.QuadraticBezierCurve3; mat: THREE.MeshBasicMaterial; dot: THREE.Mesh; ph: number }[] = []
  for (let k = 0; k < (q === 0 ? 4 : 7); k++) {
    const a = shopsFront[Math.floor(r() * shopsFront.length)], b = homes[Math.floor(r() * homes.length)]
    if (!a || !b || a.distanceTo(b) < 2) continue
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.y = Math.max(a.y, b.y) + 2 + a.distanceTo(b) * 0.25
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
    const mat = new THREE.MeshBasicMaterial({ color: acc, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.012, 6, false), mat)
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }))
    scene.add(tube, dot)
    arcs.push({ curve, mat, dot, ph: r() })
  }
  const aChat = new THREE.Object3D(); scene.add(aChat)
  const aShop = new THREE.Object3D(); aShop.position.copy(shopsFront[3] ?? new THREE.Vector3()); scene.add(aShop)
  const aVan = new THREE.Object3D(); vans[0].g.add(aVan); aVan.position.y = 0.25

  /* ------------------------------------------------ story */
  const look = new THREE.Vector3()
  const sx = mobile ? 0 : -3.2
  const street = roadC(2)
  const keys: [number, number[], number[]][] = mobile
    ? [[0, [12, 16, 18], [0, 0, 0]], [0.45, [10, 11, 13], [0, 0.5, 0]], [0.75, [7, 4, 10], [street, 0.6, 0]], [1, [street + 0.2, 0.45, 6.4], [street, 0.6, -3]]]
    : [[0, [10 + sx, 15, 17], [sx, 0, 0]], [0.45, [9 + sx, 9.5, 12], [sx * 0.9, 0.5, 0]], [0.75, [6, 4.2, 10], [street - 2.2, 0.8, 0]], [1, [street + 0.12, 0.58, 6.6], [street - 0.4, 0.7, -3]]]
  const camAt = (p: number) => {
    let i = 0
    while (i < keys.length - 2 && p > keys[i + 1][0]) i++
    const [p0, c0, l0] = keys[i], [p1, c1, l1] = keys[i + 1]
    const t = smooth(seg(p, p0, p1))
    camera.position.set(lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t), lerp(c0[2], c1[2], t))
    look.set(lerp(l0[0], l1[0], t), lerp(l0[1], l1[1], t), lerp(l0[2], l1[2], t))
  }
  const beacon = scene.getObjectByName('beacon') as THREE.Mesh | undefined
  const tmp = new THREE.Vector3(), tan = new THREE.Vector3()

  return {
    anchors: [tower ?? new THREE.Object3D(), aChat, aShop, aVan],
    exposure: dark ? 1.0 : 1.0,
    ao: 0.25,
    bloom: dark ? { strength: 0.55, radius: 0.45, threshold: 0.72 } : undefined,
    update(p, t) {
      // dusk → night: windows light one material at a time, shops and lamps follow
      const night = dark ? 1 : 0.35
      const l1 = seg(p, 0.06, 0.2) * night, l2 = seg(p, 0.12, 0.26) * night, l3 = seg(p, 0.18, 0.32) * night
      walls[0].emissiveIntensity = l1 * 1.4; walls[1].emissiveIntensity = l2 * 1.4; walls[2].emissiveIntensity = l3 * 1.2
      all.forEach((m) => { const mt = m.material as THREE.MeshPhysicalMaterial | THREE.Material[]; if (!Array.isArray(mt) && mt.emissiveMap) mt.emissiveIntensity = l3 * 1.2 })
      shopMat.emissiveIntensity = seg(p, 0.1, 0.22) * (dark ? 0.75 : 0.4)
      lampHeads.forEach((h, i) => { (h.material as THREE.MeshStandardMaterial).emissiveIntensity = seg(p, 0.14 + (i % 5) * 0.01, 0.2 + (i % 5) * 0.01) * (dark ? 3 : 0.8) })
      if (beacon) (beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(t * 3) > 0.6 ? 3 : 0.2
      // vans
      const go = seg(p, 0.2, 0.3)
      vans.forEach((v, k) => {
        const u = (v.u0 + t * 0.012 * go + p * 0.6 * (k % 2 ? 1 : -0.4) + 2) % 1
        v.route.getPointAt(u, tmp); v.route.getTangentAt(u, tan)
        v.g.position.copy(tmp)
        v.g.rotation.y = Math.atan2(-tan.z, tan.x)
      })
      // chat packets
      const chat = seg(p, 0.3, 0.42) * (1 - seg(p, 0.86, 0.96) * 0.7)
      arcs.forEach((a, k) => {
        a.mat.opacity = chat * 0.55
        const u = (t * 0.25 + a.ph) % 1
        a.curve.getPoint(u, a.dot.position)
        ;(a.dot.material as THREE.MeshBasicMaterial).opacity = chat * Math.sin(u * Math.PI)
        if (k === 0) a.curve.getPoint(0.5, aChat.position)
      })
      camAt(p)
      camera.position.x += Math.sin(t * 0.2) * 0.05 * (1 - seg(p, 0.75, 1))
      camera.lookAt(look)
    },
  }
}
