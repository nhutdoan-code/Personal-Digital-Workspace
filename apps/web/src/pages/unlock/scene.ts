/**
 * Unlock scene (v0.1.5), plain Three.js, no React inside.
 *
 * Timeline
 *   assemble  seen from high above, code fragments fly in and join into rings around a pedestal
 *   dive      the rings close and brighten, the camera drops through the centre to eye height
 *   explore   first person on the pedestal; the view follows the pointer. Double-click shows the
 *             password field (handled by the page). Each typed character lights one ring.
 *   collapse  correct password: the pedestal cracks into pieces and drops, the floor fades out and
 *             a vortex of code opens underneath
 *   fall      the camera falls through the vortex towards a light; the page then opens the workspace
 */
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

export type Phase = 'assemble' | 'dive' | 'explore' | 'collapse' | 'fall' | 'eject' | 'done'

const DUR = { assemble: 3.0, dive: 2.0, collapse: 1.4, fall: 2.6, eject: 1.6 }
const EYE = new THREE.Vector3(0, 2.15, 0)
const TOP = new THREE.Vector3(0, 17, 0.8)

const CODE = [
  'const session = await vault.unlock(key);', '@PostMapping("/api/auth/unlock")', 'public ResponseEntity<Token> unlock(UnlockReq req) {',
  'argon2id(m=19MiB, t=2, p=1)', 'if (!session.valid) throw new LockedError();', 'useWorkspace.getState().hydrate(session)',
  'SELECT id, title FROM garden_notes ORDER BY updated_at DESC;', 'docker compose up -d api intel web', 'git commit -m "feat(unlock): orbit"',
  'router.navigate("/w")', 'export function Orbit({ rings }: Props) {', 'return rings.map((r, i) => <Ring key={i} {...r} />);',
  'lock.timeout = Duration.ofMinutes(30);', 'await intel.embed(note.body);', 'const graph = buildGraph(notes, links);',
  'Project.findAllByOwner(owner);', 'spring({ stiffness: 120, damping: 14 })', '// workspace.unlock() -> welcome back',
  '0x7f3a 0x00e1 0x9c4d 0xbeef 0x1a2b 0x5e11', 'while (orbit.spin()) frame.render(scene);', 'Garden.link(note, [[threat-model]]);',
]
type Kind = 'g' | 'r' | 'w' | 'k'
const PAL: Record<Kind, { fg: string; bg?: string; add: boolean }> = {
  g: { fg: '#6fe3a0', add: true },
  r: { fg: '#ff5f5f', add: true },
  w: { fg: '#c3ccc6', add: true },
  k: { fg: '#050606', bg: 'rgba(150,162,156,0.55)', add: false },
}
const KINDS: Kind[] = ['g', 'w', 'r', 'k', 'g', 'r', 'w', 'g', 'k', 'r', 'w', 'g']

const ease = {
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inQuad: (t: number) => t * t,
}
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const lerp = THREE.MathUtils.lerp

/** One canvas per colour/seed, shared by every ring that uses it (clones share the GPU upload). */
function codeTexture(kind: Kind, seed: number, font: string): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 48
  const x = c.getContext('2d')!
  const p = PAL[kind]
  if (p.bg) { x.fillStyle = p.bg; x.fillRect(0, 6, c.width, 36) }
  x.font = `500 26px ${font}`
  x.textBaseline = 'middle'
  x.fillStyle = p.fg
  let s = ''
  let k = seed
  while (x.measureText(s).width < c.width) s += CODE[k++ % CODE.length] + '   '
  x.fillText(s, 0, 25)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Flat ring segment lying in the XZ plane, UVs running around the circle so text follows it. */
function arcGeometry(r: number, w: number, a0: number, arc: number, reps: number, seg = 48) {
  const g = new THREE.BufferGeometry()
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= seg; i++) {
    const a = a0 + (i / seg) * arc
    for (const [rr, v] of [[r - w / 2, 0], [r + w / 2, 1]] as const) {
      pos.push(Math.cos(a) * rr, 0, -Math.sin(a) * rr)
      uv.push((-a / (Math.PI * 2)) * reps, v)
    }
  }
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

type Segment = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; start: number; dir: THREE.Vector3; spinOff: number }
type Ring = {
  pivot: THREE.Group; spinner: THREE.Group; segs: Segment[]; kind: Kind
  speed: number; angle: number
  top: { y: number; rx: number; rz: number }; eye: { y: number; rx: number; rz: number }; burst: { rx: number; rz: number }
}
type Chunk = { obj: THREE.Object3D; vel: THREE.Vector3; spin: THREE.Vector3; delay: number; home: THREE.Vector3 }

export type SceneOptions = { reducedMotion: boolean; lowPower: boolean; font: string }

export class UnlockScene {
  phase: Phase
  onPhase?: (p: Phase) => void
  onDone?: () => void

