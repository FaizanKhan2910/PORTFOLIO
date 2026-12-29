'use client'
import { useEffect, useRef, useState } from 'react'
import { useIsMobile } from '../hooks/useIsMobile'
import MobileMenu from './MobileMenu'
import { sound } from '../utils/sound'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

const NAV_LINKS = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' },
]

const DUST = Array.from({ length: 26 }).map((_, i) => {
  const angle = (i / 26) * Math.PI * 2
  const edge = i % 4
  // target positions around the capsule outline (percent)
  let tx, ty
  if (edge === 0) { tx = (i / 26) * 100; ty = 2 }
  else if (edge === 1) { tx = 98; ty = ((i % 7) / 7) * 100 }
  else if (edge === 2) { tx = 100 - ((i % 7) / 7) * 100; ty = 98 }
  else { tx = 2; ty = 100 - ((i % 6) / 6) * 100 }
  return {
    i,
    sx: 50 + Math.cos(angle) * (60 + (i % 5) * 12),
    sy: 50 + Math.sin(angle) * (60 + (i % 5) * 12),
    tx,
    ty,
    s: 2 + (i % 3),
    d: (i % 10) * 0.03,
  }
})

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [showEmail, setShowEmail] = useState(false)
  const [active, setActive] = useState('')
  const [hovered, setHovered] = useState(false)
  const [mounted, setMounted] = useState(false)
  // Scroll/mouse-driven visuals write straight to the DOM via refs — no
  // React state updates (and no re-renders) inside scroll/mousemove handlers.
  const progressRef = useRef(null)
  const spotRef = useRef(null)
  const scrolledRef = useRef(false)
  const isMobile = useIsMobile()
  const pathname = usePathname()
  const router = useRouter()
  const navRef = useRef(null)
  const linkRefs = useRef({})

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    const nav = navRef.current
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        const s = window.scrollY > 40
        if (s !== scrolledRef.current) {
          scrolledRef.current = s
          setScrolled(s)
          if (nav) nav.dataset.scrolled = s ? '1' : '0'
        }
        const doc = document.documentElement
        const max = doc.scrollHeight - window.innerHeight
        const pr = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${pr})`
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onResize = () => setShowEmail(window.innerWidth >= 1180)
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Active section (scroll spy)
  useEffect(() => {
    if (pathname !== '/') return
    const ids = ['about', 'work', 'dsa', 'contact']
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) })
    }, { rootMargin: '-25% 0px -55% 0px', threshold: 0 })
    ids.forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [pathname])

  const handleNavClick = (id) => {
    sound.playButtonClick()
    setActive(id)
    if (pathname !== '/') router.push(`/#${id}`)
    else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  const onNavMouseMove = (e) => {
    const nav = navRef.current
    if (!nav) return
    const r = nav.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * 100
    const y = ((e.clientY - r.top) / r.height) * 100
    if (spotRef.current) {
      spotRef.current.style.background = `radial-gradient(180px circle at ${x}% ${y}%, rgba(212,175,55,0.22), rgba(212,175,55,0.06) 35%, transparent 70%)`
      spotRef.current.style.opacity = '1'
    }
    // magnetic links
    Object.values(linkRefs.current).forEach((el) => {
      if (!el) return
      const br = el.getBoundingClientRect()
      const dx = e.clientX - (br.left + br.width / 2)
      const dy = e.clientY - (br.top + br.height / 2)
      const dist = Math.hypot(dx, dy)
      const pull = dist < 90 ? (1 - dist / 90) * 4 : 0
      el.style.transform = `translate(${dx * pull * 0.06}px, ${dy * pull * 0.06}px)`
    })
  }
  const onNavMouseLeave = () => {
    if (spotRef.current) spotRef.current.style.opacity = '0'
    setHovered(false)
    Object.values(linkRefs.current).forEach((el) => { if (el) el.style.transform = 'translate(0,0)' })
  }

  const navH = isMobile ? 56 : (scrolled ? 52 : 64)
  const navWStyle = undefined // CSS controls width
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <>
      <nav
        ref={navRef}
        className={`fk-nav-panel${hovered ? ' is-hovered' : ''}`}
        aria-label="Primary"
        data-scrolled={scrolled ? '1' : '0'}
        onMouseMove={onNavMouseMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={onNavMouseLeave}
        style={{
          position: 'fixed',
          top: isMobile ? 'calc(10px + env(safe-area-inset-top, 0px))' : '14px',
          left: 0,
          right: 0,
          marginInline: 'auto',
          zIndex: 100,
          padding: isMobile ? '0 14px' : '0 22px',
          boxSizing: 'border-box',
          display: isMobile ? 'flex' : 'grid',
          gridTemplateColumns: isMobile ? undefined : '1fr auto 1fr',
          alignItems: 'center',
          justifyContent: isMobile ? 'space-between' : undefined,
          gap: isMobile ? '10px' : '16px',
          background: 'rgba(10,10,11,0.62)',
          backdropFilter: 'blur(18px) saturate(120%)',
          WebkitBackdropFilter: 'blur(18px) saturate(120%)',
          border: '1px solid rgba(212,175,55,0.22)',
          borderRadius: '20px',
          overflow: 'hidden',
          transition: 'width 0.5s cubic-bezier(0.22,1,0.36,1), height 0.5s cubic-bezier(0.22,1,0.36,1), box-shadow 0.35s ease, border-color 0.35s ease, background 0.35s ease',
        }}
      >
        {/* Orbiting beam border */}
        <span aria-hidden="true" className="fk-nav-beam" />
        {/* Cursor spotlight */}
        <span aria-hidden="true" ref={spotRef} className="fk-nav-spot" style={{ opacity: 0 }} />

        {/* Gold dust assembly (mount only) */}
        {mounted && !reduce && (
          <span aria-hidden="true" className="fk-nav-dust">
            {DUST.map((p) => (
              <span key={p.i} className="fk-nav-dust-p" style={{
                width: p.s, height: p.s,
                left: `calc(${p.tx}% - ${p.s / 2}px)`,
                top: `calc(${p.ty}% - ${p.s / 2}px)`,
                ['--sx']: `${(p.sx - p.tx) * 0.8}px`,
                ['--sy']: `${(p.sy - p.ty) * 0.8}px`,
                animationDelay: `${p.d}s`,
              }} />
            ))}
          </span>
        )}

        <style dangerouslySetInnerHTML={{ __html: `
          .fk-nav-panel { width: min(1100px, calc(100% - 48px)); height: 64px; box-shadow: 0 0 0 1px rgba(212,175,55,0.08), 0 10px 40px rgba(0,0,0,0.45), 0 0 28px rgba(212,175,55,0.10); }
          .fk-nav-panel[data-scrolled="1"] { width: min(680px, calc(100% - 48px)); height: 52px; }
          .fk-nav-panel.is-hovered { box-shadow: 0 0 0 1px rgba(212,175,55,0.18), 0 14px 50px rgba(0,0,0,0.5), 0 0 40px rgba(212,175,55,0.22), 0 0 90px rgba(212,175,55,0.10); border-color: rgba(212,175,55,0.38); }
          @media (max-width: 767px) {
            .fk-nav-panel, .fk-nav-panel[data-scrolled="1"] { width: calc(100% - 24px) !important; height: 56px !important; }
          }
          /* orbiting beam */
          .fk-nav-beam { position:absolute; inset:-1px; border-radius:20px; padding:1px; pointer-events:none; background: conic-gradient(from var(--beam-angle,0deg), transparent 0%, transparent 20%, rgba(255,236,180,0.0) 30%, rgba(245,215,120,0.95) 35%, rgba(212,175,55,0.25) 42%, transparent 50%, transparent 100%); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: fk-beam-spin 5.5s linear infinite; opacity:0.9; }
          @property --beam-angle { syntax: '<angle>'; initial-value: 0deg; inherits: false; }
          @keyframes fk-beam-spin { to { --beam-angle: 360deg; } }
          /* fallback for browsers without @property */
          @supports not (background: paint(a)) {
            .fk-nav-beam { background: conic-gradient(from 0deg, transparent 0%, transparent 20%, rgba(245,215,120,0.9) 35%, rgba(212,175,55,0.15) 42%, transparent 50%, transparent 100%); animation: fk-beam-spin-fallback 5.5s linear infinite; }
            @keyframes fk-beam-spin-fallback { to { transform: rotate(360deg); } }
          }
          .fk-nav-spot { position:absolute; inset:0; pointer-events:none; transition: opacity 0.25s ease; }
          .fk-nav-dust { position:absolute; inset:0; pointer-events:none; z-index:0; }
          .fk-nav-dust-p { position:absolute; border-radius:50%; background: radial-gradient(circle, #F6E3A2 0%, #D4AF37 70%, transparent 100%); box-shadow: 0 0 8px rgba(212,175,55,0.9); opacity:0; animation: fk-dust 1.1s cubic-bezier(0.16,1,0.3,1) forwards; }
          @keyframes fk-dust {
            0% { opacity:0; transform: translate(var(--sx), var(--sy)) scale(0.4); }
            30% { opacity:1; }
            100% { opacity:0; transform: translate(0,0) scale(1); }
          }
          .fk-nav-logo { position:relative; z-index:2; opacity:0; animation: fk-logo-in 0.8s ease forwards; animation-delay: 0.55s; }
          @keyframes fk-logo-in { from { opacity:0; transform: translateY(6px); filter: blur(4px);} to { opacity:1; transform: translateY(0); filter: blur(0);} }
          .fk-nav-link { position:relative; z-index:2; transition: color 0.25s ease, transform 0.18s ease, text-shadow 0.25s ease; will-change: transform; }
          .fk-nav-link:hover { color: #E8D39A !important; text-shadow: 0 0 18px rgba(212,175,55,0.35); }
          .fk-nav-link .fk-pill { position:absolute; left:10%; right:10%; bottom:-8px; height:2px; border-radius:2px; background: linear-gradient(90deg, transparent, #D4AF37, transparent); box-shadow: 0 0 10px rgba(212,175,55,0.8); transform: scaleX(0); opacity:0; transition: transform 0.35s cubic-bezier(0.22,1,0.36,1), opacity 0.25s ease; }
          .fk-nav-link.is-active { color: #F0E6C8 !important; }
          .fk-nav-link.is-active .fk-pill { transform: scaleX(1); opacity:1; }
          .fk-nav-progress { position:absolute; left:0; bottom:0; height:2px; width:100%; transform-origin: left center; transform: scaleX(0); background: linear-gradient(90deg, #A97C2A, #F2D98A, #D4AF37); box-shadow: 0 0 12px rgba(212,175,55,0.9); z-index:3; }
          .fk-nav-cta { transition: all 0.28s ease; }
          .fk-nav-cta:hover { background: rgba(212,175,55,0.14) !important; border-color: rgba(212,175,55,0.85) !important; color: #F3E3B3 !important; box-shadow: 0 0 18px rgba(212,175,55,0.28); transform: translateY(-1px); }
          @media (prefers-reduced-motion: reduce) {
            .fk-nav-beam, .fk-nav-dust-p, .fk-nav-logo { animation: none !important; opacity: 1 !important; }
            .fk-nav-panel, .fk-nav-link, .fk-nav-cta, .fk-nav-progress { transition: none !important; }
          }
        ` }} />

        {/* scroll progress */}
        <span aria-hidden="true" ref={progressRef} className="fk-nav-progress" />

        {/* Left: FK */}
        <div style={{ display: 'flex', alignItems: 'center', justifySelf: isMobile ? undefined : 'start', minWidth: 0 }}>
          <Link
            href="/"
            className="fk-nav-logo"
            style={{
              fontFamily: 'var(--font-space)',
              fontSize: '22px',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #F6E7B6 0%, #D4AF37 55%, #B8893A 130%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              letterSpacing: '2px',
              textDecoration: 'none',
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}
          >
            FK
          </Link>
        </div>

        {isMobile ? (
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-haspopup="dialog"
            style={{
              background: 'none', border: '1px solid rgba(212,175,55,0.28)',
              color: '#D4AF37', fontSize: '18px',
              minWidth: '44px', minHeight: '44px', borderRadius: '12px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', position: 'relative', zIndex: 2,
            }}
          >
            ☰
          </button>
        ) : (
          <>
            {/* Center: ABOUT / WORK / CONTACT */}
            <div style={{ display: 'flex', gap: '30px', alignItems: 'center', justifySelf: 'center', position: 'relative', zIndex: 2 }}>
              {NAV_LINKS.map((item) => (
                <button
                  key={item.id}
                  ref={(el) => { linkRefs.current[item.id] = el }}
                  onClick={() => handleNavClick(item.id)}
                  className={`fk-nav-link${active === item.id ? ' is-active' : ''}`}
                  style={{
                    ...{
                      background: 'none', border: 'none',
                      fontFamily: 'var(--font-space)', fontSize: '12px', letterSpacing: '2px',
                      textTransform: 'uppercase', color: '#A8A39E', cursor: 'pointer', padding: '8px 2px',
                      whiteSpace: 'nowrap',
                    },
                  }}
                >
                  {item.label}
                  <span className="fk-pill" />
                </button>
              ))}
            </div>

            {/* Right: email (if fits) / DSA / RESUME */}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifySelf: 'end', position: 'relative', zIndex: 2, minWidth: 0 }}>
              {showEmail && !scrolled && (
                <a
                  href="mailto:fk6307672466@email.com"
                  style={{ fontFamily: 'var(--font-space)', fontSize: '11px', letterSpacing: '0.4px', color: '#8F8A86', textDecoration: 'none', whiteSpace: 'nowrap', marginRight: '8px', transition: 'color 0.25s ease' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#D4AF37'}
                  onMouseLeave={e => e.currentTarget.style.color = '#8F8A86'}
                >
                  fk6307672466@email.com
                </a>
              )}

              <button
                ref={(el) => { linkRefs.current.dsa = el }}
                onClick={() => handleNavClick('dsa')}
                className={`fk-nav-link fk-nav-cta${active === 'dsa' ? ' is-active' : ''}`}
                style={{
                  fontFamily: 'var(--font-space)', fontSize: '11px', letterSpacing: '1.8px',
                  textTransform: 'uppercase', color: '#D4AF37', background: 'rgba(212,175,55,0.04)',
                  border: '1px solid rgba(212,175,55,0.30)', borderRadius: '10px',
                  padding: scrolled ? '8px 12px' : '9px 14px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap',
                }}
              >
                <span>DSA</span>
                <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#D4AF37', boxShadow: '0 0 8px rgba(212,175,55,0.9)', flexShrink: 0 }} />
                <span className="fk-pill" />
              </button>

              <a
                ref={(el) => { linkRefs.current.resume = el }}
                href="/resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="fk-nav-link fk-nav-cta"
                style={{
                  fontFamily: 'var(--font-space)', fontSize: '11px', letterSpacing: '1.8px',
                  textTransform: 'uppercase', color: '#D4AF37', textDecoration: 'none',
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: scrolled ? '8px 12px' : '9px 14px',
                  border: '1px solid rgba(212,175,55,0.30)', borderRadius: '10px',
                  background: 'rgba(212,175,55,0.04)', whiteSpace: 'nowrap',
                }}
              >
                Resume
                <span style={{ fontSize: '10px', lineHeight: 1 }}>↗</span>
              </a>
            </div>
          </>
        )}
      </nav>

      <MobileMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  )
}
