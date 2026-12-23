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
    if (loaded) {
      // Reveal on scroll
      const observer = new IntersectionObserver(
        (entries) => entries.forEach(e => {
          if (e.isIntersecting) e.target.classList.add('visible')
        }),
        { threshold: 0.1 }
      )
      document.querySelectorAll('.reveal').forEach(el => observer.observe(el))
      return () => observer.disconnect()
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
