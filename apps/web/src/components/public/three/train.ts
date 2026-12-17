/**
 * Train scene (v0.1.19), modelled on a real Vietnamese diesel passenger train rather than an
 * electric unit: a double-cab diesel-electric locomotive in the style of the D19E class (box body
 * about 17 m long, 2.9 m wide, 3.9 m high, Co'Co' bogies with 1 m wheels on metre gauge) hauling
 * four passenger coaches. Checked part by part against reference photos:
 * - cab ends: raked two-pane windscreen with rubber surrounds and wipers, a roof headlamp plus two
 *   lower lamps and marker lights, buffer beam, snowplough pilot, central knuckle coupler with
 *   air hoses, corner grab rails and steps;
 * - body: cab doors with windows, grab rails and stirrup steps, cab side windows, engine-room
 *   louvre panels, panel seams, roof radiator fans (spinning under their grilles), exhaust stack,
 *   horns, cab air-conditioning, fuel tank with straps and air reservoirs on the underframe;
 * - bogies: three axles each, side frames, axle boxes, coil springs, traction motors, brake
 *   blocks, sandboxes; coaches ride two-axle bogies;
 * - coaches: rounded windows, vestibule doors with steps and grab rails, rain gutters, roof vents
 *   and AC units, underframe tanks, rubber gangways, tail lamps on the last one.
 * Track: metre gauge, concrete sleepers with fastenings, ballast; wooden telegraph poles with
 * crossarms, insulators and sagging wires (no overhead electric line). The livery is a generic
 * red, white and blue: no real operator branding or lettering.
 */
import * as THREE from 'three'
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Builder, bake, clamp01, flatFrames, lerp, rng, roundedBox, seg, sweep } from './engine'
import { concrete, gravel, meadow } from './tex'

const GAUGE = 1.0
const LOCO = 17.6, COACH = 20, GAP = 1.1, N = 5

