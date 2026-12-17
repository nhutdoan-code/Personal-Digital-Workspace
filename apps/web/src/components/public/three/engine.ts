/**
 * Stage engine (v0.1.17+): one WebGL renderer per project scene, physically based (PBR materials, an
 * image-based environment for reflections, soft shadows, ACES tone mapping, optional bloom).
 * Scenes are plain functions that build a THREE.Scene and move it from the story progress (0 → 1).
 * Loaded on demand so the rest of the public site stays light.
 */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Ctx = {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  accent: THREE.Color
  bg: THREE.Color
  dark: boolean
  mobile: boolean
  /** 0 = phones and weak GPUs, 1 = normal, 2 = desktop */
  q: number
  /** The project's own words, in the current language, for things printed inside a scene. */
  texts: Texts
}
export type Texts = { lang: 'vi' | 'en'; name: string; tagline: string; highlights: string[]; metrics: { value: string; label: string }[]; other?: { tagline: string; metrics: string[] } }
export type SceneImpl = {
  /** p: story progress 0 → 1 (smoothed), t: seconds since start, dt: seconds since last frame */
  update(p: number, t: number, dt: number, w: number, h: number): void
  /** Points the annotations are tied to, in highlight order. */
  anchors?: THREE.Object3D[]
  bloom?: { strength: number; radius: number; threshold: number }
  /** Ambient occlusion radius in scene units (desktop only): darkens creases and contact points. */
  ao?: number
  exposure?: number
}
export type Builder = (ctx: Ctx) => SceneImpl

export type Stage = {
  resize(w: number, h: number): void
  frame(p: number, t: number, dt: number): void
  /** Screen position (CSS pixels) of anchor i, or null when it is behind the camera. */
  project(i: number): { x: number; y: number } | null
  dispose(): void
}

export function webglOk() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return false }
}

export function createStage(canvas: HTMLCanvasElement, build: Builder, opts: { accent: string; bg: string; dark: boolean; mobile: boolean; texts: Texts }): Stage {
  const q = opts.mobile ? 0 : (navigator.hardwareConcurrency ?? 4) >= 8 ? 2 : 1
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: q > 0, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 0 ? 1.25 : 1.5))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const bg = new THREE.Color(opts.bg)
  scene.background = bg
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new RoomEnvironment()
  const env = pmrem.fromScene(envScene, 0.04).texture
  scene.environment = env
  envScene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); (m.material as THREE.Material | undefined)?.dispose?.() })

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 900)
  const ctx: Ctx = { scene, camera, renderer, accent: new THREE.Color(opts.accent), bg, dark: opts.dark, mobile: opts.mobile, q, texts: opts.texts }
  const impl = build(ctx)
  renderer.toneMappingExposure = impl.exposure ?? 1

  // contact shadows: every shadow-casting light gets a normal offset so large flat receivers do not stripe
  scene.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isLight && l.shadow) l.shadow.normalBias = Math.max(l.shadow.normalBias, 0.02) })

  let composer: EffectComposer | null = null
  let ao: GTAOPass | null = null
  const useAO = q === 2 && !!impl.ao
  if ((impl.bloom && q > 0) || useAO) {
    composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    if (useAO) {
      ao = new GTAOPass(scene, camera, 256, 256)
      ao.updateGtaoMaterial({ radius: impl.ao!, distanceExponent: 1.4, thickness: impl.ao! * 2, scale: 1.2, samples: 12 })
      ao.blendIntensity = 0.9
      composer.addPass(ao)
    }
    if (impl.bloom && q > 0) composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), impl.bloom.strength, impl.bloom.radius, impl.bloom.threshold))
    composer.addPass(new OutputPass())
  }
  let W = 1, H = 1
  const v = new THREE.Vector3()
  return {
    resize(w, h) {
      W = Math.max(1, w); H = Math.max(1, h)
      renderer.setSize(W, H, false)
      composer?.setSize(W, H)
      // occlusion is soft, so half resolution is enough and keeps scrolling smooth
      if (ao) { const pr = renderer.getPixelRatio(); ao.setSize(Math.round(W * pr / 2), Math.round(H * pr / 2)) }
      camera.aspect = W / H
      camera.updateProjectionMatrix()
    },
    frame(p, t, dt) {
      impl.update(p, t, dt, W, H)
      if (composer) composer.render(); else renderer.render(scene, camera)
    },
    project(i) {
      const a = impl.anchors?.[i]
      if (!a) return null
      a.getWorldPosition(v)
      v.project(camera)
      if (v.z > 1 || v.z < -1) return null
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H }
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose?.()
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        mats.forEach((mt) => { Object.values(mt).forEach((val) => { if (val instanceof THREE.Texture) val.dispose() }); mt.dispose() })
      })
      env.dispose(); pmrem.dispose(); composer?.dispose(); renderer.dispose()
    },
  }
}

