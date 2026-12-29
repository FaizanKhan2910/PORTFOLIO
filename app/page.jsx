'use client'
import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import Cursor from '@/components/Cursor'
import Loader from '@/components/Loader'
import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import About from '@/components/About'
import Work from '@/components/Work'
import Achievements from '@/components/Achievements'
import Stack from '@/components/Stack'
import Contact from '@/components/Contact'
import Footer from '@/components/Footer'
import DsaCard from '@/components/DsaCard'

const ParticlePortrait = dynamic(() => import('@/components/ParticlePortrait'), { ssr: false })

export default function Home() {
  const [loaded, setLoaded] = useState(false)
  const [introVisible, setIntroVisible] = useState(true)

  const handleRevealStart = useCallback(() => setLoaded(true), [])
  const handleIntroComplete = useCallback(() => setIntroVisible(false), [])

  useEffect(() => {
    if (!loaded) return
    let cancelled = false
    let tweens = []
    let observer = null

    const revealFallback = () => {
      observer = new IntersectionObserver(
        (entries) => entries.forEach(e => {
          if (e.isIntersecting) e.target.classList.add('visible')
        }),
        { threshold: 0.1 }
      )
      document.querySelectorAll('.reveal').forEach(el => observer.observe(el))
    }

    ;(async () => {
      const els = document.querySelectorAll('.reveal')
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        els.forEach(el => el.classList.add('visible'))
        return
      }
      try {
        const gsapMod = await import('gsap')
        const stMod = await import('gsap/ScrollTrigger')
        if (cancelled) return
        const gsap = gsapMod.default || gsapMod
        const ScrollTrigger = stMod.ScrollTrigger || stMod.default
        gsap.registerPlugin(ScrollTrigger)
        els.forEach(el => {
          tweens.push(gsap.fromTo(el,
            { opacity: 0, y: 24 },
            {
              opacity: 1, y: 0, duration: 0.9, ease: 'power2.out',
              scrollTrigger: { trigger: el, start: 'top 90%', once: true },
            }))
        })
        ScrollTrigger.refresh()
      } catch {
        if (!cancelled) revealFallback()
      }
    })()

    return () => {
      cancelled = true
      tweens.forEach(t => t.kill())
      if (observer) observer.disconnect()
    }
  }, [loaded])

  return (
    <>
      <Cursor />
      {introVisible && (
        <Loader
          onRevealStart={handleRevealStart}
          onComplete={handleIntroComplete}
        />
      )}
      <div style={{
        position: 'relative',
        zIndex: 1,
        opacity: loaded ? 1 : 0,
        transition: 'opacity 1.2s cubic-bezier(0.22, 1, 0.36, 1)',
        pointerEvents: loaded ? 'all' : 'none'
      }}>
        <Navbar />
        <ParticlePortrait isLoaded={loaded} skipIntroAssembly={true} />
        <Hero isLoaded={loaded} />
        <About />
        <Work />
        <Achievements />
        <Stack />
        <DsaCard />
        <Contact />
        <Footer />
      </div>
    </>
  )
}