export const buildTrain: Builder = ({ scene, camera, bg, dark, mobile, q }) => {
  const r = rng(42)
  scene.fog = new THREE.FogExp2(bg, dark ? 0.0062 : 0.0048)
  scene.environmentIntensity = dark ? 0.22 : 0.85

  /* ------------------------------------------------ lights */
  const hemi = new THREE.HemisphereLight(dark ? '#3a4a66' : '#dfe9f5', dark ? '#141210' : '#6b5a44', dark ? 0.35 : 1.1)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight(dark ? '#9fb4ff' : '#fff1dc', dark ? 0.7 : 3.2)
  sun.position.set(60, 80, 40)
  sun.target.position.set(-10, 0, -40)
  sun.castShadow = true
  sun.shadow.mapSize.set(q === 2 ? 2048 : 1024, q === 2 ? 2048 : 1024)
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 260 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.04
  scene.add(sun, sun.target)

  /* ------------------------------------------------ the line: from far top left to past the camera */
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-260, 0, -420), new THREE.Vector3(-170, 0, -300), new THREE.Vector3(-95, 0, -190), new THREE.Vector3(-42, 0, -100),
    new THREE.Vector3(-10, 0, -42), new THREE.Vector3(6, 0, -8), new THREE.Vector3(14, 0, 22), new THREE.Vector3(20, 0, 80), new THREE.Vector3(26, 0, 200),
  ], false, 'centripetal')
  const LEN = curve.getLength()
  const frames = flatFrames(curve, Math.round(LEN / 0.6))

  /* ------------------------------------------------ materials */
  const steel = new THREE.MeshStandardMaterial({ color: '#8d9297', metalness: 0.92, roughness: 0.42 })
  const shine = new THREE.MeshStandardMaterial({ color: '#d7dbde', metalness: 1, roughness: 0.16 })
  const g = gravel(512)
  g.map.repeat.set(0.45, 0.45); g.bump.repeat.set(0.45, 0.45)
  const ballastMat = new THREE.MeshStandardMaterial({ map: g.map, bumpMap: g.bump, bumpScale: 2.2, roughness: 0.95, color: dark ? '#8a8a8a' : '#ffffff' })
  const cc = concrete(256)
  const sleeperMat = new THREE.MeshStandardMaterial({ map: cc.map, bumpMap: cc.bump, bumpScale: 0.8, roughness: 0.88, color: '#d6d3cc' })
  const clipMat = new THREE.MeshStandardMaterial({ color: '#2b2f33', metalness: 0.6, roughness: 0.5 })

  /** Paint bands keyed on height (v = y), so a red skirt and a blue line wrap the sides and the cab front alike. */
  const bands = (stops: [number, number, string][], base: string) => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 1024
    const x = c.getContext('2d')!
    const Y = (y: number) => (1 - y / 4.2) * 1024
    x.fillStyle = base; x.fillRect(0, 0, 4, 1024)
    for (const [a, b, col] of stops) { x.fillStyle = col; x.fillRect(0, Y(b), 4, Y(a) - Y(b)) }
    const gr = x.createLinearGradient(0, Y(2.3), 0, Y(0.9))
    gr.addColorStop(0, 'rgba(48,36,24,0)'); gr.addColorStop(1, 'rgba(48,36,24,0.2)')
    x.fillStyle = gr; x.fillRect(0, Y(2.3), 4, Y(0.9) - Y(2.3))
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(1, 1 / 4.2); t.anisotropy = 4
    return t
  }
  const WHITE = dark ? '#cfd3d1' : '#eef0ec', RED = '#b8262b', BLUE = '#1d3c86', ROOF = dark ? '#5d6266' : '#9aa0a4'
  const locoBands = bands([[0, 1.95, RED], [2.02, 2.13, BLUE], [3.86, 4.2, ROOF]], WHITE)
  const coachBands = bands([[0, 1.18, '#2c2f33'], [1.18, 1.44, BLUE], [1.5, 1.58, RED], [3.12, 3.18, BLUE], [3.62, 4.2, ROOF]], WHITE)
  const locoPaint = new THREE.MeshPhysicalMaterial({ map: locoBands, metalness: 0.25, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.16 })
  const coachPaint = new THREE.MeshPhysicalMaterial({ map: coachBands, metalness: 0.25, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.18 })
  const white = new THREE.MeshPhysicalMaterial({ color: WHITE, metalness: 0.25, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.16 })
  const red = new THREE.MeshPhysicalMaterial({ color: RED, metalness: 0.25, roughness: 0.4, clearcoat: 0.6 })
  const blue = new THREE.MeshPhysicalMaterial({ color: BLUE, metalness: 0.25, roughness: 0.4, clearcoat: 0.6 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0b1217', metalness: 0.2, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, emissive: dark ? '#ffcf8a' : '#000000', emissiveIntensity: dark ? 0.32 : 0 })
  const cabGlass = new THREE.MeshPhysicalMaterial({ color: '#0a1014', metalness: 0.3, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02 })
  const seal = new THREE.MeshStandardMaterial({ color: '#15181a', roughness: 0.8 })
  const under = new THREE.MeshStandardMaterial({ color: '#2a2d30', metalness: 0.45, roughness: 0.62 })
  const pilotMat = new THREE.MeshStandardMaterial({ color: '#34383c', metalness: 0.5, roughness: 0.55 })
  const bogieMat = new THREE.MeshStandardMaterial({ color: '#303336', metalness: 0.55, roughness: 0.58 })
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#7b8187', metalness: 1, roughness: 0.32 })
  const springMat = new THREE.MeshStandardMaterial({ color: '#a8331d', metalness: 0.4, roughness: 0.5 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#c9ced2', metalness: 1, roughness: 0.22 })
  const yellow = new THREE.MeshStandardMaterial({ color: '#e0b21c', roughness: 0.5 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#141516', roughness: 0.92 })
  const louvreTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256
    const x = c.getContext('2d')!
    for (let y = 0; y < 256; y += 10) {
      const gr = x.createLinearGradient(0, y, 0, y + 10)
      gr.addColorStop(0, '#f4f4f2'); gr.addColorStop(0.55, '#b9bcbd'); gr.addColorStop(0.7, '#2a2c2e'); gr.addColorStop(1, '#55585a')
      x.fillStyle = gr; x.fillRect(0, y, 64, 10)
    }
    x.strokeStyle = '#3a3d40'; x.lineWidth = 4; x.strokeRect(0, 0, 64, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    return t
  })()
  const louvre = new THREE.MeshStandardMaterial({ map: louvreTex, bumpMap: louvreTex, bumpScale: 1.4, color: WHITE, metalness: 0.3, roughness: 0.5 })
  const headLamp = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4d6', emissiveIntensity: dark ? 6 : 2.2 })
  const markLamp = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff8e8', emissiveIntensity: dark ? 3 : 1.2 })
  const lampOff = new THREE.MeshStandardMaterial({ color: '#9aa3a8', metalness: 0.6, roughness: 0.15 })
  const tailLamp = new THREE.MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: dark ? 5 : 1.6 })
  const poleWood = new THREE.MeshStandardMaterial({ color: dark ? '#3b3026' : '#5d4a37', roughness: 0.95 })
  const porcelain = new THREE.MeshStandardMaterial({ color: '#e9ece6', roughness: 0.25 })

  /* ------------------------------------------------ ground */
  const grass = meadow(512, 5, dark)
  grass.repeat.set(70, 70)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(-80, -0.74, -150)
  ground.receiveShadow = true
  scene.add(ground)

  /* ------------------------------------------------ track (metre gauge) */
  const ballast = new THREE.Mesh(sweep([new THREE.Vector2(-3.0, -0.76), new THREE.Vector2(-2.4, -0.5), new THREE.Vector2(-1.45, -0.2), new THREE.Vector2(1.45, -0.2), new THREE.Vector2(2.4, -0.5), new THREE.Vector2(3.0, -0.76)], frames), ballastMat)
  ballast.receiveShadow = true
  scene.add(ballast)

  const railProfile = [[-0.062, -0.152], [0.062, -0.152], [0.062, -0.14], [0.011, -0.124], [0.008, -0.045], [0.031, -0.032], [0.031, -0.006], [0.024, 0], [-0.024, 0], [-0.031, -0.006], [-0.031, -0.032], [-0.008, -0.045], [-0.011, -0.124], [-0.062, -0.14]]
  for (const sgn of [-1, 1]) {
    const off = (sgn * GAUGE) / 2
    const rail = new THREE.Mesh(sweep(railProfile.map(([x, y]) => new THREE.Vector2(x + off, y)), frames, 1, true), steel)
    rail.castShadow = true; rail.receiveShadow = true
    const top = new THREE.Mesh(sweep([new THREE.Vector2(off - 0.022, 0.001), new THREE.Vector2(off + 0.022, 0.001)], frames), shine)
    scene.add(rail, top)
  }

  const sleeperGeo = new THREE.BoxGeometry(0.24, 0.19, 1.95)
  const clipGeo = new THREE.BoxGeometry(0.15, 0.06, 0.1)
  const nS = Math.floor(LEN / 0.62)
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, nS)
  const clips = new THREE.InstancedMesh(clipGeo, clipMat, nS * 4)
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3()
  const yaw = (t: THREE.Vector3) => Math.atan2(-t.z, t.x)
  for (let i = 0; i < nS; i++) {
    const u = (i + 0.5) / nS
    const p = curve.getPointAt(u), t = curve.getTangentAt(u)
    qt.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw(t) + (r() - 0.5) * 0.02)
    m4.compose(pv.set(p.x, -0.27, p.z), qt, sc)
    sleepers.setMatrixAt(i, m4)
    const side = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0)).normalize()
    let k = 0
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const o = (a * GAUGE) / 2 + b * 0.09
      m4.compose(pv.set(p.x + side.x * o, -0.15, p.z + side.z * o), qt, sc)
      clips.setMatrixAt(i * 4 + k++, m4)
    }
  }
  sleepers.receiveShadow = true; sleepers.castShadow = true
  scene.add(sleepers, clips)

  /* ------------------------------------------------ telegraph line on wooden poles (no electric catenary: this is a diesel line) */
  {
    const SP = 46, OFF = -4.6
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 8.2, 10)
    const armGeo = new THREE.BoxGeometry(0.12, 0.12, 1.9)
    const insGeo = new THREE.CylinderGeometry(0.045, 0.06, 0.16, 10)
    const wires = [[-0.8, 7.2], [-0.28, 7.2], [0.28, 7.2], [0.8, 7.2], [-0.5, 6.6], [0.5, 6.6]]
    const pts: THREE.Vector3[][] = wires.map(() => [])
    const poles = new THREE.Group()
    for (let s = 6; s < LEN - 6; s += SP) {
      const u = s / LEN, p = curve.getPointAt(u), t = curve.getTangentAt(u)
      const side = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0)).normalize()
      const base = p.clone().addScaledVector(side, OFF)
      const lean = (r() - 0.5) * 0.03
      const pole = new THREE.Mesh(poleGeo, poleWood); pole.position.set(base.x, 3.36, base.z); pole.rotation.set(lean, 0, lean); poles.add(pole)
      for (const y of [7.1, 6.5]) {
        const arm = new THREE.Mesh(armGeo, poleWood); arm.position.set(base.x, y, base.z); arm.rotation.y = yaw(t); arm.scale.z = y > 7 ? 1 : 0.62; poles.add(arm)
      }
      for (const [o, y] of wires) {
        const ins = new THREE.Mesh(insGeo, porcelain); ins.position.copy(base).addScaledVector(side, o).setY(y + 0.08); poles.add(ins)
      }
    }
    poles.traverse((o) => { o.castShadow = true })
    scene.add(poles)
    for (let s = 6; s <= LEN - 6 - SP; s += 1.6) {
      const u = s / LEN, p = curve.getPointAt(u), t = curve.getTangentAt(u)
      const side = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0)).normalize()
      const f = ((s - 6) % SP) / SP, sag = 4 * f * (1 - f) * 0.42
      wires.forEach(([o, y], k) => pts[k].push(p.clone().addScaledVector(side, OFF + o).setY(y + 0.15 - sag)))
    }
    const wireMat = new THREE.LineBasicMaterial({ color: dark ? '#5d636a' : '#34383c', transparent: true, opacity: 0.85 })
    for (const line of pts) scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), wireMat))
  }

  /* ------------------------------------------------ trees and bushes for depth */
  {
    const nT = q === 0 ? 160 : 420
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6), new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 1 }), nT)
    // crowns are clusters of leafy clumps (each clump bumpy at two scales, turned at random), lit
    // lighter on top and darker underneath, so trees read as foliage rather than single blobs
    const lump = mergeVertices(new THREE.IcosahedronGeometry(1, q === 0 ? 3 : 4).deleteAttribute('normal').deleteAttribute('uv'))
    { const pa = lump.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const k = 1 + 0.16 * Math.sin(v.x * 5.1 + v.y * 3.3) * Math.cos(v.z * 4.7 - v.y * 2.1) + 0.08 * Math.sin(v.x * 13 + v.z * 11) + 0.045 * Math.sin(v.x * 29 + v.y * 23) * Math.cos(v.z * 31 - v.x * 7) + 0.03 * Math.sin(v.y * 47 + v.z * 41); v.multiplyScalar(k); pa.setXYZ(i, v.x, v.y, v.z) } lump.computeVertexNormals() }
    const CL = 5
    const crown = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }), nT * CL)
    const pts = Array.from({ length: 90 }, (_, i) => curve.getPointAt(i / 89))
    const col = new THREE.Color(), eu = new THREE.Euler()
    let placed = 0
    for (let tries = 0; placed < nT && tries < nT * 8; tries++) {
      const x = -380 + r() * 520, z = -520 + r() * 540
      const near = pts.reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z)), 1e9)
      if (near < 13 || Math.hypot(x - 2, z - 10) < 30) continue
      const h = 4 + r() * 7
      m4.compose(pv.set(x, -0.74 + h * 0.3, z), qt.identity(), new THREE.Vector3(1, h * 0.6, 1)); trunk.setMatrixAt(placed, m4)
      const gk = dark ? 0.45 : 1, hue = r() * 0.06
      for (let k = 0; k < CL; k++) {
        const top = k === 0, a = r() * Math.PI * 2, rad = top ? 0 : h * 0.17
        const s = h * (top ? 0.3 : 0.2 + r() * 0.06)
        const y = -0.74 + h * (top ? 0.8 : 0.58 + r() * 0.16)
        qt.setFromEuler(eu.set(r() * 6, r() * 6, r() * 6))
        m4.compose(pv.set(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad), qt, new THREE.Vector3(s, s * (0.9 + r() * 0.25), s))
        crown.setMatrixAt(placed * CL + k, m4)
        const lit = top ? 1.12 : 0.82 + r() * 0.12
        crown.setColorAt(placed * CL + k, col.setRGB((0.12 + hue + r() * 0.04) * gk * lit, (0.21 + r() * 0.06) * gk * lit, (0.09 + r() * 0.03) * gk * lit))
      }
      placed++
    }
    trunk.count = placed; crown.count = placed * CL
    crown.castShadow = true
    scene.add(trunk, crown)
  }

  /* ------------------------------------------------ the train: helpers */
  /** UVs with v = height everywhere (caps and walls), so the paint bands follow the body around corners. */
  const bandUV = {
    generateTopUV: (_g: unknown, v: number[], a: number, b: number, c: number) => [a, b, c].map((i) => new THREE.Vector2(v[i * 3], v[i * 3 + 1])),
    generateSideWallUV: (_g: unknown, v: number[], a: number, b: number, c: number, d: number) => [a, b, c, d].map((i) => new THREE.Vector2(v[i * 3 + 2], v[i * 3 + 1])),
  } as unknown as THREE.UVGenerator
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o
  }
  const rbox = (w: number, h: number, d: number, rad: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
    const o = new THREE.Mesh(roundedBox(w, h, d, rad, 2), m); o.position.set(x, y, z); parent.add(o); return o
  }
  const rod = (a: THREE.Vector3, b: THREE.Vector3, rad: number, m: THREE.Material, parent: THREE.Object3D) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 1, 8), m)
    c.position.copy(a).add(b).multiplyScalar(0.5); c.scale.y = a.distanceTo(b)
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); parent.add(c); return c
  }
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  /** Orient o so its +z is the face normal n and its +y runs up the face along d. */
  const orient = (o: THREE.Object3D, d: THREE.Vector3, n: THREE.Vector3) => {
    const X = new THREE.Vector3().crossVectors(d, n).normalize()
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, d, n))
  }

  const wheelGeo = (R: number) => {
    const pts = [[0, -0.07], [R * 0.3, -0.07], [R * 0.32, -0.04], [R * 0.86, -0.035], [R - 0.03, -0.07], [R, -0.06], [R, 0.035], [R + 0.032, 0.048], [R + 0.032, 0.07], [0, 0.07]].map(([a, b]) => new THREE.Vector2(a, b))
    const gg = new THREE.LatheGeometry(pts, 32); gg.rotateX(Math.PI / 2); return gg
  }
  const locoWheel = wheelGeo(0.5), coachWheel = wheelGeo(0.42)
  const axleGeo = new THREE.CylinderGeometry(0.075, 0.075, 1.3, 12); axleGeo.rotateX(Math.PI / 2)
  const hubGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.18, 14); hubGeo.rotateX(Math.PI / 2)
  const springGeo = (() => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2 * 5.5; pts.push(V(Math.cos(a) * 0.09, (i / 120) * 0.26, Math.sin(a) * 0.09)) } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.017, 6) })()
  const motorGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.7, 18); motorGeo.rotateX(Math.PI / 2)
  const wheelsAll: { o: THREE.Object3D; R: number }[] = []
  const fans: THREE.Object3D[] = []

  /** Co'Co' locomotive bogie (three axles) or a two-axle coach bogie. */
  const bogie = (parent: THREE.Object3D, x: number, loco: boolean) => {
    const b = new THREE.Group(); b.position.x = x; parent.add(b)
    const R = loco ? 0.5 : 0.42
    const axles = loco ? [-1.85, 0, 1.85] : [-1.2, 1.2]
    const fl = loco ? 5.0 : 3.3, fy = loco ? 0.98 : 0.78
    for (const s of [-1, 1]) {
      const zf = s * (loco ? 0.86 : 0.8)
      box(fl, loco ? 0.26 : 0.22, 0.16, bogieMat, 0, fy, zf, b)
      box(fl - 0.4, 0.06, 0.2, bogieMat, 0, fy - (loco ? 0.15 : 0.13), zf, b)
      for (const ax of axles) {
        box(0.34, 0.3, 0.24, bogieMat, ax, R, s * 0.72, b)
        box(0.42, 0.04, 0.28, bogieMat, ax, R + 0.17, s * 0.72, b)
        for (const e of loco ? [-0.2, 0.2] : [0]) { const sp = new THREE.Mesh(springGeo, springMat); sp.position.set(ax + e, R + 0.19, s * 0.74); sp.scale.y = (fy - 0.12 - (R + 0.19)) / 0.26; b.add(sp) }
        // brake blocks either side of the tread
        for (const e of [-1, 1]) box(0.1, 0.28, 0.12, under, ax + e * (R + 0.05), R, s * (GAUGE / 2 + 0.02), b)
        rod(V(ax - R - 0.05, R + 0.12, s * (GAUGE / 2 + 0.02)), V(ax - 0.3, fy - 0.1, s * 0.84), 0.025, bogieMat, b)
      }
      if (loco) for (const e of [-1, 1]) {
        rbox(0.34, 0.4, 0.3, 0.04, bogieMat, e * (fl / 2 - 0.1), fy - 0.1, s * 0.92, b) // sandbox
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 12), under); cyl.rotation.z = Math.PI / 2; cyl.position.set(e * 0.92, fy - 0.06, s * 0.95); b.add(cyl) // brake cylinder
      } else {
        rod(V(-0.9, fy + 0.02, s * 0.95), V(0.9, fy - 0.1, s * 0.95), 0.04, under, b) // yaw damper
      }
    }
    for (const e of loco ? [-fl / 2 + 0.05, -0.95, 0.95, fl / 2 - 0.05] : [-0.6, 0.6]) box(0.2, 0.22, 1.62, bogieMat, e, fy, 0, b)
    box(0.6, 0.24, 1.9, bogieMat, 0, fy + 0.12, 0, b) // bolster
    if (loco) for (const ax of axles) { const mo = new THREE.Mesh(motorGeo, under); mo.position.set(ax + (ax > 0.1 ? -0.62 : 0.62), R + 0.06, 0); b.add(mo) }
    for (const ax of axles) {
      const axle = new THREE.Group(); axle.position.set(ax, R, 0); axle.userData.dyn = true; b.add(axle)
      axle.add(new THREE.Mesh(axleGeo, wheelMat))
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(loco ? locoWheel : coachWheel, wheelMat); w.position.z = s * (GAUGE / 2 + 0.02); if (s > 0) w.rotation.y = Math.PI; w.castShadow = true; axle.add(w)
        const hub = new THREE.Mesh(hubGeo, wheelMat); hub.position.z = s * (GAUGE / 2 + 0.08); axle.add(hub)
        // a short rod on the wheel face so the turning reads at speed
        const mark = new THREE.Mesh(new THREE.BoxGeometry(R * 0.7, 0.05, 0.01), under); mark.position.set(R * 0.45, 0, s * (GAUGE / 2 + 0.095)); axle.add(mark)
      }
      wheelsAll.push({ o: axle, R })
    }
  }

  /* ------------------------------------------------ the locomotive body */
  const BV = 0.07, HW = 1.45
  const locoGeo = (() => {
    const s = new THREE.Shape()
    s.moveTo(-8.08, 1.3); s.lineTo(8.08, 1.3); s.lineTo(8.08, 2.32); s.lineTo(7.98, 2.5); s.lineTo(7.5, 3.5)
    s.quadraticCurveTo(7.4, 3.84, 7.0, 3.85); s.lineTo(-7.0, 3.85); s.quadraticCurveTo(-7.4, 3.84, -7.5, 3.5)
    s.lineTo(-7.98, 2.5); s.lineTo(-8.08, 2.32)
    const gg = new THREE.ExtrudeGeometry(s, { depth: 2 * HW - 2 * BV, bevelEnabled: true, bevelSize: BV, bevelThickness: BV, bevelSegments: 5, curveSegments: 10, UVGenerator: bandUV })
    gg.translate(0, 0, -(HW - BV))
    return toCreasedNormals(gg, 0.38)
  })()
  const paneGeo = (() => { const s = new THREE.Shape(); const w = 0.55, h = 0.46, rr = 0.07; s.moveTo(-w + rr, -h); s.lineTo(w - rr, -h); s.quadraticCurveTo(w, -h, w, -h + rr); s.lineTo(w, h - rr); s.quadraticCurveTo(w, h, w - rr, h); s.lineTo(-w + rr, h); s.quadraticCurveTo(-w, h, -w, h - rr); s.lineTo(-w, -h + rr); s.quadraticCurveTo(-w, -h, -w + rr, -h); return new THREE.ShapeGeometry(s, 6) })()

  /** Everything at one cab end, built for the end at +x (the far end is the same group turned round). */
  const cabEnd = (lead: boolean) => {
    const e = new THREE.Group()
    const XF = 8.08 + BV // the lower front face
    // windscreen: two raked panes with rubber surrounds and wipers
    const d = V(-0.48, 1, 0).normalize(), n = V(1, 0.48, 0).normalize()
    const face = new THREE.Group(); orient(face, d, n)
    face.position.set((7.98 + 7.5) / 2, 3.0, 0).addScaledVector(n, BV + 0.004); e.add(face)
    for (const sz of [-1, 1]) {
      const sealM = new THREE.Mesh(paneGeo, seal); sealM.scale.set(1.08, 1.1, 1); sealM.position.set(sz * 0.62, 0, 0); face.add(sealM)
      const pane = new THREE.Mesh(paneGeo, cabGlass); pane.position.set(sz * 0.62, 0, 0.004); face.add(pane)
      const wp = new THREE.Group(); wp.position.set(sz * 0.62 + 0.25, -0.44, 0.02); wp.rotation.z = 0.55; face.add(wp)
      box(0.018, 0.68, 0.012, rubber, 0, 0.34, 0, wp); box(0.03, 0.5, 0.02, under, -0.03, 0.3, 0.008, wp)
    }
    box(0.08, 0.04, 2.6, seal, 7.99 + BV, 2.5, 0, e) // rain strip over the nose shelf
    // roof headlamp housing with lens, horns, cab air-conditioner, antenna
    rbox(0.42, 0.28, 0.6, 0.06, white, 7.15, 3.98, 0, e)
    const big = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), lead ? headLamp : lampOff); big.rotation.y = Math.PI / 2; big.position.set(7.362, 3.98, 0); e.add(big)
    const ringG = new THREE.TorusGeometry(0.14, 0.022, 8, 24); ringG.rotateY(Math.PI / 2)
    { const rg = new THREE.Mesh(ringG, chrome); rg.position.set(7.362, 3.98, 0); e.add(rg) }
    for (const sz of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.085, 0.36, 12, 1, true), chrome); horn.rotation.z = -Math.PI / 2; horn.position.set(6.65, 4.04, sz * 0.42); e.add(horn)
      box(0.1, 0.08, 0.08, under, 6.45, 3.97, sz * 0.42, e)
    }
    rbox(1.3, 0.28, 1.55, 0.08, white, 5.9, 4.05, 0, e)
    for (let k = -2; k <= 2; k++) box(0.04, 0.02, 1.3, seal, 5.9 + k * 0.22, 4.2, 0, e)
    rod(V(5.1, 3.92, 0.9), V(5.1, 4.45, 0.9), 0.012, under, e)
    // lower front: lamps with chrome rings, marker lights, grab rails, a horizontal handrail
    const lampRing = new THREE.TorusGeometry(0.15, 0.025, 8, 24); lampRing.rotateY(Math.PI / 2)
    for (const sz of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), lead ? headLamp : lampOff); l.rotation.y = Math.PI / 2; l.position.set(XF + 0.004, 2.0, sz * 0.92); e.add(l)
      const rg = new THREE.Mesh(lampRing, chrome); rg.position.set(XF + 0.01, 2.0, sz * 0.92); e.add(rg)
      const mk = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), lead ? markLamp : lampOff); mk.rotation.y = Math.PI / 2; mk.position.set(XF + 0.004, 2.0, sz * 1.22); e.add(mk)
      rod(V(XF + 0.1, 1.42, sz * 1.34), V(XF + 0.1, 2.25, sz * 1.34), 0.022, chrome, e)
      for (const y of [1.48, 2.2]) rod(V(XF, y, sz * 1.34), V(XF + 0.1, y, sz * 1.34), 0.016, chrome, e)
    }
    rod(V(XF + 0.09, 1.55, -0.55), V(XF + 0.09, 1.55, 0.55), 0.02, chrome, e)
    // buffer beam, snowplough pilot, knuckle coupler and air hoses, corner steps
    box(0.24, 0.48, 2.84, red, 8.27, 1.04, 0, e)
    for (let k = -3; k <= 3; k++) box(0.012, 0.42, 0.2, yellow, 8.395, 1.04, k * 0.38, e)
    const plough = (() => { const s = new THREE.Shape(); s.moveTo(8.04, 0.82); s.lineTo(8.36, 0.82); s.lineTo(8.56, 0.18); s.lineTo(8.04, 0.18); const gg = new THREE.ExtrudeGeometry(s, { depth: 2.5, bevelEnabled: false }); gg.translate(0, 0, -1.25); return gg })()
    e.add(new THREE.Mesh(plough, pilotMat))
    for (let k = -4; k <= 4; k++) box(0.02, 0.6, 0.03, under, 8.47, 0.5, k * 0.28, e).rotation.z = 0.3
    box(0.5, 0.16, 0.2, under, 8.6, 1.0, 0, e)
    box(0.26, 0.32, 0.36, under, 8.82, 1.0, 0, e)
    box(0.12, 0.26, 0.14, under, 8.9, 1.0, 0.15, e)
    for (const sz of [-1, 1]) {
      rod(V(8.42, 1.0, sz * 0.38), V(8.62, 0.62, sz * 0.44), 0.035, rubber, e)
      box(0.08, 0.1, 0.06, yellow, 8.42, 1.0, sz * 0.38, e)
      for (const y of [0.42, 0.75]) box(0.34, 0.035, 0.26, under, 8.0, y, sz * 1.32, e)
      box(0.03, 0.62, 0.03, under, 7.86, 0.72, sz * 1.32, e); box(0.03, 0.62, 0.03, under, 8.14, 0.72, sz * 1.32, e)
    }
    // per side: cab door with window, handle, grab rails and stirrup steps; cab side window
    for (const s of [-1, 1]) {
      const z = s * (HW + 0.004)
      for (const [x, h] of [[5.95, 1.92], [6.65, 1.92]] as const) box(0.025, h, 0.012, seal, x, 2.34, z, e)
      box(0.72, 0.025, 0.012, seal, 6.3, 3.3, z, e); box(0.72, 0.025, 0.012, seal, 6.3, 1.38, z, e)
      box(0.42, 0.5, 0.012, cabGlass, 6.3, 2.95, z + s * 0.002, e)
      box(0.1, 0.03, 0.03, chrome, 6.55, 2.3, z + s * 0.02, e)
      box(0.66, 0.6, 0.012, seal, 7.12, 3.0, z, e); box(0.6, 0.54, 0.012, cabGlass, 7.12, 3.0, z + s * 0.002, e)
      for (const x of [5.86, 6.74]) rod(V(x, 1.5, s * (HW + 0.07)), V(x, 3.1, s * (HW + 0.07)), 0.02, chrome, e)
      for (const y of [0.48, 0.82]) box(0.52, 0.035, 0.24, under, 6.3, y, s * 1.36, e)
      for (const x of [6.05, 6.55]) box(0.03, 0.72, 0.03, under, x, 0.78, s * 1.36, e)
    }
    return e
  }

  const buildLoco = () => {
    const g = new THREE.Group()
    const body = new THREE.Mesh(locoGeo, locoPaint); g.add(body)
    const front = cabEnd(true); g.add(front)
    const rear = cabEnd(false); rear.rotation.y = Math.PI; g.add(rear)
    // engine room: louvre panels and seams on both sides, panel lines through the red skirt
    const lv = new THREE.PlaneGeometry(1.14, 0.98)
    for (const s of [-1, 1]) {
      const z = s * (HW + 0.004)
      for (let k = 0; k < 8; k++) {
        const x = -4.55 + k * 1.3
        const p = new THREE.Mesh(lv, louvre); p.position.set(x, 2.98, z); p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p)
        box(0.012, 2.4, 0.01, seal, x - 0.65, 2.48, z, g)
      }
      box(0.012, 2.4, 0.01, seal, -4.55 + 8 * 1.3 - 0.65, 2.48, z, g)
      box(10.4, 0.02, 0.01, seal, -0.0, 3.5, z, g)
      for (const x of [-5.4, 5.4]) box(0.012, 0.62, 0.01, seal, x, 1.62, z, g)
      // a grab rail along the walkway edge and the builder's plate boss
      rod(V(-5.2, 1.86, s * (HW + 0.06)), V(5.2, 1.86, s * (HW + 0.06)), 0.016, chrome, g)
      rbox(0.5, 0.26, 0.03, 0.03, chrome, 0, 2.38, s * (HW + 0.01), g)
    }
    // roof: radiator housing with two spinning fans under grilles, exhaust stack, hatches
    const RY = 3.85 + BV
    rbox(3.4, 0.2, 2.5, 0.06, white, -3.9, RY + 0.06, 0, g)
    for (const fx of [-4.7, -3.1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 32), under); rim.rotation.x = Math.PI / 2; rim.position.set(fx, RY + 0.18, 0); g.add(rim)
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 32), seal); well.position.set(fx, RY + 0.12, 0); g.add(well)
      const fan = new THREE.Group(); fan.position.set(fx, RY + 0.15, 0); fan.userData.dyn = true; g.add(fan); fans.push(fan)
      for (let k = 0; k < 6; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.012, 0.13), under); bl.position.set(Math.cos((k * Math.PI) / 3) * 0.28, 0, Math.sin((k * Math.PI) / 3) * 0.28); bl.rotation.set(0.35, -(k * Math.PI) / 3, 0); fan.add(bl) }
      for (let k = 0; k < 8; k++) { const sp = box(1.16, 0.018, 0.018, chrome, fx, RY + 0.2, 0, g); sp.rotation.y = (k * Math.PI) / 8 }
      for (const rr of [0.22, 0.42]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.01, 4, 28), chrome); t.rotation.x = Math.PI / 2; t.position.set(fx, RY + 0.2, 0); g.add(t) }
    }
    rbox(0.72, 0.36, 0.46, 0.06, white, 0.9, RY + 0.16, 0, g)
    box(0.56, 0.02, 0.3, seal, 0.9, RY + 0.345, 0, g)
    for (const hx of [-0.6, 2.4]) { rbox(2.2, 0.08, 2.4, 0.03, white, hx, RY + 0.02, 0, g); for (const z of [-0.9, 0.9]) box(0.12, 0.04, 0.08, under, hx - 0.9, RY + 0.08, z, g) }
    // underframe: sole bar, fuel tank with straps and filler, air reservoirs, equipment boxes
    box(16.2, 0.28, 2.86, under, 0, 1.16, 0, g)
    rbox(4.6, 0.64, 2.1, 0.14, under, 0, 0.72, 0, g)
    for (const x of [-1.6, 0, 1.6]) box(0.06, 0.7, 2.14, bogieMat, x, 0.72, 0, g)
    box(0.14, 0.1, 0.14, yellow, -1.9, 0.9, 1.06, g)
    for (const s of [-1, 1]) { const res = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.2, 18), bogieMat); res.rotation.z = Math.PI / 2; res.position.set(s * 0.6, 0.86, s * 1.2); g.add(res) }
    rbox(0.9, 0.5, 0.5, 0.04, under, 2.0, 0.84, -1.1, g)
    bogie(g, 5.2, true); bogie(g, -5.2, true)
    return g
  }

  /* ------------------------------------------------ the coaches */
  const coachGeo = (() => {
    const s = new THREE.Shape()
    s.moveTo(-1.4, 1.0); s.lineTo(1.4, 1.0); s.lineTo(1.45, 1.3); s.lineTo(1.45, 3.25)
    s.quadraticCurveTo(1.44, 3.62, 1.15, 3.78); s.quadraticCurveTo(0.7, 3.97, 0, 3.98); s.quadraticCurveTo(-0.7, 3.97, -1.15, 3.78); s.quadraticCurveTo(-1.44, 3.62, -1.45, 3.25)
    s.lineTo(-1.45, 1.3)
    const gg = new THREE.ExtrudeGeometry(s, { depth: 19.4, bevelEnabled: false, curveSegments: 10, UVGenerator: bandUV })
    gg.rotateY(Math.PI / 2); gg.translate(-9.7, 0, 0)
    return toCreasedNormals(gg, 0.5)
  })()
  const winGeo = (() => { const s = new THREE.Shape(); const w = 0.52, h = 0.4, rr = 0.12; s.moveTo(-w + rr, -h); s.lineTo(w - rr, -h); s.quadraticCurveTo(w, -h, w, -h + rr); s.lineTo(w, h - rr); s.quadraticCurveTo(w, h, w - rr, h); s.lineTo(-w + rr, h); s.quadraticCurveTo(-w, h, -w, h - rr); s.lineTo(-w, -h + rr); s.quadraticCurveTo(-w, -h, -w + rr, -h); return new THREE.ShapeGeometry(s, 6) })()
  const bellowsGeo = (() => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 18; i++) pts.push(new THREE.Vector2(0.9 + (i % 2) * 0.06, -0.5 + i / 18)); const gg = new THREE.LatheGeometry(pts, 32); gg.rotateZ(Math.PI / 2); gg.scale(1, 1.28, 1); return gg })()

  const buildCoach = (last: boolean, gangway: boolean) => {
    const g = new THREE.Group()
    g.add(new THREE.Mesh(coachGeo, coachPaint))
    for (const s of [-1, 1]) {
      const z = s * 1.452, ry = s > 0 ? 0 : Math.PI
      for (let k = 0; k < 11; k++) {
        const x = -7.7 + k * 1.54
        const sm = new THREE.Mesh(winGeo, seal); sm.scale.set(1.1, 1.13, 1); sm.position.set(x, 2.62, z); sm.rotation.y = ry; g.add(sm)
        const gl = new THREE.Mesh(winGeo, glass); gl.position.set(x, 2.62, z + s * 0.003); gl.rotation.y = ry; g.add(gl)
        box(0.012, 0.8, 0.01, seal, x, 2.62, z + s * 0.005, g) // sliding sash split
      }
      for (const dx of [-8.95, 8.95]) {
        box(0.8, 2.0, 0.02, blue, dx, 2.2, s * 1.458, g)
        box(0.36, 0.56, 0.012, glass, dx, 2.78, s * 1.47, g)
        box(0.84, 0.025, 0.02, seal, dx, 3.21, s * 1.46, g)
        for (const e of [-0.42, 0.42]) box(0.025, 2.02, 0.02, seal, dx + e, 2.2, s * 1.46, g)
        box(0.06, 0.03, 0.03, chrome, dx + 0.28, 2.15, s * 1.475, g)
        for (const e of [-0.5, 0.5]) rod(V(dx + e, 1.35, s * 1.52), V(dx + e, 2.9, s * 1.52), 0.018, chrome, g)
        for (const y of [0.5, 0.82]) box(0.7, 0.035, 0.26, under, dx, y, s * 1.33, g)
        for (const e of [-0.36, 0.36]) box(0.03, 0.62, 0.03, under, dx + e, 0.72, s * 1.33, g)
      }
      box(19.2, 0.03, 0.05, seal, 0, 3.5, s * 1.465, g) // rain gutter
    }
    // roof: air-conditioning units and a row of torpedo vents
    for (const ax of [-5.6, 5.6]) { rbox(2.6, 0.3, 1.6, 0.08, white, ax, 4.06, 0, g); for (let k = -4; k <= 4; k++) box(0.04, 0.02, 1.4, seal, ax + k * 0.26, 4.22, 0, g) }
    for (let x = -3.2; x <= 3.2; x += 1.6) { rbox(0.5, 0.16, 0.28, 0.07, white, x, 4.02, 0, g) }
    // ends: end wall window, couplers; underframe: sole bar, water tank, battery box, brake cylinder
    for (const e of [-1, 1]) {
      box(0.012, 0.6, 0.5, glass, e * 9.706, 2.8, 0, g)
      box(0.4, 0.15, 0.18, under, e * 9.85, 0.95, 0, g); box(0.18, 0.3, 0.34, under, e * 10.0, 0.95, 0, g)
      rod(V(e * 9.75, 0.95, 0.4), V(e * 9.95, 0.62, 0.46), 0.032, rubber, g)
    }
    box(19.2, 0.2, 2.8, under, 0, 0.92, 0, g)
    { const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 2.6, 20), bogieMat); tank.rotation.z = Math.PI / 2; tank.position.set(-2.4, 0.5, 0.35); g.add(tank) }
    rbox(1.5, 0.5, 0.8, 0.05, under, 2.6, 0.58, -0.5, g)
    { const bc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 14), under); bc.rotation.z = Math.PI / 2; bc.position.set(0.4, 0.6, 0.6); g.add(bc) }
    for (let k = -3; k <= 3; k++) if (k) rod(V(k * 1.2 - 0.6, 0.82, -1.2), V(k * 1.2 + 0.6, 0.82, -1.2), 0.02, under, g)
    if (gangway) { const bl = new THREE.Mesh(bellowsGeo, rubber); bl.position.set(-9.7 - (GAP + 0.6) / 2, 2.45, 0); bl.scale.x = GAP + 0.62; g.add(bl) }
    if (last) for (const sz of [-1, 1]) { const tl = new THREE.Mesh(new THREE.CircleGeometry(0.09, 18), tailLamp); tl.rotation.y = -Math.PI / 2; tl.position.set(-9.708, 1.55, sz * 1.0); g.add(tl) }
    bogie(g, 7.0, false); bogie(g, -7.0, false)
    return g
  }

  type Car = { g: THREE.Group; anchor: THREE.Object3D; L: number; bo: number; off: number }
  const cars: Car[] = []
  let off = 0
  for (let i = 0; i < N; i++) {
    const L = i === 0 ? LOCO : COACH
    off += i === 0 ? L / 2 : cars[i - 1].L / 2 + GAP + L / 2
    const g = i === 0 ? buildLoco() : buildCoach(i === N - 1, i < N - 1)
    bake(g)
    const anchor = new THREE.Object3D(); anchor.position.set(0, 4.6, 0); g.add(anchor)
    scene.add(g)
    cars.push({ g, anchor, L, bo: i === 0 ? 5.2 : 7.0, off })
  }
  const TOTAL = off + COACH / 2

  // headlight beams in the dark
  const spot = new THREE.SpotLight('#fff3d8', dark ? 900 : 0, 160, 0.42, 0.55, 1.6)
  spot.position.set(8.4, 2.4, 0); spot.target.position.set(40, 0, 0)
  cars[0].g.add(spot, spot.target)

  /* ------------------------------------------------ camera and motion */
  // positions where the head is at each stage of the story
  const near = (() => { let best = 0, bd = 1e9; for (let u = 0; u <= 1; u += 0.001) { const p = curve.getPointAt(u); const d = Math.hypot(p.x - 3, p.z + 22); if (d < bd) { bd = d; best = u } } return best * LEN })()
  const startS = TOTAL + 4
  const endS = (() => { for (let u = 0.6; u <= 1; u += 0.001) if (curve.getPointAt(u).z > 14) return u * LEN + TOTAL + 10; return LEN })()
  const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3()
  const place = (c: Car, sCenter: number, t: number) => {
    const sF = clamp01((sCenter + c.bo) / LEN), sB = clamp01((sCenter - c.bo) / LEN)
    curve.getPointAt(sF, A); curve.getPointAt(sB, B)
    D.subVectors(A, B)
    c.g.position.addVectors(A, B).multiplyScalar(0.5)
    c.g.rotation.set(0, Math.atan2(-D.z, D.x), Math.sin(t * 1.7 + sCenter * 0.05) * 0.004)
  }
  const anchors = cars.slice(1, 5).map((c) => c.anchor)
  let dist = 0

  camera.fov = mobile ? 52 : 38
  return {
    anchors,
    exposure: dark ? 1.05 : 0.95,
    ao: 0.9,
    bloom: dark ? { strength: 0.9, radius: 0.5, threshold: 0.82 } : undefined,
    update(p, t, dt, w, h) {
      const portrait = h > w * 1.1
      // the camera stands beside the line, looking up it; it leans a little as the train comes
      const lean = seg(p, 0.6, 0.95)
      camera.position.set(portrait ? 4 : 2, portrait ? 7 : 6.4 - lean * 1.2, portrait ? 26 : 10)
      camera.lookAt(portrait ? -26 : -6 - lean * 4, portrait ? 0 : -1.5, portrait ? -90 : -52)
      if (camera.fov !== (portrait ? 52 : 38)) { camera.fov = portrait ? 52 : 38; camera.updateProjectionMatrix() }
      const head = p < 0.8 ? lerp(startS, near, 1 - (1 - seg(p, 0.03, 0.8)) ** 2.4) : lerp(near, endS, seg(p, 0.8, 0.96) ** 1.35)
      cars.forEach((c) => {
        const center = head - c.off
        place(c, center, t)
        c.g.visible = center > -c.L / 2
      })
      const turn = head - dist
      dist = head
      wheelsAll.forEach((a) => { a.o.rotation.z -= turn / a.R })
      fans.forEach((f) => { f.rotation.y += Math.min(dt, 0.1) * 9 })
      // keep the sun's shadow box around the train
      const hp = cars[1].g.position
      sun.position.set(hp.x + 60, 80, hp.z + 40); sun.target.position.copy(hp)
    },
  }
}