/* ---------------------------------------------------------------- small helpers shared by scenes */

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
export const seg = (v: number, a: number, b: number) => clamp01((v - a) / (b - a))
export const smooth = (t: number) => t * t * (3 - 2 * t)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Deterministic pseudo random numbers, so a scene looks the same on every visit. */
export function rng(seed = 1) {
  let s = seed >>> 0
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/**
 * Sweeps a 2D profile (x = sideways, y = up) along a path. Each sample gives a position, a sideways
 * unit vector and an up vector. Used for rails, ballast, kerbs, wires.
 */
export function sweep(profile: THREE.Vector2[], frames: { p: THREE.Vector3; side: THREE.Vector3; up: THREE.Vector3 }[], uScale = 1, closed = false) {
  const n = profile.length, m = frames.length
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  let along = 0
  for (let j = 0; j < m; j++) {
    const f = frames[j]
    if (j) along += f.p.distanceTo(frames[j - 1].p)
    let around = 0
    for (let i = 0; i < n; i++) {
      const pr = profile[i]
      if (i) around += pr.distanceTo(profile[i - 1])
      pos.push(f.p.x + f.side.x * pr.x + f.up.x * pr.y, f.p.y + f.side.y * pr.x + f.up.y * pr.y, f.p.z + f.side.z * pr.x + f.up.z * pr.y)
      uv.push(around, along * uScale)
    }
  }
  const segs = closed ? n : n - 1
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < segs; i++) {
    const a = j * n + i, b = j * n + ((i + 1) % n), c = (j + 1) * n + i, d = (j + 1) * n + ((i + 1) % n)
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Frames along a curve lying roughly flat (up stays +Y). */
export function flatFrames(curve: THREE.Curve<THREE.Vector3>, count: number, from = 0, to = 1) {
  const out: { p: THREE.Vector3; side: THREE.Vector3; up: THREE.Vector3; t: THREE.Vector3 }[] = []
  const up = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i <= count; i++) {
    const u = from + ((to - from) * i) / count
    const p = curve.getPointAt(u), t = curve.getTangentAt(u)
    const side = new THREE.Vector3().crossVectors(t, up).normalize()
    out.push({ p, side, up: up.clone(), t })
  }
  return out
}

/** A rounded box (all edges bevelled), handy for bodies, cases and boxes. */
export function roundedBox(w: number, h: number, d: number, r: number, seg = 3) {
  const s = new THREE.Shape()
  const x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y)
  s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r)
  s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r)
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: seg, curveSegments: seg * 2 })
  g.translate(0, 0, -(d - 2 * r) / 2)
  g.computeVertexNormals()
  return g
}

/** Merge every static mesh under root into one mesh per material (few draw calls); subtrees marked dyn keep moving. */
export function bake(root: THREE.Object3D) {
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert()
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>()
  const kill: THREE.Mesh[] = []
  const walk = (o: THREE.Object3D) => {
    if (o.userData.dyn) return
    const m = o as THREE.Mesh
    if (m.isMesh && !Array.isArray(m.material)) {
      const gg = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      gg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))
      for (const k of Object.keys(gg.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') gg.deleteAttribute(k)
      if (!gg.attributes.uv) gg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(gg.attributes.position.count * 2), 2))
      gg.clearGroups()
      const list = byMat.get(m.material) ?? []
      list.push(gg); byMat.set(m.material, list); kill.push(m)
    }
    o.children.forEach(walk)
  }
  walk(root)
  kill.forEach((m) => { m.removeFromParent(); m.geometry.dispose() })
  for (const [mat, gs] of byMat) {
    const merged = mergeGeometries(gs)
    gs.forEach((x) => x.dispose())
    if (!merged) continue
    const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh)
  }
}
