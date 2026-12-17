/**
 * Dandelion scene (Lucent), following the real plant's life cycle: a seed (achene, beak, pappus
 * parachute) drifts down onto a block of soil cut open at the front, the taproot and lateral roots
 * grow down the cut face, a rosette of runcinate leaves (backward-pointing lobes, toothed edges,
 * pale midrib) unfurls, the hollow scape rises with a bud, the bud opens into a yellow head of ray
 * florets over reflexed bracts, closes again, and reopens as a seed head of a hundred and sixty
 * seeds. At the end a breeze lifts the seeds off one by one and carries them sideways across the
 * frame and out of it in one direction, at a calm distance from the viewer. Grass sways around it.
 */
import * as THREE from 'three'
import { type Builder, clamp01, lerp, rng, seg, smooth } from './engine'
import { drawn, makeNoise, soil } from './tex'

export const buildDandelion: Builder = ({ scene, camera, bg, dark, mobile, q }) => {
  const r = rng(77)
  scene.fog = new THREE.Fog(bg, 14, 40)
  scene.environmentIntensity = dark ? 0.25 : 0.7

  /* ------------------------------------------------ light: low sun behind the plant (backlit fluff) */
  scene.add(new THREE.HemisphereLight(dark ? '#4a5a80' : '#eef3ff', dark ? '#1a140e' : '#6a5a40', dark ? 0.4 : 1.0))
  const sun = new THREE.DirectionalLight(dark ? '#b8c6ff' : '#ffe1b0', dark ? 1.4 : 3.4)
  sun.position.set(-5, 6, -6)
  sun.castShadow = true
  sun.shadow.mapSize.set(q === 2 ? 2048 : 1024, q === 2 ? 2048 : 1024)
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 })
  sun.shadow.bias = -0.0005
  scene.add(sun)
  const fill = new THREE.DirectionalLight(dark ? '#334466' : '#ffffff', dark ? 0.3 : 0.9)
  fill.position.set(4, 3, 8)
  scene.add(fill)

  /* ------------------------------------------------ the soil block, cut open at the front */
  const ZF = 1.25, PX = 1.6, PZ = 1.05
  const sl = soil(512)
  sl.map.repeat.set(4, 3); sl.bump.repeat.set(4, 3)
  const n = makeNoise(31)
  const face = drawn(2048, 320, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#3a2a1c'); g.addColorStop(0.22, '#4b3524'); g.addColorStop(0.5, '#6b5038'); g.addColorStop(1, '#7d6448')
    x.fillStyle = g; x.fillRect(0, 0, w, h)
    const img = x.getImageData(0, 0, w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, a = (n(i / w, j / h, 4, 8) - 0.5) * 60; img.data[k] += a; img.data[k + 1] += a * 0.8; img.data[k + 2] += a * 0.6 }
    x.putImageData(img, 0, 0)
    // horizons: dark humus band on top, wavy boundaries, then grit, small stones with a lit top edge and fine rootlets
    for (let b = 0; b < 3; b++) {
      const y0 = h * [0.2, 0.46, 0.74][b]
      x.strokeStyle = `rgba(20,12,6,${0.25 - b * 0.05})`; x.lineWidth = 2 + b
      x.beginPath(); for (let i = 0; i <= w; i += 8) x.lineTo(i, y0 + (n(i / w * 3, b, 3) - 0.5) * 18); x.stroke()
    }
    for (let k = 0; k < 9000; k++) { const px = r() * w, py = r() * h, v = 40 + r() * 90; x.fillStyle = `rgba(${v + 20},${v + 8},${v - 6},${0.18 + r() * 0.25})`; x.fillRect(px, py, 1 + r() * 1.5, 1 + r()) }
    for (let k = 0; k < 520; k++) {
      const px = r() * w, py = h * (0.22 + r() * 0.78), s = 1.2 + r() * r() * r() * 7, v = 70 + r() * 60, a = r() * 3
      x.fillStyle = `rgba(${v + 18},${v + 10},${v},0.85)`; x.beginPath(); x.ellipse(px, py, s, s * 0.65, a, 0, Math.PI * 2); x.fill()
      x.fillStyle = 'rgba(255,240,220,0.18)'; x.beginPath(); x.ellipse(px - s * 0.2, py - s * 0.25, s * 0.5, s * 0.25, a, 0, Math.PI * 2); x.fill()
      x.fillStyle = 'rgba(15,8,4,0.35)'; x.beginPath(); x.ellipse(px + s * 0.15, py + s * 0.45, s * 0.9, s * 0.25, 0, 0, Math.PI * 2); x.fill()
    }
    x.lineCap = 'round'
    for (let k = 0; k < 160; k++) {
      let px = r() * w, py = r() * h * 0.35
      x.strokeStyle = `rgba(${200 + r() * 40},${180 + r() * 30},${140 + r() * 30},${0.25 + r() * 0.3})`; x.lineWidth = 0.6 + r() * 0.8
      x.beginPath(); x.moveTo(px, py)
      for (let s2 = 0; s2 < 6; s2++) { px += (r() - 0.5) * 10; py += 2 + r() * 6; x.lineTo(px, py) }
      x.stroke()
    }
  })
  face.tex.wrapS = THREE.RepeatWrapping
  const topMat = new THREE.MeshStandardMaterial({ map: sl.map, bumpMap: sl.bump, bumpScale: 1.5, roughness: 1, color: dark ? '#5a4a3a' : '#a08a6e' })
  const faceMat = new THREE.MeshStandardMaterial({ map: face.tex, roughness: 1, color: dark ? '#8a7a6a' : '#ffffff' })
  const sideMat = new THREE.MeshStandardMaterial({ color: '#2e2219', roughness: 1 })
  const slab = new THREE.Mesh(new THREE.BoxGeometry(16, 2.4, 9), [sideMat, sideMat, topMat, sideMat, faceMat, sideMat])
  slab.position.set(0, -1.2, ZF - 4.5)
  slab.receiveShadow = true
  scene.add(slab)

  /* ------------------------------------------------ grass that sways */
  const uTime = { value: 0 }
  {
    const nG = q === 0 ? 1400 : q === 1 ? 3200 : 5200
    const blade = new THREE.PlaneGeometry(0.035, 1, 1, 5)
    blade.translate(0, 0.5, 0)
    const pa = blade.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setX(i, pa.getX(i) * (1 - y * 0.85)); pa.setZ(i, y * y * 0.22) }
    blade.computeVertexNormals()
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: THREE.DoubleSide })
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
        transformed.x += sin(uTime * 1.4 + ph) * position.y * position.y * 0.16;
        transformed.z += cos(uTime * 1.1 + ph) * position.y * position.y * 0.06;`)
    }
    const grass = new THREE.InstancedMesh(blade, mat, nG)
    const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color()
    let k = 0
    for (let tries = 0; k < nG && tries < nG * 3; tries++) {
      const x = -8 + r() * 16, z = ZF - 0.05 - r() * 8.5
      if (Math.hypot(x - PX, z - PZ) < 0.75) continue
      const h = 0.18 + r() * 0.5 * (Math.hypot(x - PX, z - PZ) > 2 ? 1 : 0.6)
      qt.setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, r() * Math.PI * 2, (r() - 0.5) * 0.3))
      m4.compose(new THREE.Vector3(x, 0, z), qt, new THREE.Vector3(1, h, 1))
      grass.setMatrixAt(k, m4)
      const dk = dark ? 0.45 : 1
      grass.setColorAt(k, col.setRGB((0.22 + r() * 0.18) * dk, (0.38 + r() * 0.2) * dk, (0.12 + r() * 0.08) * dk))
      k++
    }
    grass.count = k
    grass.castShadow = q === 2
    grass.receiveShadow = true
    scene.add(grass)
  }

  /* ------------------------------------------------ roots on the cut face */
  const rootMat = new THREE.MeshStandardMaterial({ color: '#d8c39c', roughness: 0.6 })
  const roots: { mesh: THREE.Mesh; a: number; b: number; total: number }[] = []
  const rootCurves: [THREE.Vector3[], number, number, number][] = [
    [[new THREE.Vector3(PX, 0, ZF), new THREE.Vector3(PX + 0.05, -0.6, ZF), new THREE.Vector3(PX - 0.04, -1.3, ZF), new THREE.Vector3(PX + 0.06, -2.1, ZF)], 0.075, 0.08, 0.24],
    ...Array.from({ length: 9 }, (_, i): [THREE.Vector3[], number, number, number] => {
      const y0 = -0.2 - i * 0.2, s = i % 2 ? 1 : -1, l = 0.35 + r() * 0.55
      return [[new THREE.Vector3(PX, y0, ZF), new THREE.Vector3(PX + s * l * 0.4, y0 - 0.12, ZF), new THREE.Vector3(PX + s * l, y0 - 0.3 - r() * 0.2, ZF)], 0.022, 0.12 + i * 0.012, 0.22 + i * 0.012]
    }),
  ]
  for (const [pts, rad, a, b] of rootCurves) {
    const c = new THREE.CatmullRomCurve3(pts)
    const g = new THREE.TubeGeometry(c, 40, rad, 8)
    // taper towards the tip
    const pa = g.attributes.position as THREE.BufferAttribute
    for (let j = 0; j <= 40; j++) { const f = 1 - (j / 40) * 0.8, cp = c.getPointAt(j / 40); for (let i = 0; i <= 8; i++) { const k = j * 9 + i; pa.setXYZ(k, cp.x + (pa.getX(k) - cp.x) * f, cp.y + (pa.getY(k) - cp.y) * f, cp.z + (pa.getZ(k) - cp.z) * f) } }
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, rootMat)
    roots.push({ mesh: m, a, b, total: g.index!.count })
    m.geometry.setDrawRange(0, 0)
    scene.add(m)
  }

  /* ------------------------------------------------ rosette leaves */
  const leafGeo = (L: number, W: number, seed: number) => {
    const rr = rng(seed)
    const lob = 4 + Math.floor(rr() * 2), lam = (L * 0.86) / lob
    const edge = (x: number, ph: number) => {
      const env = W * Math.sin(Math.PI * Math.min(1, (x / L) * 1.05)) ** 0.7 * (x < L * 0.12 ? x / (L * 0.12) : 1)
      if (x > L * 0.86) return env * 0.9
      const phi = ((x / lam + ph) % 1 + 1) % 1
      return env * (0.32 + 0.68 * (1 - phi) ** 0.6) + 0.006 * Math.sin(phi * 60)
    }
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    const M = 220
    for (let i = 1; i <= M; i++) { const x = (i / M) * L; s.lineTo(x, edge(x, 0)) }
    for (let i = M; i >= 0; i--) { const x = (i / M) * L; s.lineTo(x, -edge(x, 0.45)) }
    const g = new THREE.ShapeGeometry(s, 1)
    const pa = g.attributes.position as THREE.BufferAttribute
    const cols: number[] = []
    const base = new THREE.Color(dark ? '#1f4a22' : '#2f6b2c'), rib = new THREE.Color(dark ? '#7a9a6a' : '#cfe3b0'), stalk = new THREE.Color('#7a3d4a'), c = new THREE.Color()
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i), u = x / L
      const up = u * 0.55 - u * u * 0.42 + Math.abs(y) * 0.5 + 0.02 * Math.sin(u * 18 + y * 30)
      pa.setXYZ(i, x, up, y)
      c.copy(base).lerp(rib, Math.exp(-Math.abs(y) / 0.012) * 0.8)
      if (u < 0.18) c.lerp(stalk, (1 - u / 0.18) * 0.6)
      cols.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
    g.computeVertexNormals()
    return g
  }
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })
  const leaves: { m: THREE.Mesh; a: number }[] = []
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(leafGeo(1.5 + r() * 0.7, 0.24 + r() * 0.08, 100 + i), leafMat)
    m.position.set(PX, 0.01, PZ)
    m.rotation.y = (i / 8) * Math.PI * 2 + r() * 0.3
    m.castShadow = true; m.receiveShadow = true
    m.scale.setScalar(0.001)
    scene.add(m)
    leaves.push({ m, a: 0.18 + i * 0.018 })
  }

  /* ------------------------------------------------ scape (flower stalk) */
  const scapeCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(PX, 0, PZ), new THREE.Vector3(PX + 0.06, 1.0, PZ + 0.02), new THREE.Vector3(PX - 0.05, 2.1, PZ), new THREE.Vector3(PX + 0.03, 3.1, PZ + 0.04)])
  const scapeGeo = new THREE.TubeGeometry(scapeCurve, 80, 0.038, 12)
  {
    const cols: number[] = [], c = new THREE.Color(), a = new THREE.Color('#8a4a52'), b = new THREE.Color(dark ? '#5a7a4a' : '#9bbf7c')
    const cnt = scapeGeo.attributes.position.count
    for (let i = 0; i < cnt; i++) { const j = Math.floor(i / 13) / 80; c.copy(a).lerp(b, Math.min(1, j * 3)); cols.push(c.r, c.g, c.b) }
    scapeGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  }
  const scape = new THREE.Mesh(scapeGeo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5 }))
  scape.castShadow = true
  scape.geometry.setDrawRange(0, 0)
  scene.add(scape)

  /* ------------------------------------------------ flower head: receptacle, bracts, ray florets */
  const head = new THREE.Group()
  scene.add(head)
  const recept = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), new THREE.MeshStandardMaterial({ color: '#6b7a3a', roughness: 0.7 }))
  head.add(recept)
  const bractGeo = new THREE.PlaneGeometry(0.035, 0.3, 1, 4); bractGeo.translate(0, 0.15, 0)
  const bractMat = new THREE.MeshStandardMaterial({ color: dark ? '#3a5a2a' : '#577a34', roughness: 0.6, side: THREE.DoubleSide })
  const NB = 16
  const bracts = new THREE.InstancedMesh(bractGeo, bractMat, NB)
  head.add(bracts)
  const NF = q === 0 ? 110 : 170
  const floretGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.012, 0); s.lineTo(0.012, 0); s.lineTo(0.02, 0.26); s.lineTo(0.012, 0.28); s.lineTo(0.004, 0.265); s.lineTo(-0.004, 0.28); s.lineTo(-0.012, 0.268); s.lineTo(-0.02, 0.26); s.closePath(); return new THREE.ShapeGeometry(s, 1) })()
  const florets = new THREE.InstancedMesh(floretGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, side: THREE.DoubleSide, emissive: '#3a2a00', emissiveIntensity: dark ? 0.5 : 0.15 }), NF)
  head.add(florets)
  {
    const c = new THREE.Color()
    for (let k = 0; k < NF; k++) { const rk = Math.sqrt(k / NF); florets.setColorAt(k, c.set(rk < 0.45 ? '#f2a300' : '#ffc61a').offsetHSL(0, 0, (r() - 0.5) * 0.06)) }
  }
  const setFlower = (open: number, show: number, bractOut: number) => {
    const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), e = new THREE.Euler()
    for (let k = 0; k < NF; k++) {
      const rk = Math.sqrt((k + 0.5) / NF), phi = k * 2.39996
      const tilt = lerp(0.12, lerp(0.25, 1.45, rk), open)
      e.set(0, -phi, 0, 'YXZ')
      qt.setFromEuler(e).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt))
      const s = show * lerp(0.55, 1.05, rk)
      m4.compose(new THREE.Vector3(Math.cos(phi) * rk * 0.07, 0.03, Math.sin(phi) * rk * 0.07), qt, new THREE.Vector3(s, s, s))
      florets.setMatrixAt(k, m4)
    }
    florets.instanceMatrix.needsUpdate = true
    for (let k = 0; k < NB; k++) {
      const phi = (k / NB) * Math.PI * 2
      e.set(0, -phi, 0, 'YXZ')
      qt.setFromEuler(e).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lerp(0.15, 2.6, bractOut)))
      m4.compose(new THREE.Vector3(Math.cos(phi) * 0.06, -0.02, Math.sin(phi) * 0.06), qt, new THREE.Vector3(1, k % 2 ? 1 : 0.8, 1))
      bracts.setMatrixAt(k, m4)
    }
    bracts.instanceMatrix.needsUpdate = true
  }

  /* ------------------------------------------------ seeds: achene, beak, pappus (one line buffer) */
  const NS = q === 0 ? 90 : 160, F = q === 0 ? 16 : 24
  const local: number[] = []
  local.push(0, 0.1, 0, 0, 0.42, 0)
  for (let f = 0; f < F; f++) {
    const th = (f / F) * Math.PI * 2 + r() * 0.2, be = 0.95 + r() * 0.25
    const d = new THREE.Vector3(Math.cos(th) * Math.sin(be), Math.cos(be), Math.sin(th) * Math.sin(be))
    const tip = new THREE.Vector3(0, 0.42, 0), mid = tip.clone().addScaledVector(d, 0.065), end = mid.clone().addScaledVector(d.clone().add(new THREE.Vector3(0, 0.35, 0)).normalize(), 0.06)
    local.push(tip.x, tip.y, tip.z, mid.x, mid.y, mid.z, mid.x, mid.y, mid.z, end.x, end.y, end.z)
  }
  const VPS = local.length / 3
  const seedPos = new Float32Array(NS * VPS * 3 + VPS * 3)
  const seedGeo = new THREE.BufferGeometry()
  seedGeo.setAttribute('position', new THREE.BufferAttribute(seedPos, 3))
  const fluff = new THREE.LineSegments(seedGeo, new THREE.LineBasicMaterial({ color: dark ? '#f4f6ff' : '#8e9890', transparent: true, opacity: dark ? 0.85 : 0.75, depthWrite: false }))
  fluff.frustumCulled = false
  scene.add(fluff)
  const achenes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#7a6248', roughness: 0.85 }), NS + 1)
  achenes.frustumCulled = false
  scene.add(achenes)
  const dirs: THREE.Vector3[] = []
  for (let i = 0; dirs.length < NS; i++) {
    const y = 1 - (i / (NS * 1.18)) * 2, rad = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996
    if (y < -0.72) break
    dirs.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad))
  }
  while (dirs.length < NS) dirs.push(new THREE.Vector3(r() - 0.5, r(), r() - 0.5).normalize())
  // each seed leaves at its own moment and rides one steady breeze: up off the head, then sideways
  // across the frame and out at the right edge, in layers nearer and farther, never towards the lens
  const fly = dirs.map(() => ({ t0: 0.7 + r() * 0.14, dur: 0.1 + r() * 0.12, ox: (r() - 0.5) * 2.2, oy: (r() - 0.5) * 1.6, depth: -2.6 + r() * 4.6, side: r() < 0.5 ? -1 : 1, spin: r() * 6, wob: 0.6 + r() * 1.4, path: null as THREE.CatmullRomCurve3 | null }))
  const camR = new THREE.Vector3(), camU = new THREE.Vector3(), camF = new THREE.Vector3()
  const Y = new THREE.Vector3(0, 1, 0), tmpQ = new THREE.Quaternion(), upQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), mtx = new THREE.Matrix4()
  const writeSeed = (j: number, pos: THREE.Vector3, quat: THREE.Quaternion, s: number) => {
    const o = j * VPS * 3
    for (let k = 0; k < VPS; k++) {
      tmpV.set(local[k * 3], local[k * 3 + 1], local[k * 3 + 2]).multiplyScalar(s).applyQuaternion(quat).add(pos)
      seedPos[o + k * 3] = tmpV.x; seedPos[o + k * 3 + 1] = tmpV.y; seedPos[o + k * 3 + 2] = tmpV.z
    }
    tmpV.set(0, 0.06 * s, 0).applyQuaternion(quat).add(pos)
    mtx.compose(tmpV, quat, new THREE.Vector3(0.009 * s, 0.05 * s, 0.009 * s))
    achenes.setMatrixAt(j, mtx)
  }

  /* ------------------------------------------------ annotation anchors */
  const aHead = new THREE.Object3D(), aStem = new THREE.Object3D(), aLeaf = new THREE.Object3D(), aRoot = new THREE.Object3D()
  aRoot.position.set(PX + 0.05, -0.9, ZF)
  aStem.position.copy(scapeCurve.getPointAt(0.5))
  leaves[1].m.add(aLeaf); aLeaf.position.set(1.1, 0.25, 0)
  scene.add(aHead, aStem, aRoot)

  const look = new THREE.Vector3()
  return {
    anchors: [aHead, aStem, aLeaf, aRoot],
    exposure: dark ? 1.1 : 1,
    ao: 0.12,
    bloom: dark ? { strength: 0.38, radius: 0.5, threshold: 0.78 } : undefined,
    update(p, t, _dt, w, h) {
      uTime.value = t
      const portrait = h > w * 1.1
      // camera: low beside the plant, rising with it, closer for the seed head
      const rise = smooth(seg(p, 0.25, 0.7))
      camera.fov = portrait ? 50 : 34
      camera.position.set(portrait ? PX : lerp(0.2, 0.6, rise), lerp(0.9, 2.5, rise), portrait ? 11 : lerp(9.5, 7.6, rise))
      look.set(portrait ? PX : lerp(0.9, 1.1, rise), lerp(0.4, 2.5, rise), 0)
      camera.lookAt(look)
      camera.updateProjectionMatrix()

      // roots, leaves, scape
      for (const rt of roots) rt.mesh.geometry.setDrawRange(0, Math.floor(rt.total * smooth(seg(p, rt.a, rt.b)) / 3) * 3)
      for (const l of leaves) { const k = smooth(seg(p, l.a, l.a + 0.14)); l.m.scale.setScalar(Math.max(0.001, k)); l.m.rotation.z = (1 - k) * 0.9 }
      const grow = smooth(seg(p, 0.3, 0.5))
      scape.geometry.setDrawRange(0, Math.floor((scapeGeo.index!.count * grow) / 6) * 6)
      const tip = scapeCurve.getPointAt(Math.max(0.001, grow))
      head.position.copy(tip)
      head.visible = grow > 0.02
      aHead.position.copy(tip).add(new THREE.Vector3(0.25, 0.25, 0))

      // flower: bud → open yellow → closed → seed head
      const bloom = seg(p, 0.46, 0.54), close = seg(p, 0.58, 0.64), seeds = smooth(seg(p, 0.64, 0.76))
      const open = bloom * (1 - close)
      const showF = grow > 0.05 ? 1 - seg(p, 0.62, 0.66) : 0
      setFlower(open, showF * lerp(0.6, 1, bloom), Math.max(open, seeds) * 0.9)
      recept.scale.setScalar(lerp(1, 0.75, seeds))

      // the seed that falls at the start
      const fall = seg(p, 0, 0.11)
      const fp = new THREE.Vector3(PX + Math.sin(fall * 5) * 0.5 * (1 - fall), lerp(4.5, 0.02, smooth(fall)), PZ)
      tmpQ.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(fall * 7) * 0.3 * (1 - fall))
      writeSeed(NS, fp, tmpQ, fall < 1 ? 1 : 0)

      for (let j = 0; j < NS; j++) {
        const d = dirs[j], f = fly[j]
        tmpQ.setFromUnitVectors(Y, d)
        const away = clamp01((p - f.t0) / f.dur)
        if (away <= 0) f.path = null
        if (away <= 0) {
          writeSeed(j, tip, tmpQ, seeds * (0.92 + (j % 5) * 0.02))
        } else if (away < 1) {
          // detached: a parachute. The pappus stays up, leaning a little into the wind, the seed
          // turns slowly about its stalk and sways; the breeze carries it across the screen to the right
          // (depth > 0 is nearer the viewer, at most ~2.6 of the ~7.6 between camera and head)
          if (!f.path) {
            camera.matrixWorld.extractBasis(camR, camU, camF); camF.negate()
            camR.y = 0; camR.normalize(); camF.y = 0; camF.normalize()
            const start = tip.clone().addScaledVector(d, 0.3)
            const at = (side: number, up: number, near: number) => start.clone().addScaledVector(camR, side).addScaledVector(Y, up).addScaledVector(camF, -near)
            f.path = new THREE.CatmullRomCurve3([
              start,
              at(0.4 + f.ox * 0.15, 0.25 + f.oy * 0.12, f.depth * 0.15),
              at(2.6 + f.ox * 0.6, 0.35 + f.oy * 0.7, f.depth * 0.6),
              at(5.8 + f.ox, 0.45 + f.oy * 1.2, f.depth),
              at(10.5 + f.ox * 1.5, 0.7 + f.oy * 1.6, f.depth * 1.05),
            ], false, 'centripetal')
          }
          const u = Math.pow(away, 1.12)
          f.path.getPointAt(u, tmpV)
          tmpV.x += Math.sin(t * f.wob + f.spin) * 0.08
          tmpV.y += Math.sin(t * f.wob * 1.3 + f.spin) * 0.05
          // orientation: from its place on the head to upright, then a lean into the wind and a slow spin
          upQ.setFromEuler(new THREE.Euler(Math.sin(t * f.wob + f.spin) * 0.18, f.spin + t * 0.7, -0.22 + Math.cos(t * f.wob) * 0.1, 'YXZ'))
          tmpQ.slerp(upQ, Math.min(1, away * 4))
          writeSeed(j, tmpV.clone(), tmpQ, 1)
        } else {
          writeSeed(j, tip, tmpQ, 0)
        }
      }
      seedGeo.attributes.position.needsUpdate = true
      achenes.instanceMatrix.needsUpdate = true
    },
  }
}
