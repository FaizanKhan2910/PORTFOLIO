'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { sound } from '../../utils/sound'

/**
 * Plain-Three.js robot (no downloaded model). Built from primitives with PBR
 * materials, a generated RoomEnvironment for metal reflections, warm key +
 * gold rim lights. All animation is a small state machine in the render loop:
 * waiting -> grand entrance (~3s) -> idle / re-entry rise / click spin.
 *
 * Props are key-driven (entranceKey, reenterKey, spinKey, skipKey increments)
 * so the scene is created exactly once and never rebuilt on re-renders.
 */

function makeGlowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeShadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, 'rgba(0,0,0,0.85)')
  g.addColorStop(0.6, 'rgba(0,0,0,0.35)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function makeFKTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(96, 84, 10, 128, 128, 150)
  g.addColorStop(0, '#4a2f08')
  g.addColorStop(1, '#140b01')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(128, 128, 126, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 176, 72, 0.9)'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(128, 128, 112, 0, Math.PI * 2)
  ctx.stroke()
  ctx.font = '700 104px "Space Grotesk", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffb048'
  ctx.fillText('FK', 128, 134)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

function buildRobot(textures) {
  const M = {
    white: new THREE.MeshStandardMaterial({ color: 0xece9e2, metalness: 0.88, roughness: 0.3 }),
    whiteSoft: new THREE.MeshStandardMaterial({ color: 0xd9d5cc, metalness: 0.72, roughness: 0.42 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc9a96e, metalness: 1.0, roughness: 0.27 }),
    goldDark: new THREE.MeshStandardMaterial({ color: 0x8a6d2f, metalness: 1.0, roughness: 0.38 }),
    joint: new THREE.MeshStandardMaterial({ color: 0x27231d, metalness: 0.85, roughness: 0.45 }),
    visor: new THREE.MeshPhysicalMaterial({ color: 0x050507, metalness: 0.15, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.3 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x2a1500, emissive: 0xffa63d, emissiveIntensity: 0, roughness: 0.4 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x2a1500, emissive: 0xffa63d, emissiveIntensity: 0, roughness: 0.4 }),
    core: new THREE.MeshStandardMaterial({ map: textures.fk, emissive: 0xff9d2e, emissiveMap: textures.fk, emissiveIntensity: 0, color: 0x1a1206, metalness: 0.55, roughness: 0.35 }),
    tip: new THREE.MeshStandardMaterial({ color: 0x331a00, emissive: 0xffb84d, emissiveIntensity: 2, roughness: 0.35 }),
    scan: new THREE.MeshBasicMaterial({ color: 0xffc26b, transparent: true, opacity: 0 }),
    dot: new THREE.MeshBasicMaterial({ color: 0xffb84d }),
  }

  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const parts = { root, body, mats: M, meshList: [] }
  const add = (parent, mesh) => { parent.add(mesh); parts.meshList.push(mesh); return mesh }

  /* ── Head ── */
  const head = new THREE.Group()
  head.position.y = 0.5
  body.add(head)
  parts.head = head

  const skull = add(head, new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), M.white))
  skull.position.y = 0.28
  skull.scale.set(1, 0.9, 0.88)

  // gold crown band
  const crown = add(head, new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.028, 10, 48), M.gold))
  crown.position.y = 0.56
  crown.rotation.x = Math.PI / 2 - 0.35
  crown.scale.set(1, 0.88, 1)

  // glossy black visor + gold trim
  const visor = add(head, new THREE.Mesh(new THREE.SphereGeometry(0.54, 48, 32), M.visor))
  visor.position.set(0, 0.26, 0.3)
  visor.scale.set(0.82, 0.6, 0.5)
  const trim = add(head, new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.021, 10, 56), M.gold))
  trim.position.set(0, 0.26, 0.3)
  trim.scale.set(1.08, 0.78, 1)

  // glowing amber eyes (pill spheres) + gold brows
  const eyeGeo = new THREE.SphereGeometry(0.07, 24, 18)
  const mkEye = (side) => {
    const g = new THREE.Group()
    g.position.set(side * 0.17, 0.34, 0.55)
    const eye = add(g, new THREE.Mesh(eyeGeo, M.eye))
    eye.scale.set(1, 1.5, 0.45)
    const brow = add(g, new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.11, 4, 10), M.gold))
    brow.position.set(0, 0.15, -0.09)
    brow.rotation.z = Math.PI / 2 - side * 0.28
    head.add(g)
    return g
  }
  parts.eyeL = mkEye(-1)
  parts.eyeR = mkEye(1)

  // smile mouth (torus arc centred at bottom)
  const mouth = add(head, new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 28, Math.PI * 0.85), M.mouth))
  mouth.position.set(0, 0.13, 0.545)
  mouth.rotation.z = Math.PI * 1.075
  parts.mouth = mouth

  // visor boot scanline
  const scan = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.032, 0.014), M.scan)
  scan.position.set(0, 0.58, 0.57)
  head.add(scan)
  parts.scan = scan

  // thinking dots (replace eyes visually while loading)
  const dots = new THREE.Group()
  dots.position.set(0, 0.34, 0.56)
  parts.dots = []
  for (let i = -1; i <= 1; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), M.dot)
    d.position.x = i * 0.1
    dots.add(d)
    parts.dots.push(d)
  }
  dots.visible = false
  head.add(dots)
  parts.dotsGroup = dots

  // ear pods
  for (const side of [-1, 1]) {
    const pod = new THREE.Group()
    pod.position.set(side * 0.58, 0.28, 0)
    const shell = add(pod, new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 28), M.gold))
    shell.rotation.z = Math.PI / 2
    const cap = add(pod, new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.055, 24), M.joint))
    cap.rotation.z = Math.PI / 2
    cap.position.x = side * 0.07
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), M.tip)
    dot.position.x = side * 0.105
    pod.add(dot)
    head.add(pod)
  }

  // antenna with pulsing tip
  const antenna = new THREE.Group()
  antenna.position.set(0.26, 0.72, -0.04)
  antenna.rotation.z = -0.28
  const stem = add(antenna, new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.36, 10), M.goldDark))
  stem.position.y = 0.18
  const base = add(antenna, new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), M.gold))
  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 14), M.tip)
  tipBall.position.y = 0.39
  antenna.add(tipBall)
  head.add(antenna)
  parts.tipBall = tipBall

  /* ── Neck + torso ── */
  const neckRing = add(body, new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 12, 32), M.gold))
  neckRing.position.y = 0.46
  neckRing.rotation.x = Math.PI / 2

  const torso = add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.47, 0.78, 36), M.white))
  torso.position.y = 0.0
  torso.scale.set(1, 1, 0.74)

  const shoulderBar = add(body, new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 6, 14), M.gold))
  shoulderBar.position.y = 0.34
  shoulderBar.rotation.z = Math.PI / 2

  const chest = add(body, new THREE.Mesh(new THREE.SphereGeometry(0.3, 36, 24), M.whiteSoft))
  chest.position.set(0, 0.1, 0.15)
  chest.scale.set(1.08, 0.95, 0.52)

  // glowing FK chest core
  const coreRing = add(body, new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.028, 12, 40), M.gold))
  coreRing.position.set(0, 0.08, 0.32)
  const coreDisc = add(body, new THREE.Mesh(new THREE.CircleGeometry(0.122, 36), M.core))
  coreDisc.position.set(0, 0.08, 0.325)
  const coreLight = new THREE.PointLight(0xffa63d, 0, 2.4, 2)
  coreLight.position.set(0, 0.08, 0.55)
  body.add(coreLight)
  parts.coreLight = coreLight

  // abdomen rings
  for (const [y, r] of [[-0.26, 0.39], [-0.37, 0.35]]) {
    const ring = add(body, new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 10, 40), M.joint))
    ring.position.y = y
    ring.rotation.x = Math.PI / 2
    ring.scale.set(1, 0.74, 1)
  }

  // backpack
  const pack = add(body, new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.17), M.whiteSoft))
  pack.position.set(0, 0.04, -0.31)
  const packStripe = add(body, new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.06, 0.18), M.gold))
  packStripe.position.set(0, 0.16, -0.31)

  /* ── Thruster ── */
  const housing = add(body, new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.24, 28), M.joint))
  housing.position.y = -0.55
  parts.thrustGlowMat = new THREE.MeshBasicMaterial({ color: 0xffa63d, transparent: true, opacity: 0.25 })
  const thrustDisc = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), parts.thrustGlowMat)
  thrustDisc.position.y = -0.68
  thrustDisc.rotation.x = Math.PI / 2
  body.add(thrustDisc)
  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures.glow, color: 0xffb84d, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }))
  glowSprite.position.y = -0.78
  glowSprite.scale.set(0.7, 0.7, 1)
  body.add(glowSprite)
  parts.thrustSprite = glowSprite

  /* ── Arms ── */
  const mkHand = (side) => {
    const hand = new THREE.Group()
    const palm = add(hand, new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 16), M.white))
    palm.scale.set(1, 1.15, 0.55)
    for (let i = -1; i <= 1; i++) {
      const finger = add(hand, new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.065, 4, 10), M.whiteSoft))
      finger.position.set(i * 0.052, -0.13, 0.015)
      finger.rotation.x = 0.45
      const tip = add(hand, new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), M.gold))
      tip.position.set(i * 0.052, -0.175, 0.045)
    }
    const thumb = add(hand, new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.055, 4, 10), M.whiteSoft))
    thumb.position.set(side * 0.095, -0.05, 0.03)
    thumb.rotation.z = side * 0.9
    return hand
  }

  const mkArm = (side) => {
    const shoulder = new THREE.Group()
    shoulder.position.set(side * 0.48, 0.3, 0)
    shoulder.rotation.z = side * 0.18
    const ball = add(shoulder, new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 18), M.gold))
    const upper = add(shoulder, new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 6, 16), M.white))
    upper.position.y = -0.19
    const elbow = add(shoulder, new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), M.goldDark))
    elbow.position.y = -0.35
    const fore = new THREE.Group()
    fore.position.y = -0.35
    fore.rotation.x = -0.32 // gentle elbow bend, hands float slightly forward
    shoulder.add(fore)
    const foreMesh = add(fore, new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.17, 6, 16), M.white))
    foreMesh.position.y = -0.16
    const wrist = add(fore, new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 8, 20), M.gold))
    wrist.position.y = -0.3
    wrist.rotation.x = Math.PI / 2
    const hand = mkHand(side)
    hand.position.y = -0.38
    fore.add(hand)
    body.add(shoulder)
    return { shoulder, fore }
  }
  const armL = mkArm(-1)
  const armR = mkArm(1)
  parts.armL = armL
  parts.armR = armR

  /* ── Ground shadow blob + shockwave ring (not raycast targets) ── */
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.05),
    new THREE.MeshBasicMaterial({ map: textures.shadow, transparent: true, opacity: 0.45, depthWrite: false })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -1.18
  root.add(shadow)
  parts.shadow = shadow

  const shock = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.032, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0xe8c37a, transparent: true, opacity: 0, depthWrite: false })
  )
  shock.rotation.x = Math.PI / 2
  shock.position.y = -1.08
  shock.visible = false
  root.add(shock)
  parts.shock = shock

  return parts
}

