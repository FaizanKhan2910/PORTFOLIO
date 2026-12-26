'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { sound } from '../utils/sound'

const VERTEX_SHADER = `
attribute vec2 q, g;
attribute vec4 r;
attribute float amb;
attribute vec3 pc;
uniform float t, fade, dpr, dot;
uniform vec2 res, m;
varying vec3 col;
varying float a;

float ease(float x) {
  x = clamp(x, 0., 1.);
  return 1. - pow(1. - x, 4.);
}

void main() {
  float R = min(res.x, res.y);

  /* 1. Accretion disk spiraling into the singularity */
  float rad = R * (.08 + pow(r.x, 1.6) * .75);
  float ang = r.y * 6.283 + t * (.6 + 90. / (rad + 30.)) + t * t * .5;
  float fall = 1. - smoothstep(.6, 2.3, t);
  vec3 d = vec3(cos(ang) * rad, sin(ang) * rad * .32, sin(ang) * rad * .8) * fall;
  d.xy = mat2(.95, .3, -.3, .95) * d.xy;

  /* 2. Supernova explosion outward in 3D sphere */
  float th = r.z * 6.283;
  float ph = acos(2. * r.w - 1.);
  vec3 dir = vec3(sin(ph) * cos(th), sin(ph) * sin(th), cos(ph));
  float b = ease((t - 2.4) / 1.3);
  vec3 p = mix(d, dir * R * (.35 + r.x * .8), b);

  /* 3. Assemble into FAIZAN KHAN with twisting stagger */
  float k = clamp((t - 3.3 - (q.x / res.x + .5) * .9 - r.y * .4) / 1.6, 0., 1.);
  k = k < .5 ? 4. * k * k * k : 1. - pow(-2. * k + 2., 3.) / 2.;
  vec3 goal = vec3(q, (r.z - .5) * 14.);
  if (amb > .5) goal = vec3(dir.xy * R * 1.3, dir.z * R);
  float sw = (1. - k) * k * 4.;
  p = mix(p, goal, k);
  p.xy += vec2(-p.y, p.x) * sw * .35;
  p.xy += vec2(sin(t * 2. + r.y * 40.), cos(t * 1.7 + r.x * 40.)) * 1.2 * k;

  /* Interactive pointer repulsion in 3D */
  vec2 away = p.xy - m;
  float push = smoothstep(115., 0., length(away)) * k;
  p.xy += normalize(away + .001) * push * 70.;
  p.z += push * 120.;

  /* 4. FAIZAN KHAN morphs directly into the portrait / body */
  float n = clamp((t - 6.8 - (q.x / res.x + .5) * .55 - r.w * .55) / 2.0, 0., 1.);
  n = n * n * (3. - 2. * n);
  float sw2 = sin(n * 3.14159);
  float tw = sw2 * (2.5 + r.x * 2.);
  vec3 body = vec3(g, 0.);
  if (amb > .5) body = goal;
  vec3 v = mix(p, body, n);
  v.x += sin(tw + r.y * 6.283) * sw2 * R * .22;
  v.z += cos(tw + r.y * 6.283) * sw2 * R * .35;
  v.y += (r.z - .5) * sw2 * 90.;
  p = v;

  /* 3D Perspective projection */
  float f = 900.;
  float s = f / max(f - p.z, 1.);
  gl_Position = vec4(p.xy * s / (res * .5), 0., 1.);
  if (p.z > f - 40.) gl_Position.x = 9.;
  gl_PointSize = clamp(mix(1. + r.w * 1.3, dot, n * (1. - amb)) * s * dpr + push, 1., 14.);

  /* Specular champagne-gold shine + hot core coloring */
  float shine = pow(max(0., 1. - abs(q.x / res.x - (mod(t * .45, 2.4) - 1.2)) * 7.), 2.) * k;
  col = mix(vec3(.85, .55, .18), vec3(1., .9, .65), r.x);
  col = mix(col, vec3(1., .35, .15), (1. - b) * smoothstep(R * .35, R * .08, rad));
  col += shine * .7 + push * .4;
  col = mix(col, pc + shine * (1. - n) + push * .3, n * (1. - amb));
  a = (amb > .5 ? .28 : mix(.62, .96, n)) * fade * smoothstep(0., .5, t);
}
`

const FRAGMENT_SHADER = `
precision mediump float;
varying vec3 col;
varying float a;
void main() {
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(col, a * smoothstep(.5, .1, d));
}
`