  private renderer: THREE.WebGLRenderer
  private composer: EffectComposer
  private bloom: UnrealBloomPass
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300)
  private clock = new THREE.Clock()
  private raf = 0
  private t = 0
  private total = 0
  private rings: Ring[] = []
  private chunks: Chunk[] = []
  private floorParts: THREE.Material[] = []
  private walls: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number; max: number }[] = []
  private vortex: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number }[] = []
  private core!: THREE.Mesh
  private coreLight!: THREE.PointLight
  private textures: THREE.Texture[] = []
  private pointer = new THREE.Vector2()
  private look = { yaw: 0, pitch: -0.06 }
  private typed = 0
  private errorT = 0
  private verifying = false
  private spinBoost = 1
  // v0.1.11 wrong-password alarm: on = counting down, t = seconds since the last wrong attempt,
  // mix = how red everything is (eases in and out), beat = phase of the pulsing.
  private alarm = { on: false, t: 0, mix: 0, beat: 0, ended: false }
  private red = new THREE.Color()
  /** Called every frame while the alarm shows: level 0..1 (how far the countdown is), pulse 0..1. */
  onAlarmFrame?: (level: number, pulse: number) => void
  /** Called once when the countdown runs out. */
  onAlarmEnd?: () => void
  private pixelRatio = 1
  private frameTimes: number[] = []
  private qTop = new THREE.Quaternion()
  private qEye = new THREE.Quaternion()
  private fallStart = new THREE.Vector3()

  constructor(private canvas: HTMLCanvasElement, private opts: SceneOptions) {
    this.phase = opts.reducedMotion ? 'explore' : 'assemble'
    // Antialiasing happens in the composer's render target (canvas AA is wasted behind post-processing).
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    this.pixelRatio = Math.min(window.devicePixelRatio, opts.lowPower ? 1 : 1.25)
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = !opts.lowPower
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    // The pedestal does not move until it collapses: render its shadow once, not every frame.
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.shadowMap.needsUpdate = true

    this.scene.background = new THREE.Color('#050706')
    this.scene.fog = new THREE.FogExp2('#050706', 0.045)

    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: opts.lowPower ? 0 : 4 })
    this.composer = new EffectComposer(this.renderer, rt)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.45, 0.18)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())

    this.buildLights()
    this.buildFloor()
    this.buildPedestal()
    this.buildRings()
    this.buildWalls()
    this.buildDome()
    this.buildVortex()

    // Camera orientations for the dive: straight down from above, and level at eye height.
    const m = new THREE.Matrix4()
    m.lookAt(TOP, new THREE.Vector3(0, 0, 0.35), new THREE.Vector3(0, 1, 0))
    this.qTop.setFromRotationMatrix(m)
    this.qEye.setFromRotationMatrix(m.lookAt(EYE, EYE.clone().add(new THREE.Vector3(0, -0.06, -1)), new THREE.Vector3(0, 1, 0)))

    // v0.1.9: put the rings at their overhead height from the very first frame. Before this they
    // sat at y = 0 during the assembly, in the same plane as the floor, and the floor hid part of
    // every ring (the empty upper half of the top-down view).
    this.placeRings(this.phase === 'explore' ? 1 : 0)
    this.resize()
    this.loop()
  }

  /* ---------- building ---------- */

  private buildLights() {
    this.scene.add(new THREE.HemisphereLight('#9fb5a8', '#050605', 0.35))
    const key = new THREE.SpotLight('#f1f5f2', 70, 30, Math.PI / 7, 0.5, 1.6)
    key.position.set(1.5, 9, 3)
    key.target.position.set(0, 0.4, 0)
    key.castShadow = !this.opts.lowPower
    key.shadow.mapSize.set(1024, 1024)
    this.scene.add(key, key.target)
    const g = new THREE.PointLight('#5fe08f', 14, 10, 1.8)
    g.position.set(-2.6, 2.2, -1.8)
    const r = new THREE.PointLight('#ff4d4d', 10, 10, 1.8)
    r.position.set(2.6, 1.8, -1.6)
    this.scene.add(g, r)
    this.coreLight = new THREE.PointLight('#9ff0c0', 0, 40, 1.4)
    this.coreLight.position.set(0, -20, 0)
    this.scene.add(this.coreLight)
  }

  private buildFloor() {
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0b0e0d', roughness: 0.55, metalness: 0.3, transparent: true })
    const floor = new THREE.Mesh(new THREE.RingGeometry(2.35, 40, 96), floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    // v0.1.10: the floor is transparent (so it can fade when it collapses) and writes depth. Draw it
    // before every band of code; otherwise, when you look up, three.js may sort it after the bands
    // below the horizon and paint the dark floor over them.
    floor.renderOrder = -10
    this.scene.add(floor)
    this.floorParts.push(floorMat)
    const lineMat = new THREE.MeshBasicMaterial({ color: '#1c2622', transparent: true, opacity: 0.8 })
    this.floorParts.push(lineMat)
    for (let r = 2.5; r < 22; r += 1.5) {
      const g = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.008, 160), lineMat)
      g.rotation.x = -Math.PI / 2
      g.position.y = 0.002
      g.renderOrder = -9
      this.scene.add(g)
    }
  }

  private buildPedestal() {
    const metal = new THREE.MeshStandardMaterial({ color: '#2b302f', roughness: 0.38, metalness: 0.75 })
    const metal2 = new THREE.MeshStandardMaterial({ color: '#3a403e', roughness: 0.3, metalness: 0.7 })
    const edge = new THREE.LineBasicMaterial({ color: '#cfe6d7', transparent: true, opacity: 0.32 })
    const edgeSoft = new THREE.LineBasicMaterial({ color: '#cfe6d7', transparent: true, opacity: 0.08 })
    const slit = new THREE.MeshBasicMaterial({ color: '#cfe6d7' })
    const n = 12
    // three tiers: base step, main block, top plate; each split into wedges that can fall apart
    const tiers = [
      { ri: 1.75, ro: 2.3, y0: 0, h: 0.14, mat: metal },
      { ri: 1.08, ro: 1.75, y0: 0, h: 0.44, mat: metal },
      { ri: 0, ro: 1.08, y0: 0, h: 0.48, mat: metal2 },
    ]
    tiers.forEach((tier, ti) => {
      for (let k = 0; k < n; k++) {
        const t0 = (k / n) * Math.PI * 2
        const t1 = t0 + ((Math.PI * 2) / n) * 0.985
        const shape = new THREE.Shape()
        shape.moveTo(Math.sin(t0) * tier.ri, Math.cos(t0) * tier.ri)
        shape.lineTo(Math.sin(t0) * tier.ro, Math.cos(t0) * tier.ro)
        shape.lineTo(Math.sin(t1) * tier.ro, Math.cos(t1) * tier.ro)
        shape.lineTo(Math.sin(t1) * tier.ri, Math.cos(t1) * tier.ri)
        const geo = new THREE.ExtrudeGeometry(shape, { depth: tier.h, bevelEnabled: false })
        geo.rotateX(-Math.PI / 2) // extrude upwards along +y
        const mid = (t0 + t1) / 2
        const centre = new THREE.Vector3(Math.sin(mid) * (tier.ri + tier.ro) / 2, tier.h / 2, Math.cos(mid) * (tier.ri + tier.ro) / 2)
        geo.translate(-centre.x, -centre.y, -centre.z)
        const obj = new THREE.Group()
        const mesh = new THREE.Mesh(geo, tier.mat)
        mesh.castShadow = mesh.receiveShadow = true
        obj.add(mesh, new THREE.LineSegments(new THREE.EdgesGeometry(geo), ti === 2 ? edgeSoft : edge))
        if (ti === 1 && k % 2 === 0) {
          const s = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.02), slit)
          s.position.set(Math.sin(mid) * (tier.ro - (tier.ri + tier.ro) / 2 + 0.01), 0.02, Math.cos(mid) * (tier.ro - (tier.ri + tier.ro) / 2 + 0.01))
          s.rotation.y = mid
          obj.add(s)
        }
        obj.position.copy(centre)
        this.scene.add(obj)
        const out = new THREE.Vector3(Math.sin(mid), 0, Math.cos(mid))
        this.chunks.push({
          obj,
          home: centre.clone(),
          vel: out.multiplyScalar(0.4 + Math.random() * 0.9).add(new THREE.Vector3(0, -0.3 - Math.random() * 0.8, 0)),
          spin: new THREE.Vector3((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 2.4),
          // the plate under your feet goes last, the outer step first
          delay: (2 - ti) * 0.12 + Math.random() * 0.25,
        })
      }
    })
  }

  private buildRings() {
    const texByKind = new Map<string, THREE.CanvasTexture>()
    const tex = (kind: Kind, seed: number) => {
      const key = `${kind}${seed % 3}`
      if (!texByKind.has(key)) { const t = codeTexture(kind, seed * 5, this.opts.font); texByKind.set(key, t); this.textures.push(t) }
      return texByKind.get(key)!
    }
    // v0.1.6: 24 rings (16 on weak devices). From above they read as one dense disc; standing on the
    // pedestal they split into three bands: low rings near the floor, a crossing band around eye
    // height, and a high band overhead, so there is code above and below wherever you look.
    const count = this.opts.lowPower ? 16 : 24
    for (let i = 0; i < count; i++) {
      const r = 2.4 + i * (7.6 / count)
      const w = 0.28 + i * 0.006
      const kind = KINDS[i % KINDS.length]
      const pivot = new THREE.Group()
      const spinner = new THREE.Group()
      pivot.add(spinner)
      this.scene.add(pivot)
      const segCount = 4 + (i % 3)
      const reps = Math.max(2, Math.round(r * 0.9))
      const t = tex(kind, i)
      const segs: Segment[] = []
      for (let k = 0; k < segCount; k++) {
        const a0 = (k / segCount) * Math.PI * 2
        const arc = ((Math.PI * 2) / segCount) * 0.97
        const mat = new THREE.MeshBasicMaterial({
          map: t, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
          blending: PAL[kind].add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
        })
        const mesh = new THREE.Mesh(arcGeometry(r, w, a0, arc, reps), mat)
        spinner.add(mesh)
        const mid = a0 + arc / 2
        segs.push({ mesh, mat, start: 0.15 + Math.random() * 1.9, dir: new THREE.Vector3(Math.cos(mid), 0.15 + Math.random() * 0.4, -Math.sin(mid)), spinOff: (Math.random() - 0.5) * 1.2 })
      }
      const sgn = i % 2 ? 1 : -1
      const band = i % 3
      const f = ((i * 7) % 11) / 10 // 0..1, scattered so neighbouring rings do not stack evenly
      const eye = band === 0
        ? { y: 0.12 + f * 1.0, rx: sgn * (0.03 + f * 0.08), rz: -sgn * 0.05 }
        : band === 1
          ? { y: 1.45 + f * 1.5, rx: ((i % 4) - 1.5) * 0.2, rz: sgn * (0.14 + f * 0.18) }
          : { y: 3.3 + f * 3.4, rx: -sgn * (0.06 + f * 0.16), rz: sgn * (0.08 + f * 0.1) }
      this.rings.push({
        pivot, spinner, segs, kind,
        speed: (0.05 + 0.025 * (i % 4)) * sgn,
        angle: i * 0.9,
        top: { y: 0.6 + i * 0.03, rx: 0, rz: 0 },
        eye,
        burst: { rx: ((i * 1.7) % 2.4) - 1.2, rz: ((i * 2.3) % 2.2) - 1.1 },
      })
    }
  }

  /** Distant walls of code lines around the pedestal, seen once you stand on it. */
  /**
   * Bands of code standing around you once you are on the pedestal (v0.1.6). Near bands fill the
   * bottom of the view (around the pedestal) and the top (overhead); far walls sit on the horizon.
   * Cylinders face the viewer, so the code stays readable where flat rings would be edge-on.
   */
  private buildWalls() {
    const shared = (['g', 'w', 'r', 'k'] as Kind[]).map((k, i) => { const t = codeTexture(k, i * 11 + 1, this.opts.font); this.textures.push(t); return t })
    const lp = this.opts.lowPower
    const specs: { r: number; y: number; h: number; max: number }[] = []
    // below eye level, close: seen around the pedestal and at the bottom of the screen
    for (let j = 0; j < (lp ? 4 : 6); j++) specs.push({ r: 3.3 + (j % 3) * 0.45, y: 0.18 + j * 0.3, h: 0.24, max: 0.5 })
    // overhead, close: the top of the screen and when looking up
    for (let j = 0; j < (lp ? 6 : 10); j++) specs.push({ r: 4.0 + (j % 3) * 0.6, y: 2.95 + j * 0.42, h: 0.26, max: 0.45 })
    // far walls around the horizon
    for (let j = 0; j < (lp ? 8 : 14); j++) specs.push({ r: 11 + (j % 3) * 0.9, y: 0.3 + j * 0.62, h: 0.32, max: j % 4 === 0 ? 0.7 : 0.42 })
    specs.forEach((sp, j) => {
      const kind = KINDS[(j + 4) % KINDS.length]
      const t = shared[['g', 'w', 'r', 'k'].indexOf(kind)].clone()
      // keep the glyphs' proportions: one texture repeat is 2048 px wide for a 48 px tall band
      const reps = Math.max(1, Math.round((2 * Math.PI * sp.r * 48) / (2048 * sp.h)))
      t.repeat.x = -reps // seen from inside the cylinder: flip so the text reads left to right
      t.offset.x = j * 0.137
      t.needsUpdate = true
      this.textures.push(t)
      const mat = new THREE.MeshBasicMaterial({
        map: t, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false,
        blending: PAL[kind].add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
      })
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(sp.r, sp.r, sp.h, 128, 1, true), mat)
      mesh.position.y = sp.y
      mesh.rotation.y = j * 0.9
      mesh.visible = false
      this.scene.add(mesh)
      const near = sp.r < 8
      this.walls.push({ mesh, mat, speed: (near ? 0.05 + (j % 4) * 0.02 : 0.015 + (j % 4) * 0.008) * (j % 2 ? 1 : -1), max: sp.max * (kind === 'k' ? 0.7 : 1) })
    })
  }

  /**
   * v0.1.7: a dome of code overhead. Bands follow a sphere from just above the horizon to near the
   * top, so looking up still shows code across the whole view, top to bottom.
   */
  private buildDome() {
    const lp = this.opts.lowPower
    // above the horizon: a sphere of radius 13 around the eye, from 14° up to 80°
    this.domeBands(lp ? 9 : 14, 14, 80, () => 13, 0)
    // below the horizon (v0.1.7b): bands that face you from the floor up, so the bottom of the view
    // is never empty. Each band sits as far out as it can while staying above the floor.
    // v0.1.10: denser near the horizon, where the bottom of the screen lands when you look up
    this.domeBands(lp ? 9 : 15, -42, -1.2, (lo) => Math.min(8, (EYE.y - 0.08) / Math.sin(-lo)), 50, 0.44)
  }

  private domeBands(count: number, fromDeg: number, toDeg: number, radius: (lo: number) => number, seed: number, fill = 0.36) {
    const el0 = THREE.MathUtils.degToRad(fromDeg)
    const el1 = THREE.MathUtils.degToRad(toDeg)
    const shared = (['g', 'w', 'r', 'k'] as Kind[]).map((k, i) => { const t = codeTexture(k, i * 17 + 9 + seed, this.opts.font); this.textures.push(t); return t })
    for (let j = 0; j < count; j++) {
      const mid = el0 + ((el1 - el0) * (j + 0.5)) / count
      const half = ((el1 - el0) / count) * fill
      const lo = mid - half
      const hi = mid + half
      const R = radius(lo)
      const rBot = R * Math.cos(lo)
      const rTop = R * Math.cos(hi)
      const slant = R * (hi - lo)
      const kind = KINDS[(j * 7 + 2 + seed) % KINDS.length]
      const t = shared[['g', 'w', 'r', 'k'].indexOf(kind)].clone()
      const reps = Math.max(1, Math.round((2 * Math.PI * ((rTop + rBot) / 2) * 48) / (2048 * slant)))
      t.repeat.x = -reps
      t.offset.x = j * 0.211
      t.needsUpdate = true
      this.textures.push(t)
      const mat = new THREE.MeshBasicMaterial({
        map: t, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false,
        blending: PAL[kind].add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
      })
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, R * (Math.sin(hi) - Math.sin(lo)), 96, 1, true), mat)
      mesh.position.y = EYE.y + R * (Math.sin(hi) + Math.sin(lo)) / 2
      mesh.rotation.y = j * 0.7
      mesh.visible = false
      this.scene.add(mesh)
      this.walls.push({ mesh, mat, speed: (0.02 + (j % 3) * 0.01) * (j % 2 ? 1 : -1), max: kind === 'k' ? 0.3 : 0.42 })
    }
  }

  private buildVortex() {
    const shared = (['g', 'w', 'r', 'k'] as Kind[]).map((k, i) => { const t = codeTexture(k, i * 7 + 3, this.opts.font); this.textures.push(t); return t })
    for (let i = 0; i < 30; i++) {
      const kind = KINDS[i % KINDS.length]
      const t = shared[['g', 'w', 'r', 'k'].indexOf(kind)].clone()
      t.repeat.x = Math.max(1, Math.round((2 * Math.PI * 2.4 * 48) / (2048 * 0.42)))
      t.offset.x = Math.random()
      t.needsUpdate = true
      this.textures.push(t)
      const mat = new THREE.MeshBasicMaterial({
        map: t, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
        blending: PAL[kind].add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
      })
      const r = 2.6 - Math.min(1.1, i * 0.03) + Math.sin(i * 0.5) * 0.15
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.42, 96, 1, true), mat)
      mesh.position.y = -0.8 - i * 1.6
      mesh.rotation.y = i * 0.55
      mesh.visible = false
      this.scene.add(mesh)
      this.vortex.push({ mesh, mat, speed: (0.4 + (i % 4) * 0.15) * (i % 2 ? 1 : -1) })
    }
    this.core = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshBasicMaterial({ color: '#bff5d4', transparent: true, opacity: 0, toneMapped: false }))
    this.core.rotation.x = -Math.PI / 2
    this.core.position.y = -52
    this.scene.add(this.core)
  }

  /* ---------- public API (called by the page) ---------- */

  /** Normalised pointer, -1..1 on both axes (y down). */
  setPointer(x: number, y: number) {
    this.pointer.set(x, y)
  }

  setTyped(n: number) {
    this.typed = n
  }

  setVerifying(v: boolean) {
    this.verifying = v
  }

  flashError() {
    this.errorT = 0.7
  }

  /** Seconds from the last wrong password to the forced exit. */
  static ALARM_SECONDS = 5

  /** Wrong password: start (or restart) the countdown. Code turns red and spins faster and faster. */
  startAlarm() {
    if (this.phase !== 'explore') return
    this.alarm.on = true
    this.alarm.t = 0
    this.alarm.ended = false
  }

  /** The owner is using the field again: calm everything down. */
  stopAlarm() {
    this.alarm.on = false
    this.alarm.t = 0
  }

  /** Skip the intro (double-click during it). */
  skipIntro() {
    if (this.phase === 'assemble' || this.phase === 'dive') this.go('explore')
  }

  succeed() {
    if (this.phase !== 'explore') return
    if (this.opts.reducedMotion) { this.go('done'); return }
    this.go('collapse')
  }

  /** 0..1 progress of the current phase. */
  progress() {
    const d = (DUR as Record<string, number>)[this.phase]
    return d ? clamp01(this.t / d) : 1
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    this.renderer.setPixelRatio(this.pixelRatio)
    this.composer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(w, h, false)
    this.composer.setSize(w, h)
    this.bloom.resolution.set(w / 2, h / 2)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.geometry) m.geometry.dispose()
      const mat = m.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
      else mat?.dispose()
    })
    this.textures.forEach((t) => t.dispose())
    this.composer.dispose()
    this.renderer.dispose()
  }

  /* ---------- per frame ---------- */

  private go(p: Phase) {
    if (p === 'explore') this.placeRings(1)
    if (p === 'collapse') { this.vortex.forEach((v) => (v.mesh.visible = true)); this.renderer.shadowMap.autoUpdate = true }
    if (p === 'fall') this.fallStart.copy(this.camera.position)
    if (p === 'eject') this.startEject()
    this.phase = p
    this.t = 0
    this.onPhase?.(p)
    if (p === 'done') this.onDone?.()
  }

  /* ---------- v0.1.12: wrong-password exit ---------- */

  private ejectDone = false
  private eject = { target: new THREE.Vector3(), items: [] as { obj: THREE.Object3D; pos: THREE.Vector3; scale: number }[], spark: null as THREE.Sprite | null }

  /** Countdown over: everything (rings, bands, pedestal) is pulled into one point straight ahead. */
  private startEject() {
    const fwd = new THREE.Vector3()
    this.camera.getWorldDirection(fwd)
    this.eject.target.copy(this.camera.position).addScaledVector(fwd, 6)
    const items: THREE.Object3D[] = [...this.rings.map((r) => r.pivot), ...this.walls.map((w) => w.mesh), ...this.chunks.map((c) => c.obj)]
    this.eject.items = items.map((obj) => ({ obj, pos: obj.position.clone(), scale: obj.scale.x }))
    // the point everything falls into: a small hot spark, red at the rim, white in the middle
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.18, 'rgba(255,190,190,1)')
    grad.addColorStop(0.45, 'rgba(255,40,40,.55)')
    grad.addColorStop(1, 'rgba(255,0,0,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    const tex = new THREE.CanvasTexture(c)
    this.textures.push(tex)
    const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false }))
    spark.position.copy(this.eject.target)
    spark.scale.setScalar(0.01)
    spark.renderOrder = 10
    this.scene.add(spark)
    this.eject.spark = spark
  }

  private updateEject(p: number) {
    const e = ease.inOutCubic(clamp01(p / 0.82)) // pulled in during the first ~1.3 s
    const shrink = Math.pow(1 - e, 1.6)
    for (const it of this.eject.items) {
      it.obj.position.lerpVectors(it.pos, this.eject.target, e)
      it.obj.scale.setScalar(Math.max(0.001, it.scale * shrink))
    }
    this.floorParts.forEach((m) => { m.opacity = (m === this.floorParts[1] ? 0.8 : 1) * (1 - clamp01(p / 0.5)) })
    // the spark gathers as the code arrives, then settles to a steady point for the page to take over
    const sp = this.eject.spark
    if (sp) {
      const grow = clamp01((p - 0.35) / 0.5)
      const settle = clamp01((p - 0.85) / 0.15)
      sp.material.opacity = grow
      sp.scale.setScalar(0.05 + grow * 1.6 - settle * 1.1)
    }
  }

  private placeRings(u: number) {
    for (const r of this.rings) {
      r.pivot.position.y = lerp(r.top.y, r.eye.y, u)
      r.pivot.rotation.set(lerp(r.top.rx, r.eye.rx, u), 0, lerp(r.top.rz, r.eye.rz, u))
    }
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    const dt = Math.min(0.05, this.clock.getDelta())
    this.t += dt
    this.total += dt
    this.adapt(dt)
    this.update(dt)
    this.composer.render()
  }

  /** Drops the render resolution a step at a time while frames take longer than ~22 ms (under 45 fps). */
  private adapt(dt: number) {
    if (this.phase === 'collapse' || this.phase === 'fall') return
    this.frameTimes.push(dt)
    if (this.frameTimes.length < 90) return
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length
    this.frameTimes.length = 0
    if (avg > 0.022 && this.pixelRatio > 0.75) {
      this.pixelRatio = Math.max(0.75, this.pixelRatio - 0.25)
      this.resize()
    }
  }

  private update(dt: number) {
    const { phase } = this
    const p = this.progress()
    if (phase === 'assemble' && this.t >= DUR.assemble) this.go('dive')
    else if (phase === 'dive' && this.t >= DUR.dive) this.go('explore')
    else if (phase === 'collapse' && this.t >= DUR.collapse) this.go('fall')
    else if (phase === 'fall' && this.t >= DUR.fall) this.go('done')
    else if (phase === 'eject' && this.t >= DUR.eject && !this.ejectDone) { this.ejectDone = true; this.onAlarmEnd?.() }

    // spin speed: faster while diving, verifying and once unlocked
    const al = this.updateAlarm(dt)
    const want = phase === 'dive' ? 3.5 : phase === 'collapse' || phase === 'fall' ? 7 : phase === 'eject' ? 30 : this.verifying ? 4 : 1 + al * al * 11
    this.spinBoost += (want - this.spinBoost) * (1 - Math.exp(-dt * 3))
    if (this.errorT > 0) this.errorT = Math.max(0, this.errorT - dt)

    this.updateRings(dt, p)
    const wallVis = this.phase === 'assemble' ? 0 : this.phase === 'dive' ? clamp01((p - 0.4) / 0.6) : this.phase === 'explore' || this.phase === 'eject' ? 1 : this.phase === 'collapse' ? 1 - p : 0
    const mix = this.alarm.mix
    for (const w of this.walls) {
      w.mat.opacity = w.max * wallVis * (1 + mix * 0.15)
      w.mesh.rotation.y += w.speed * dt * this.spinBoost
      w.mesh.visible = wallVis > 0
      if (mix > 0.001) w.mat.color.setScalar(1).lerp(this.red, mix)
      else w.mat.color.setScalar(1)
    }
    this.updateCamera(dt, p)
    if (phase === 'collapse' || phase === 'fall') this.updateCollapse(dt)
    if (phase === 'eject') this.updateEject(p)
  }

  /**
   * Wrong-password alarm. Returns the countdown level 0..1. The red pulses in beats that get faster
   * (about 1 beat a second at first, 4 at the end); everything is fully red within half a second.
   */
  private updateAlarm(dt: number): number {
    const a = this.alarm
    const level = this.phase === 'eject' ? 1 : a.on ? clamp01(a.t / UnlockScene.ALARM_SECONDS) : 0
    if (a.on && this.phase === 'explore') {
      a.t += dt
      if (a.t >= UnlockScene.ALARM_SECONDS && !a.ended) {
        a.ended = true
        if (this.opts.reducedMotion) this.onAlarmEnd?.()
        else this.go('eject')
      }
    }
    a.mix += ((a.on ? 1 : 0) - a.mix) * (1 - Math.exp(-dt * (a.on ? 6 : 3)))
    a.beat += dt * Math.PI * 2 * (1 + level * level * 3)
    const pulse = Math.pow(0.5 + 0.5 * Math.sin(a.beat), 2)
    // bright red, brighter on each beat and as the countdown runs out
    const k = 0.65 + pulse * (0.25 + level * 0.55)
    this.red.setRGB(1.5 * k, 0.1 * k, 0.08 * k)
    // while everything is pulled in, the red corners fade out so the exit ends on black and one point
    const shown = this.phase === 'eject' ? 1 - clamp01(this.t / (DUR.eject * 0.75)) : a.on ? Math.max(level, 0.08) * a.mix : a.mix * 0.3
    if (a.mix > 0.001 || a.on) this.onAlarmFrame?.(shown, pulse)
    return a.on ? level : 0
  }

  private updateRings(dt: number, p: number) {
    const { phase } = this
    const reduced = this.opts.reducedMotion
    if (phase === 'dive') this.placeRings(ease.inOutCubic(p))
    this.rings.forEach((ring, i) => {
      ring.angle += ring.speed * dt * this.spinBoost * (reduced ? 0.15 : 1)
      ring.spinner.rotation.y = ring.angle

      // brightness: lit rings follow the typed length; red flash on a wrong password
      const lit = phase === 'explore' && i < this.typed * 2
      const base = phase === 'assemble' ? 0.85 : phase === 'dive' ? 1.25 : lit ? 1.35 : 0.62
      const err = this.errorT > 0 && i < 10
      for (const s of ring.segs) {
        let o = 1
        if (phase === 'assemble') {
          const f = clamp01((this.t - s.start) / 0.95)
          const e = ease.outCubic(f)
          s.mesh.position.copy(s.dir).multiplyScalar((1 - e) * (9 + i * 0.8))
          s.mesh.rotation.y = (1 - e) * s.spinOff
          o = e
        } else if (s.mesh.position.lengthSq() > 0) {
          s.mesh.position.set(0, 0, 0)
          s.mesh.rotation.y = 0
        }
        if (phase === 'collapse' || phase === 'fall') o = phase === 'fall' ? 1 - ease.inQuad(p) : 1
        s.mat.opacity = o * (ring.kind === 'k' ? 0.75 : 1)
        if (err) s.mat.color.setRGB(1.6, 0.35, 0.35)
        else s.mat.color.setScalar(ring.kind === 'k' ? Math.min(1, base) : base)
        if (this.alarm.mix > 0.001) s.mat.color.lerp(this.red, this.alarm.mix)
      }
      if (err) ring.pivot.rotation.z = ring.eye.rz + Math.sin(this.total * 70 + i) * 0.03 * (this.errorT / 0.7)
      else if (phase === 'explore' && !reduced) ring.pivot.rotation.z = ring.eye.rz + Math.sin(this.total * 0.4 + i) * 0.015
      // unlocked: every ring swings onto its own axis and rises past you
      if (phase === 'collapse' || phase === 'fall') {
        const u = phase === 'collapse' ? ease.inOutCubic(p) : 1
        ring.pivot.rotation.x = lerp(ring.eye.rx, ring.burst.rx, u)
        ring.pivot.rotation.z = lerp(ring.eye.rz, ring.burst.rz, u)
        if (phase === 'fall') ring.pivot.position.y += dt * (2 + i * 0.3)
      }
    })
  }

  private updateCamera(dt: number, p: number) {
    const cam = this.camera
    const { phase } = this
    if (phase === 'assemble') {
      cam.position.copy(TOP)
      cam.quaternion.copy(this.qTop)
      cam.rotateZ(this.t * 0.04)
      cam.fov = 45
    } else if (phase === 'dive') {
      const u = ease.inOutCubic(p)
      cam.position.lerpVectors(TOP, EYE, u)
      cam.quaternion.slerpQuaternions(this.qTop, this.qEye, ease.inOutCubic(clamp01((p - 0.35) / 0.65)))
      cam.rotateZ((1 - u) * 0.12)
      cam.fov = 45 + (62 - 45) * u + Math.sin(u * Math.PI) * 14
      this.look.yaw = 0
      this.look.pitch = -0.06
    } else if (phase === 'explore') {
      // the view follows the pointer: about 35° each side, a little up, a lot down (to see the pedestal)
      const ty = -this.pointer.x * 0.62
      const tp = this.pointer.y < 0 ? -this.pointer.y * 0.55 : -this.pointer.y * 1.0
      const k = 1 - Math.exp(-dt * (this.opts.reducedMotion ? 10 : 2.6))
      this.look.yaw += (ty - this.look.yaw) * k
      this.look.pitch += (tp - 0.06 - this.look.pitch) * k
      const drift = this.opts.reducedMotion ? 0 : 1
      cam.position.set(EYE.x, EYE.y + Math.sin(this.total * 0.9) * 0.012 * drift, EYE.z)
      this.aim(this.look.yaw + Math.sin(this.total * 0.23) * 0.02 * drift, this.look.pitch + Math.sin(this.total * 0.31) * 0.012 * drift)
      cam.fov = 62
    } else if (phase === 'collapse') {
      // the ground gives way: shake, a small drop, eyes pulled down into the opening
      const shake = (1 - p) * 0.035
      cam.position.set(EYE.x + (Math.random() - 0.5) * shake, EYE.y - ease.inQuad(p) * 0.6 + (Math.random() - 0.5) * shake, EYE.z)
      this.look.pitch = lerp(this.look.pitch, -1.25, 1 - Math.exp(-dt * 2.5))
      this.look.yaw = lerp(this.look.yaw, 0, 1 - Math.exp(-dt * 2))
      this.aim(this.look.yaw, this.look.pitch)
      cam.fov = 62 + p * 8
    } else if (phase === 'fall') {
      const y = this.fallStart.y - 0.5 * 15 * this.t * this.t
      cam.position.set(0, y, 0)
      this.look.pitch = lerp(this.look.pitch, -1.55, 1 - Math.exp(-dt * 3))
      this.aim(0, this.look.pitch)
      cam.rotateZ(this.t * this.t * 0.9)
      cam.fov = 70 + p * 25
    }
    cam.updateProjectionMatrix()
  }

  private tmp = new THREE.Vector3()
  private aim(yaw: number, pitch: number) {
    this.tmp.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).add(this.camera.position)
    this.camera.lookAt(this.tmp)
  }

  private updateCollapse(dt: number) {
    const tAll = this.phase === 'collapse' ? this.t : DUR.collapse + this.t
    const fade = clamp01(tAll / 0.7)
    this.floorParts.forEach((m) => { m.opacity = (m === this.floorParts[1] ? 0.8 : 1) * (1 - fade) })
    this.vortex.forEach((v, i) => {
      v.mat.opacity = clamp01((tAll - 0.2 - i * 0.02) / 0.8) * (0.95 - i * 0.015)
      v.mesh.rotation.y += v.speed * dt * (1 + tAll)
    })
    for (const c of this.chunks) {
      const t = tAll - c.delay
      if (t <= 0) {
        // cracking: a few millimetres of jitter before each piece lets go
        c.obj.position.set(c.home.x + (Math.random() - 0.5) * 0.01, c.home.y + (Math.random() - 0.5) * 0.01, c.home.z + (Math.random() - 0.5) * 0.01)
        continue
      }
      c.obj.position.set(c.home.x + c.vel.x * t, c.home.y + c.vel.y * t - 0.5 * 9.8 * t * t, c.home.z + c.vel.z * t)
      c.obj.rotation.set(c.spin.x * t, c.spin.y * t, c.spin.z * t)
    }
    const glow = clamp01((tAll - 0.6) / (DUR.fall + DUR.collapse - 0.6))
    ;(this.core.material as THREE.MeshBasicMaterial).opacity = glow
    this.core.scale.setScalar(1 + glow * 6)
    this.coreLight.intensity = glow * 60
    this.coreLight.position.y = this.camera.position.y - 14
    this.bloom.strength = 0.7 + glow * 1.2
  }
}