export default function RobotScene({
  active = true,
  entranceKey = 0,
  reenterKey = 0,
  spinKey = 0,
  skipKey = 0,
  robotState = 'idle',
  reducedMotion = false,
  onGreeting,
  onEntered,
  onSpinComplete,
  onFail,
}) {
  const mountRef = useRef(null)
  const live = useRef({ active, entranceKey, reenterKey, spinKey, skipKey, robotState, reducedMotion, onGreeting, onEntered, onSpinComplete, onFail })
  live.current = { active, entranceKey, reenterKey, spinKey, skipKey, robotState, reducedMotion, onGreeting, onEntered, onSpinComplete, onFail }

  useEffect(() => {
    const container = mountRef.current
    if (!container) return
    const L = () => live.current

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      L().onFail?.()
      return
    }
    if (!renderer) { L().onFail?.(); return }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.06
    renderer.domElement.className = 'fk-robot-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 220 / 260, 0.1, 60)
    camera.position.set(0, 0.02, 5.5)
    camera.lookAt(0, 0, 0)

    const pmrem = new THREE.PMREMGenerator(renderer)
    let envRT = null
    try {
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
      scene.environment = envRT.texture
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.5
    } catch { /* environment is a reflection nicety, never fatal */ }

    scene.add(new THREE.AmbientLight(0xffe9c9, 0.35))
    const key = new THREE.DirectionalLight(0xffd9a0, 2.4)
    key.position.set(3.5, 4, 4)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0xc9a96e, 3.2)
    rim.position.set(-4, 2, -3.5)
    scene.add(rim)
    const fill = new THREE.DirectionalLight(0xfff4e0, 0.5)
    fill.position.set(-2, -1, 4)
    scene.add(fill)

    const textures = { glow: makeGlowTexture(), shadow: makeShadowTexture(), fk: makeFKTexture() }
    const P = buildRobot(textures)
    P.root.visible = false
    P.root.position.set(-1.85, 0.5, 1.5)
    scene.add(P.root)

    // Enters BIG from the left foreground, sweeping right and shrinking
    // as it settles into its corner slot.
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.85, 0.5, 1.5),
      new THREE.Vector3(-0.95, 0.32, -0.3),
      new THREE.Vector3(0.55, -0.25, -1.6),
      new THREE.Vector3(0, 0.02, 0),
    ])

    const resize = () => {
      const w = container.clientWidth || 220
      const h = container.clientHeight || 260
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    const pointer = { x: 0, y: 0, cx: -9999, cy: -9999, seen: false }
    const onPointerMove = (e) => {
      pointer.x = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1)
      pointer.y = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1)
      pointer.cx = e.clientX
      pointer.cy = e.clientY
      pointer.seen = true
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const clock = new THREE.Clock()

    // animation state
    let rafId = 0
    let phase = L().reducedMotion ? 'idle' : 'waiting'
    let enterStart = -1
    let shockStart = -1
    let spinStart = -1
    let reenterStart = -1
    let greeted = false
    let enteredFired = false
    let hoverAmt = 0
    let nextBlink = 3
    let blinkStart = -10
    let nextGlance = 7
    let glanceUntil = -1
    const seen = { entrance: L().entranceKey, reenter: L().reenterKey, spin: L().spinKey, skip: L().skipKey }

    if (L().entranceKey > 0 && !L().reducedMotion) {
      // Remounted after the grand entrance already played (scroll return):
      // settle straight into idle, replaying only the short re-entry rise.
      phase = 'idle'
      P.root.visible = true
      P.root.position.set(0, 0.02, 0)
      P.mats.eye.emissiveIntensity = 2.2
      P.mats.mouth.emissiveIntensity = 2.0
      P.mats.core.emissiveIntensity = 1.8
      P.coreLight.intensity = 0.7
      reenterStart = 0.01
    }

    if (L().reducedMotion) {
      P.root.visible = true
      P.root.position.set(0, 0, 0)
      P.mats.eye.emissiveIntensity = 2.2
      P.mats.mouth.emissiveIntensity = 2.0
      P.mats.core.emissiveIntensity = 1.8
      P.coreLight.intensity = 0.7
    }

    const finishEnter = () => {
      phase = 'idle'
      P.body.scale.set(1, 1, 1)
      P.body.rotation.set(0, 0, 0)
      P.root.position.set(0, 0.02, 0)
      P.root.rotation.set(0, 0, 0)
      P.armR.shoulder.rotation.z = 0.18
      P.armR.fore.rotation.z = 0
      P.scan.material.opacity = 0
      if (!enteredFired) { enteredFired = true; L().onEntered?.() }
      if (!greeted) { greeted = true; L().onGreeting?.() }
    }

    const fireShock = (now) => {
      shockStart = now
      P.shock.visible = true
    }

    const tmpV = new THREE.Vector3()

    const tick = () => {
      rafId = requestAnimationFrame(tick)
      const { active, robotState: state, reducedMotion: reduced } = L()
      if (!active || document.hidden) return
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime

      /* ── key-driven triggers ── */
      if (L().entranceKey !== seen.entrance) {
        seen.entrance = L().entranceKey
        if (seen.entrance > 0 && phase === 'waiting') {
          if (reduced) {
            P.root.visible = true
            finishEnter()
          } else {
            phase = 'enter'
            enterStart = t
            P.root.visible = true
            sound.playRobotEntrance()
          }
        }
      }
      if (L().skipKey !== seen.skip) {
        seen.skip = L().skipKey
        if (seen.skip > 0 && phase === 'enter') finishEnter()
      }
      if (L().reenterKey !== seen.reenter) {
        seen.reenter = L().reenterKey
        if (seen.reenter > 0 && phase === 'idle' && !reduced) reenterStart = t
      }
      if (L().spinKey !== seen.spin) {
        seen.spin = L().spinKey
        if (seen.spin > 0 && phase === 'idle') {
          if (reduced) L().onSpinComplete?.()
          else spinStart = t
        }
      }

      const thinking = state === 'thinking'
      const answering = state === 'answering'
      const isError = state === 'error'

      /* ── grand entrance ── */
      if (phase === 'enter') {
        const et = t - enterStart
        const p = clamp(et / 2.15, 0, 1)
        curve.getPoint(easeInOut(p), tmpV)
        P.root.position.copy(tmpV)
        const bank = Math.sin(p * Math.PI)
        P.body.rotation.z = bank * -0.38
        P.body.rotation.y = bank * 0.42 // yawed into the left-to-right flight direction
        P.body.rotation.x = bank * 0.12
        // thruster blaze during flight
        const flick = 0.9 + Math.sin(t * 47) * 0.08 + Math.sin(t * 31) * 0.06
        P.thrustSprite.material.opacity = 0.85 * flick
        const gs = (0.9 + bank * 0.5) * flick
        P.thrustSprite.scale.set(gs, gs * 1.5, 1)
        P.thrustGlowMat.opacity = 0.75
        P.shadow.material.opacity = 0.12 + p * 0.3

        if (p >= 1 && shockStart < 0) fireShock(t)
        if (et > 2.15) {
          const s = et - 2.15
          const squash = Math.exp(-3.2 * s) * Math.cos(s * 13) * 0.085
          P.body.scale.set(1 + squash * 0.55, 1 - squash, 1 + squash * 0.55)
        }
        // visor boot + eye flicker + core light-up
        const bt = et - 2.3
        if (bt > 0 && bt < 0.55) {
          P.scan.material.opacity = 0.95
          P.scan.position.y = 0.58 - (bt / 0.55) * 0.5
        } else if (bt >= 0.55) {
          P.scan.material.opacity = 0
        }
        if (bt > 0.2 && bt < 0.62) {
          P.mats.eye.emissiveIntensity = Math.sin(t * 43) > 0 ? 2.6 : 0.15
        } else if (bt >= 0.62) {
          P.mats.eye.emissiveIntensity = 2.2
          P.mats.mouth.emissiveIntensity = bt > 0.75 ? 2.0 : 0
          P.mats.core.emissiveIntensity = clamp((bt - 0.2) / 0.5, 0, 1) * 1.9
          P.coreLight.intensity = clamp((bt - 0.2) / 0.5, 0, 1) * 0.8
        }
        // wave + greeting
        const wt = et - 2.75
        if (wt > 0 && wt < 0.95) {
          if (!greeted && wt > 0.12) { greeted = true; L().onGreeting?.() }
          P.armR.shoulder.rotation.z = 2.3
          P.armR.fore.rotation.z = 0.35 + Math.sin(wt * 16) * 0.5
        }
        if (et >= 3.55) finishEnter()
      } else if (phase === 'idle') {
        /* ── idle life ── */
        let yOff = reduced ? 0 : Math.sin(t * 1.35) * 0.045
        let rise = 1
        if (reenterStart >= 0) {
          const rp = clamp((t - reenterStart) / 0.6, 0, 1)
          const e = easeOut(rp)
          yOff -= (1 - e) * 0.4
          rise = 0.9 + e * 0.1
          if (rp >= 1) reenterStart = -1
        }
        P.root.position.set(0, 0.02 + yOff, 0)
        P.root.scale.setScalar(rise)
        P.body.scale.set(1, reduced ? 1 : 1 + Math.sin(t * 1.35) * 0.012, 1)
        P.body.rotation.z = 0
        P.body.rotation.y = 0
        P.shadow.material.opacity = 0.45

        // hover raycast (lean-in + smile)
        let hovering = false
        if (pointer.seen && !reduced) {
          const rect = renderer.domElement.getBoundingClientRect()
          if (pointer.cx >= rect.left && pointer.cx <= rect.right && pointer.cy >= rect.top && pointer.cy <= rect.bottom) {
            ndc.set(((pointer.cx - rect.left) / rect.width) * 2 - 1, -(((pointer.cy - rect.top) / rect.height) * 2 - 1))
            raycaster.setFromCamera(ndc, camera)
            hovering = raycaster.intersectObjects(P.meshList, false).length > 0
          }
        }
        hoverAmt += ((hovering ? 1 : 0) - hoverAmt) * Math.min(1, dt * 7)
        P.body.position.z = hoverAmt * 0.22
        P.body.rotation.x = hoverAmt * 0.07

        // head/eye cursor follow (clamped) with occasional portrait glance
        let yawT = reduced ? 0 : clamp(pointer.x * 0.45, -0.45, 0.45)
        let pitchT = reduced ? 0 : clamp(pointer.y * 0.26, -0.26, 0.28)
        if (!reduced && t > nextGlance) { glanceUntil = t + 1.4; nextGlance = t + 6 + Math.random() * 5 }
        if (t < glanceUntil) { yawT = -0.42; pitchT = 0.04 }
        if (isError) { yawT = 0; pitchT = 0.16 }
        const k = Math.min(1, dt * 5.5)
        P.head.rotation.y += (yawT - P.head.rotation.y) * k
        P.head.rotation.x += (pitchT - P.head.rotation.x) * k
        P.head.rotation.z += (((isError ? 0.2 : 0) - hoverAmt * 0.07) - P.head.rotation.z) * k
        P.eyeL.position.x = -0.17 + yawT * 0.055
        P.eyeR.position.x = 0.17 + yawT * 0.055
        P.eyeL.position.y = 0.34 - pitchT * 0.045
        P.eyeR.position.y = 0.34 - pitchT * 0.045

        // blinking
        if (!reduced && t > nextBlink) { blinkStart = t; nextBlink = t + 2.2 + Math.random() * 3.4 }
        const bp = (t - blinkStart) / 0.22
        const eyeScale = bp >= 0 && bp < 1 ? 1 - Math.sin(bp * Math.PI) * 0.88 : 1

        // eyes / mouth by state
        if (thinking) {
          P.dotsGroup.visible = true
          P.eyeL.visible = P.eyeR.visible = false
          P.dots.forEach((d, i) => { d.position.y = Math.sin(t * 7 - i * 1.1) * 0.022 })
          P.mats.eye.emissiveIntensity = 1.4
          P.coreLight.intensity = 0.55 + Math.sin(t * 9) * 0.4
          P.mats.core.emissiveIntensity = 1.3 + Math.sin(t * 9) * 0.9
        } else {
          P.dotsGroup.visible = false
          P.eyeL.visible = P.eyeR.visible = true
          P.eyeL.scale.y = P.eyeR.scale.y = eyeScale * (reduced ? 1 : 1)
          P.mats.eye.emissiveIntensity = isError ? 1.1 : 2.2
          P.mats.core.emissiveIntensity = 1.75 + (reduced ? 0 : Math.sin(t * 2.2) * 0.3)
          P.coreLight.intensity = 0.7
        }
        if (answering) {
          P.mouth.scale.set(1, 1 + Math.abs(Math.sin(t * 15)) * 1.1, 1)
        } else {
          const ms = 1 + hoverAmt * 0.22
          P.mouth.scale.set(ms, ms, 1)
        }
        P.mats.mouth.emissiveIntensity = answering ? 2.3 : (isError ? 0.9 : 2.0)

        // antenna pulse + thruster idle glow
        P.mats.tip.emissiveIntensity = reduced ? 1.8 : 1.7 + Math.sin(t * 3.1) * 1.1
        const tg = reduced ? 0.2 : 0.22 + Math.sin(t * 2.6) * 0.05
        P.thrustSprite.material.opacity = tg
        P.thrustGlowMat.opacity = tg * 0.9

        // arm sway (skip right arm while it is still raised after the wave)
        P.armL.shoulder.rotation.x = reduced ? 0 : Math.sin(t * 1.35) * 0.07
        P.armR.shoulder.rotation.x = reduced ? 0 : Math.sin(t * 1.35 + 1.2) * 0.06
        const rz = 0.18 + hoverAmt * 0.12
        P.armR.shoulder.rotation.z += (rz - P.armR.shoulder.rotation.z) * Math.min(1, dt * 4)
        P.armR.fore.rotation.z += (0 - P.armR.fore.rotation.z) * Math.min(1, dt * 4)

        // click spin
        if (spinStart >= 0) {
          const sp = clamp((t - spinStart) / 0.7, 0, 1)
          P.root.rotation.y = easeInOut(sp) * Math.PI * 2
          if (sp >= 1) { spinStart = -1; P.root.rotation.y = 0; L().onSpinComplete?.() }
        }
      }

      /* ── shockwave ring ── */
      if (shockStart >= 0) {
        const sp = clamp((t - shockStart) / 0.8, 0, 1)
        const sc = 0.25 + sp * 2.3
        P.shock.scale.set(sc, sc, sc)
        P.shock.material.opacity = (1 - sp) * 0.85
        if (sp >= 1) { shockStart = -1; P.shock.visible = false }
      }

      renderer.render(scene, camera)
    }
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose()
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
        for (const m of mats) {
          for (const key of ['map', 'emissiveMap']) {
            if (m[key]) m[key].dispose()
          }
          m.dispose()
        }
      })
      Object.values(textures).forEach((tex) => tex.dispose())
      if (envRT) envRT.texture.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div ref={mountRef} className="fk-robot-canvas-wrap" aria-hidden="true" />
}