export default function Loader({ onRevealStart, onComplete }) {
  const canvasRef = useRef(null)
  const flashRef = useRef(null)
  const finishedRef = useRef(false)
  const onRevealStartRef = useRef(onRevealStart)
  const onCompleteRef = useRef(onComplete)
  onRevealStartRef.current = onRevealStart
  onCompleteRef.current = onComplete

  const [fadingOut, setFadingOut] = useState(false)
  const [showSkip, setShowSkip] = useState(false)

  const finishIntro = useCallback((skipped = false) => {
    if (finishedRef.current) return
    finishedRef.current = true
    sound.stopIntro()

    // Signal (once) that the intro is over — natural finish or skip alike.
    // The AI assistant listens for this and still waits until the visitor
    // has scrolled ~80% past the hero before appearing. The window flag
    // covers the case where the assistant mounts after this fires.
    window.fkIntroDone = true
    window.dispatchEvent(new CustomEvent('fk-ai-intro-done'))

    setFadingOut(true)
    onRevealStartRef.current?.()

    setTimeout(() => {
      onCompleteRef.current?.()
    }, skipped ? 400 : 1150)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      finishIntro(true)
      return
    }

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
    if (!gl) {
      finishIntro(true)
      return
    }

    // Compile shader program
    const program = gl.createProgram()
    const compile = (type, src) => {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      gl.attachShader(program, sh)
      return sh
    }
    compile(gl.VERTEX_SHADER, VERTEX_SHADER)
    compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    gl.linkProgram(program)
    gl.useProgram(program)

    const uniforms = {}
    ;['t', 'fade', 'dpr', 'dot', 'res', 'm'].forEach((name) => {
      uniforms[name] = gl.getUniformLocation(program, name)
    })

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    ;[
      ['q', 2, 0],
      ['r', 4, 8],
      ['amb', 1, 24],
      ['g', 2, 28],
      ['pc', 3, 36],
    ].forEach(([name, size, offset]) => {
      const loc = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 48, offset)
    })

    gl.enable(gl.BLEND)
    gl.clearColor(0, 0, 0, 1)

    let W = window.innerWidth
    let H = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let N = 0
    let ptSize = 2
    let startTime = 0
    let rafId = 0
    let pointerX = 1e5
    let pointerY = 1e5
    let disposed = false
    let resizeTimer = null
    let skipTimer = null

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = '/hero/faizan-cutout.png'

    const buildGeometry = () => {
      if (disposed || !img.width || !img.height) return
      W = window.innerWidth
      H = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(W * dpr)
      canvas.height = Math.floor(H * dpr)

      // 1. Rasterize FAIZAN KHAN into particle target points
      const txtCanvas = document.createElement('canvas')
      txtCanvas.width = W
      txtCanvas.height = H
      const tctx = txtCanvas.getContext('2d', { willReadFrequently: true })
      const lines = W / H < 1.3 ? ['FAIZAN', 'KHAN'] : ['FAIZAN KHAN']
      const fontFamily = '"Space Grotesk", sans-serif'
      tctx.font = `700 100px ${fontFamily}`
      const maxLineW = Math.max(...lines.map((l) => tctx.measureText(l).width))
      const fontSize = Math.min((100 * W * 0.86) / Math.max(maxLineW, 1), H * 0.24)
      tctx.font = `700 ${fontSize}px ${fontFamily}`
      tctx.textAlign = 'center'
      tctx.textBaseline = 'middle'
      tctx.fillStyle = '#fff'
      lines.forEach((line, i) => {
        tctx.fillText(line, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fontSize * 1.15)
      })

      const tData = tctx.getImageData(0, 0, W, H).data
      const textPts = []
      const step = 2
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          if (tData[(y * W + x) * 4 + 3] > 128) {
            textPts.push([x - W / 2, H / 2 - y])
          }
        }
      }

      // 2. Sample body/portrait pixels from /hero/faizan-cutout.png
      const iw = img.width
      const ih = img.height
      const imgCanvas = document.createElement('canvas')
      imgCanvas.width = iw
      imgCanvas.height = ih
      const ictx = imgCanvas.getContext('2d', { willReadFrequently: true })
      ictx.drawImage(img, 0, 0)
      const iData = ictx.getImageData(0, 0, iw, ih).data

      const bodyIndices = []
      for (let j = 0; j < iw * ih; j++) {
        const aVal = iData[j * 4 + 3]
        const lum = Math.max(iData[j * 4], iData[j * 4 + 1], iData[j * 4 + 2])
        if (aVal > 110 && lum > 14) {
          bodyIndices.push(j)
        }
      }

      const isMob = W < 768
      N = isMob ? 32000 : 80000
      // Match live ParticlePortrait sizing & vertical centering seamlessly
      const tgtH = isMob ? Math.min(H * 0.72, 520) : Math.min(H * 0.92, 880)
      const sc = tgtH / ih
      ptSize = Math.max(1.3, sc * Math.sqrt(Math.max(bodyIndices.length, 1) / (N * 0.92)) * 1.45)

      const data = new Float32Array(N * 12)
      for (let i = 0; i < N; i++) {
        const p = textPts[(Math.random() * textPts.length) | 0] || [0, 0]
        const j = bodyIndices[(Math.random() * bodyIndices.length) | 0] || 0
        const bx = (j % iw) + Math.random() - 0.5 - iw / 2
        const by = ih - ((j / iw) | 0) + Math.random() - 0.5 - ih / 2
        data.set(
          [
            p[0] + Math.random() * 2 - 1,
            p[1] + Math.random() * 2 - 1,
            Math.random(),
            Math.random(),
            Math.random(),
            Math.random(),
            i < N * 0.08 ? 1 : 0,
            bx * sc,
            by * sc,
            iData[j * 4] / 255,
            iData[j * 4 + 1] / 255,
            iData[j * 4 + 2] / 255,
          ],
          i * 12
        )
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const onPointerMove = (ev) => {
      pointerX = ev.clientX - W / 2
      pointerY = H / 2 - ev.clientY
    }
    const onPointerUp = (ev) => {
      if (ev.pointerType !== 'mouse') pointerX = 1e5
    }
    const onPointerLeave = () => {
      pointerX = 1e5
    }
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(buildGeometry, 180)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('resize', onResize)

    const renderFrame = (now) => {
      if (disposed) return
      const t = (now - startTime) / 1000

      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.blendFunc(gl.SRC_ALPHA, t > 7.6 ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE)
      gl.uniform2f(uniforms.res, W, H)
      gl.uniform2f(uniforms.m, pointerX, pointerY)
      gl.uniform1f(uniforms.dpr, dpr)
      gl.uniform1f(uniforms.dot, ptSize)

      // Motion-blur echo trails during supernova explosion & word assembly
      const echoes = t > 2.3 && t < 5.4 ? 3 : 0
      for (let i = echoes; i >= 0; i--) {
        gl.uniform1f(uniforms.t, t - i * 0.022)
        gl.uniform1f(uniforms.fade, 1 - i * 0.24)
        gl.drawArrays(gl.POINTS, 0, N)
      }

      // Supernova flash
      if (flashRef.current) {
        flashRef.current.style.opacity =
          t > 2.35 ? String(Math.max(0, 1 - (t - 2.35) * 1.8)) : '0'
      }

      // The AI assistant is intentionally NOT triggered during the intro —
      // it only appears after the intro finishes and the visitor has
      // scrolled past the hero (see ai/AIAssistant.tsx).

      // Once FAIZAN KHAN has morphed into the portrait/body, smoothly hand off to live Hero
      if (t >= 9.05 && !finishedRef.current) {
        finishIntro(false)
      }

      if (!finishedRef.current || t < 10.6) {
        rafId = requestAnimationFrame(renderFrame)
      }
    }

    const fontReady =
      typeof document !== 'undefined' && document.fonts
        ? Promise.race([
            document.fonts.load('700 100px "Space Grotesk"'),
            new Promise((res) => setTimeout(res, 1200)),
          ])
        : Promise.resolve()

    const imgReady = new Promise((res) => {
      if (img.complete && img.naturalWidth > 0) return res()
      img.onload = () => res()
      img.onerror = () => res()
    })

    Promise.all([imgReady, fontReady]).then(() => {
      if (disposed) return
      buildGeometry()
      startTime = performance.now()
      skipTimer = setTimeout(() => setShowSkip(true), 1200)
      rafId = requestAnimationFrame(renderFrame)
    })

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      clearTimeout(resizeTimer)
      clearTimeout(skipTimer)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', onResize)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [finishIntro])

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000000',
        zIndex: 9990,
        overflow: 'hidden',
        opacity: fadingOut ? 0 : 1,
        transition: fadingOut ? 'opacity 1.1s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
        pointerEvents: fadingOut ? 'none' : 'auto',
      }}
    >
      {/* Pure WebGL Singularity Particle Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          touchAction: 'none',
          display: 'block',
        }}
      />

      {/* Supernova Radial Flash */}
      <div
        ref={flashRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'radial-gradient(circle, #ffffff, #e8b85a 25%, transparent 70%)',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />

      {/* Minimal Luxury Skip Intro Button */}
      <button
        type="button"
        onClick={() => finishIntro(true)}
        style={{
          position: 'fixed',
          right: '20px',
          top: 'calc(18px + env(safe-area-inset-top, 0px))',
          zIndex: 9998,
          fontFamily: 'var(--font-unbounded), var(--font-space), sans-serif',
          fontWeight: 300,
          fontSize: '11px',
          letterSpacing: '0.14em',
          color: '#f6e7c1',
          background: 'rgba(0, 0, 0, 0.55)',
          border: '1px solid rgba(201, 164, 92, 0.4)',
          borderRadius: '40px',
          padding: '10px 22px',
          cursor: 'pointer',
          opacity: showSkip && !fadingOut ? 0.85 : 0,
          pointerEvents: showSkip && !fadingOut ? 'auto' : 'none',
          transition: 'opacity 0.5s ease, background 0.2s ease, color 0.2s ease',
          backdropFilter: 'blur(8px)',
        }}
      >
        Skip intro
      </button>
    </div>
  )
}
