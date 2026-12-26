// Web Audio API Procedural Sound Engine
// Zero external audio files — instant, high-fidelity, low-latency, and cross-platform

class SoundEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private compressor: DynamicsCompressorNode | null = null
  private isMuted: boolean = false
  private hasUnlocked: boolean = false
  private introGain: GainNode | null = null

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        this.unlock()
        window.removeEventListener('pointerdown', unlockAudio)
        window.removeEventListener('keydown', unlockAudio)
        window.removeEventListener('touchstart', unlockAudio)
      }
      window.addEventListener('pointerdown', unlockAudio, { passive: true })
      window.addEventListener('keydown', unlockAudio, { passive: true })
      window.addEventListener('touchstart', unlockAudio, { passive: true })
    }
  }

  private initCtx() {
    if (this.ctx) return
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new AudioContextClass()

      // Master dynamics compressor to eliminate any harshness
      this.compressor = this.ctx.createDynamicsCompressor()
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime)
      this.compressor.knee.setValueAtTime(30, this.ctx.currentTime)
      this.compressor.ratio.setValueAtTime(8, this.ctx.currentTime)
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime)
      this.compressor.release.setValueAtTime(0.2, this.ctx.currentTime)

      // Master gain node
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.setValueAtTime(0.65, this.ctx.currentTime)

      // Dedicated intro bus so intro audio can be silenced cleanly on handoff
      this.introGain = this.ctx.createGain()
      this.introGain.gain.setValueAtTime(1.0, this.ctx.currentTime)

      this.introGain.connect(this.masterGain)
      this.masterGain.connect(this.compressor)
      this.compressor.connect(this.ctx.destination)
    } catch {
      // AudioContext not supported or blocked
    }
  }

  public unlock() {
    this.initCtx()
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        this.hasUnlocked = true
      }).catch(() => {})
    } else if (this.ctx) {
      this.hasUnlocked = true
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.65, this.ctx.currentTime)
    }
    return this.isMuted
  }

  public getMuted(): boolean {
    return this.isMuted
  }

  /**
   * Crisp, delicate micro-click for buttons and links
   * Free of any low-frequency knock or thud
   */
  public playButtonClick(pitchMultiplier: number = 1.0) {
    if (this.isMuted) return
    this.unlock()
    if (!this.ctx || !this.masterGain) return

    const now = this.ctx.currentTime

    // High-precision gentle glass tick (1800Hz - 2200Hz) — pure, soft, no knock
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1900 * pitchMultiplier, now)
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.02)

    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.025)
  }

  /**
   * Robotic entrance: servo sweep rising as the robot flies in, a soft
   * landing thud on settle, then a visor-boot chirp. Silent unless the
   * AudioContext is already running (browser autoplay policy).
   */
  public playRobotEntrance() {
    if (this.isMuted) return
    this.initCtx()
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return

    const now = this.ctx.currentTime

    // Servo sweep (sawtooth through a sweeping bandpass)
    const osc = this.ctx.createOscillator()
    const oscGain = this.ctx.createGain()
    const bp = this.ctx.createBiquadFilter()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(70, now)
    osc.frequency.exponentialRampToValueAtTime(540, now + 1.5)
    bp.type = 'bandpass'
    bp.Q.value = 7
    bp.frequency.setValueAtTime(420, now)
    bp.frequency.exponentialRampToValueAtTime(2400, now + 1.5)
    oscGain.gain.setValueAtTime(0.0, now)
    oscGain.gain.linearRampToValueAtTime(0.11, now + 0.25)
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9)
    osc.connect(bp)
    bp.connect(oscGain)
    oscGain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 1.95)

    // Underlying servo hum
    const sub = this.ctx.createOscillator()
    const subGain = this.ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(55, now)
    sub.frequency.exponentialRampToValueAtTime(118, now + 1.5)
    subGain.gain.setValueAtTime(0.0, now)
    subGain.gain.linearRampToValueAtTime(0.07, now + 0.3)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85)
    sub.connect(subGain)
    subGain.connect(this.masterGain)
    sub.start(now)
    sub.stop(now + 1.9)

    // Landing thud on settle (~2.15s in, matching the flight path)
    const landAt = now + 2.15
    const thud = this.ctx.createOscillator()
    const thudGain = this.ctx.createGain()
    thud.type = 'square'
    thud.frequency.setValueAtTime(165, landAt)
    thud.frequency.exponentialRampToValueAtTime(52, landAt + 0.18)
    thudGain.gain.setValueAtTime(0.16, landAt)
    thudGain.gain.exponentialRampToValueAtTime(0.001, landAt + 0.22)
    thud.connect(thudGain)
    thudGain.connect(this.masterGain)
    thud.start(landAt)
    thud.stop(landAt + 0.25)

    // Visor-boot chirp right after landing
    const chirpAt = now + 2.35
    const chirp = this.ctx.createOscillator()
    const chirpGain = this.ctx.createGain()
    chirp.type = 'sine'
    chirp.frequency.setValueAtTime(880, chirpAt)
    chirp.frequency.exponentialRampToValueAtTime(1320, chirpAt + 0.12)
    chirpGain.gain.setValueAtTime(0.0, chirpAt)
    chirpGain.gain.linearRampToValueAtTime(0.09, chirpAt + 0.02)
    chirpGain.gain.exponentialRampToValueAtTime(0.001, chirpAt + 0.18)
    chirp.connect(chirpGain)
    chirpGain.connect(this.masterGain)
    chirp.start(chirpAt)
    chirp.stop(chirpAt + 0.2)
  }

  /**
   * Ethereal ascending crystalline pop & dissolve sound for skill chips
   */
  public playSkillPop() {
    if (this.isMuted) return
    this.unlock()
    if (!this.ctx || !this.masterGain) return

    const now = this.ctx.currentTime

    // 1. Warm ascending bubble pop (420Hz -> 980Hz)
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(420, now)
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.11)

    gain.gain.setValueAtTime(0.0, now)
    gain.gain.linearRampToValueAtTime(0.30, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.15)

    // 2. Soft golden crystalline harmonic ping (1480Hz)
    const shimmer = this.ctx.createOscillator()
    const shimmerGain = this.ctx.createGain()
    shimmer.type = 'sine'
    shimmer.frequency.setValueAtTime(1480, now + 0.02)
    shimmer.frequency.exponentialRampToValueAtTime(2200, now + 0.12)

    shimmerGain.gain.setValueAtTime(0.0, now)
    shimmerGain.gain.linearRampToValueAtTime(0.12, now + 0.03)
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15)

    shimmer.connect(shimmerGain)
    shimmerGain.connect(this.masterGain)
    shimmer.start(now + 0.02)
    shimmer.stop(now + 0.16)
  }

  /**
   * Shimmering harp-like ascending pentatonic chord sweep when Replaying/Resetting skills
   */
  public playSkillReplay() {
    if (this.isMuted) return
    this.unlock()
    if (!this.ctx || !this.masterGain) return

    const now = this.ctx.currentTime
    // Warm golden pentatonic notes: D4, F#4, A4, B4, D5, F#5, A5
    const frequencies = [293.66, 369.99, 440.00, 493.88, 587.33, 739.99, 880.00]

    frequencies.forEach((freq, idx) => {
      const delay = idx * 0.038
      const noteTime = now + delay

      const osc = this.ctx!.createOscillator()
      const gain = this.ctx!.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, noteTime)

      gain.gain.setValueAtTime(0.0, noteTime)
      gain.gain.linearRampToValueAtTime(0.20, noteTime + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.45)

      osc.connect(gain)
      gain.connect(this.masterGain!)
      osc.start(noteTime)
      osc.stop(noteTime + 0.5)
    })
  }

  /**
   * Soft, airy cinematic swish/whoosh when intro typography glides in
   */
  public playSwish(intensity: number = 1.0) {
    if (this.isMuted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return

    const now = this.ctx.currentTime
    const dur = 0.14
    const bufSize = Math.floor(this.ctx.sampleRate * dur)
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const noise = this.ctx.createBufferSource()
    noise.buffer = buffer

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.setValueAtTime(1.8, now)
    filter.frequency.setValueAtTime(420, now)
    filter.frequency.exponentialRampToValueAtTime(2200, now + dur * 0.45)
    filter.frequency.exponentialRampToValueAtTime(650, now + dur)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.14 * intensity, now + dur * 0.35)
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(this.introGain || this.masterGain)
    noise.start(now)
    noise.stop(now + dur + 0.01)
  }

  /**
   * Realistic glass fracture & cascading shard scatter (noise burst + crisp glass partials)
   */
  public playGlassShatter() {
    if (this.isMuted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return

    const now = this.ctx.currentTime

    // 1. Initial crisp glass-crack noise transient
    const crackDur = 0.18
    const crackBuf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * crackDur), this.ctx.sampleRate)
    const crackData = crackBuf.getChannelData(0)
    for (let i = 0; i < crackData.length; i++) {
      const env = Math.pow(1 - i / crackData.length, 2.8)
      crackData[i] = (Math.random() * 2 - 1) * env
    }

    const crackSrc = this.ctx.createBufferSource()
    crackSrc.buffer = crackBuf

    const hp = this.ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.setValueAtTime(1800, now)

    const crackGain = this.ctx.createGain()
    crackGain.gain.setValueAtTime(0.42, now)
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + crackDur)

    crackSrc.connect(hp)
    hp.connect(crackGain)
    crackGain.connect(this.introGain || this.masterGain)
    crackSrc.start(now)

    // 2. Cascading falling glass shard tinkles (staggered over ~0.45s)
    const shardCount = 14
    for (let i = 0; i < shardCount; i++) {
      const t = now + 0.02 + Math.pow(i / shardCount, 1.3) * 0.42 + Math.random() * 0.03
      const freq = 2600 + Math.random() * 4400
      const osc = this.ctx.createOscillator()
      const g = this.ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      osc.frequency.exponentialRampToValueAtTime(freq * (0.88 + Math.random() * 0.08), t + 0.09)

      const amp = 0.045 * (1 - i / (shardCount * 1.4))
      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(amp, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.08 + Math.random() * 0.06)

      osc.connect(g)
      g.connect(this.introGain || this.masterGain)
      osc.start(t)
      osc.stop(t + 0.16)
    }
  }

  /**
   * Smoothly silence all intro audio once the full name disappears and live portfolio appears
   */
  public stopIntro() {
    if (!this.ctx || !this.introGain) return
    const now = this.ctx.currentTime
    this.introGain.gain.cancelScheduledValues(now)
    this.introGain.gain.setValueAtTime(this.introGain.gain.value, now)
    this.introGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06)
  }

  public resetIntroBus() {
    if (!this.ctx || !this.introGain) return
    const now = this.ctx.currentTime
    this.introGain.gain.cancelScheduledValues(now)
    this.introGain.gain.setValueAtTime(1.0, now)
  }

  // Deprecated/removed starting sounds (no-op to prevent any start or scroll audio)
  public playStampImpact() {}
  public playOrbActivate() {}
  public playPortraitGather() {}
  public playParticleScatter() {}
  public playSandErase() {}
}

// Singleton export
export const sound = new SoundEngine()
export default sound
