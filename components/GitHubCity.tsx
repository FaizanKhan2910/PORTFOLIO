'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useIsMobile } from '../hooks/useIsMobile'

type Day = { date: string; count: number; level: number }

// [top, left, right] face colours for levels 0-4 (black and gold — site palette)
const COLORS = [
  ['#2A2519', '#171410', '#201B13'],
  ['#6B5520', '#3F3213', '#554319'],
  ['#9C7C2A', '#5E4A19', '#7D6322'],
  ['#D4AF37', '#80691F', '#A98B2C'],
  ['#FFE08A', '#A8893A', '#D9B450'],
]

// Placeholder shown only when the API can't be reached
const SAMPLE: Day[] = Array.from({ length: 365 }, (_, i) => {
  const level = (i * 7 + Math.floor(i / 5)) % 5
  return { date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), count: level * 3, level }
})

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function GitHubCity({ username = 'FaizanKhan2910' }: { username?: string }) {
  const [days, setDays] = useState<Day[]>([])
  const [total, setTotal] = useState(0)
  const [sample, setSample] = useState(false)
  const [active, setActive] = useState<Day | null>(null)
  const isMobile = useIsMobile()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const controller = new AbortController()
    setSample(false)
    fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json()
      })
      .then((data) => {
        setDays(data.contributions)
        setTotal(data.total.lastYear)
      })
      .catch((e) => {
        if (e.name === 'AbortError') return
        setDays(SAMPLE)
        setSample(true)
      })
    return () => controller.abort()
  }, [username])

  // Stats are calculated from the data itself (live only — hidden for sample)
  const stats = useMemo(() => {
    if (!days.length) return null
    let longest = 0
    let run = 0
    let busiest: Day = days[0]
    let sum = 0
    for (const d of days) {
      sum += d.count
      if (d.count > 0) {
        run += 1
        if (run > longest) longest = run
      } else {
        run = 0
      }
      if (d.count > busiest.count) busiest = d
    }
    return { total: total || sum, longest, busiest }
  }, [days, total])

  if (!days.length) {
    return (
      <p style={{ fontFamily: 'var(--font-space)', fontSize: '12px', letterSpacing: '1.5px', color: '#7A7572', textTransform: 'uppercase', textAlign: 'center', padding: '48px 0', margin: 0 }}>
        Loading contributions…
      </p>
    )
  }

  const offset = new Date(days[0].date).getUTCDay() // align first week
  const max = Math.max(1, ...days.map((d) => d.count))

  // Tooltip anchor (percent of the SVG viewBox) for the active building
  const tooltipPos = active
    ? (() => {
        const i = days.findIndex((d) => d.date === active.date)
        const week = Math.floor((i + offset) / 7)
        const weekday = (i + offset) % 7
        const bx = (week - weekday) * 8
        const by = (week + weekday) * 4.5
        const h = 2 + Math.sqrt(active.count / max) * 55
        return {
          left: `${Math.min(88, Math.max(12, ((bx + 60) / 490) * 100))}%`,
          top: `${Math.max(4, ((by - h - 4 + 70) / 345) * 100)}%`,
        }
      })()
    : null

  const statNum: React.CSSProperties = {
    fontFamily: 'var(--font-space)',
    fontSize: isMobile ? '22px' : '28px',
    fontWeight: 700,
    color: '#C9A96E',
    letterSpacing: '-1px',
    lineHeight: 1,
  }
  const statLabel: React.CSSProperties = {
    fontFamily: 'var(--font-space)',
    fontSize: '9px',
    letterSpacing: '2px',
    color: '#7A7572',
    textTransform: 'uppercase',
    marginTop: '5px',
  }

  return (
    <div
      style={{
        position: 'relative',
        marginTop: isMobile ? '24px' : '32px',
        borderRadius: '20px',
        border: '1px solid rgba(201,169,110,0.28)',
        background: 'linear-gradient(160deg, rgba(255,255,255,0.04) 0%, rgba(201,169,110,0.02) 55%, rgba(10,9,7,0.35) 100%)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
        padding: isMobile ? '26px 18px 20px' : '38px 48px 28px',
        overflow: 'hidden',
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        .fk-city-scroll { scrollbar-width: thin; scrollbar-color: rgba(201,169,110,0.45) transparent; }
        .fk-city-scroll::-webkit-scrollbar { height: 5px; }
        .fk-city-scroll::-webkit-scrollbar-track { background: transparent; }
        .fk-city-scroll::-webkit-scrollbar-thumb { background: rgba(201,169,110,0.45); border-radius: 4px; }
      ` }} />

      {/* Soft golden glow behind the city */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 75% 55% at 50% 78%, rgba(212,175,55,0.16) 0%, rgba(201,169,110,0.05) 45%, transparent 75%)',
          pointerEvents: 'none',
        }}
      />

      {/* Heading row */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: isMobile ? '14px' : '20px' }}>
        <div>
          <p style={{ fontFamily: 'var(--font-space)', fontSize: '11px', letterSpacing: '3px', color: '#C9A96E', textTransform: 'uppercase', margin: '0 0 8px' }}>
            GitHub Contribution
          </p>
          <h3 style={{ fontFamily: 'var(--font-space)', fontSize: isMobile ? '20px' : '26px', fontWeight: 700, letterSpacing: '-0.5px', color: '#F0ECE3', margin: 0, lineHeight: 1.2 }}>
            Built commit by commit
          </h3>
        </div>
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontFamily: 'var(--font-space)',
            fontSize: '11px',
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
            textDecoration: 'none',
            padding: '8px 18px',
            borderRadius: '6px',
            border: '1px solid #C9A96E',
            color: '#0C0C0E',
            background: '#C9A96E',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            whiteSpace: 'nowrap',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#D4B87E'; e.currentTarget.style.borderColor = '#D4B87E' }}
          onMouseLeave={(e) => { e.currentTarget.style.background = '#C9A96E'; e.currentTarget.style.borderColor = '#C9A96E' }}
        >
          GitHub
          <span style={{ fontSize: '10px', opacity: 0.8 }}>↗</span>
        </a>
      </div>

      {/* City — scrolls horizontally inside the panel on mobile, never the page */}
      <div
        className="fk-city-scroll"
        style={{
          position: 'relative',
          overflowX: isMobile ? 'auto' : 'visible',
          overflowY: 'hidden',
          WebkitOverflowScrolling: 'touch',
          overscrollBehaviorX: 'contain',
        }}
      >
        <div style={{ position: 'relative', width: isMobile ? '640px' : '100%' }}>
          {/* Hover/tap tooltip */}
          {active && tooltipPos && (
            <div
              style={{
                position: 'absolute',
                left: tooltipPos.left,
                top: tooltipPos.top,
                transform: 'translate(-50%, -130%)',
                background: 'rgba(12,12,14,0.94)',
                border: '1px solid rgba(212,175,55,0.55)',
                borderRadius: '8px',
                boxShadow: '0 0 18px rgba(212,175,55,0.35)',
                padding: '7px 12px',
                fontFamily: 'var(--font-space)',
                fontSize: '11px',
                letterSpacing: '0.4px',
                color: '#F0ECE3',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                zIndex: 5,
              }}
            >
              <strong style={{ color: '#E8C97E' }}>{active.count}</strong>{' '}
              {active.count === 1 ? 'contribution' : 'contributions'} · {formatDate(active.date)}
            </div>
          )}

          <svg
            viewBox="-60 -70 490 345"
            style={{ width: '100%', display: 'block', position: 'relative', zIndex: 1 }}
            role="img"
            aria-label={sample ? 'Sample contribution data' : `${total} GitHub contributions in the last year`}
          >
            {days.map((day, i) => {
              const week = Math.floor((i + offset) / 7)
              const weekday = (i + offset) % 7
              const x = (week - weekday) * 8
              const y = (week + weekday) * 4.5
              const h = 2 + Math.sqrt(day.count / max) * 55
              const [top, left, right] = COLORS[day.level] || COLORS[0]
              const isActive = active?.date === day.date
              return (
                <g key={day.date} transform={`translate(${x} ${y})`}>
                  <motion.g
                    initial={reduceMotion ? false : { scaleY: 0, opacity: 0 }}
                    whileInView={reduceMotion ? undefined : { scaleY: 1, opacity: 1 }}
                    viewport={{ once: true, margin: '-8% 0px' }}
                    transition={{ duration: 0.55, delay: week * 0.035, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      transformBox: 'fill-box',
                      originX: 0.5,
                      originY: 1,
                      cursor: 'pointer',
                      filter: isActive ? 'brightness(1.7) drop-shadow(0 0 5px rgba(255,224,138,0.9))' : undefined,
                    }}
                    onMouseEnter={() => setActive(day)}
                    onMouseLeave={() => setActive((cur) => (cur?.date === day.date ? null : cur))}
                    onClick={() => setActive((cur) => (cur?.date === day.date ? null : day))}
                  >
                    <title>{`${day.count} contributions on ${day.date}`}</title>
                    <path d={`M-7 0 L0 4 V${4 - h} L-7 ${-h} Z`} fill={left} />
                    <path d={`M7 0 L0 4 V${4 - h} L7 ${-h} Z`} fill={right} />
                    <path d={`M0 ${-4 - h} L7 ${-h} L0 ${4 - h} L-7 ${-h} Z`} fill={top} />
                  </motion.g>
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      {/* Stats (live data only) */}
      {!sample && stats && (
        <div style={{ position: 'relative', display: 'flex', gap: isMobile ? '24px' : '40px', flexWrap: 'wrap', justifyContent: isMobile ? 'center' : 'flex-start', marginTop: isMobile ? '16px' : '20px', textAlign: isMobile ? 'center' : 'left' }}>
          <div>
            <div style={statNum}>{stats.total.toLocaleString('en-US')}</div>
            <div style={statLabel}>Contribution</div>
          </div>
          <div>
            <div style={statNum}>{stats.longest}<span style={{ fontSize: '0.55em', color: '#C9A96E' }}> days</span></div>
            <div style={statLabel}>Longest streak</div>
          </div>
          <div>
            <div style={statNum}>{stats.busiest.count}</div>
            <div style={statLabel}>Busiest day · {formatDate(stats.busiest.date)}</div>
          </div>
        </div>
      )}

      {sample && (
        <figcaption style={{ position: 'relative', fontFamily: 'var(--font-space)', fontSize: '11px', letterSpacing: '1px', color: '#7A7572', textAlign: 'center', marginTop: '14px' }}>
          Sample data: live activity couldn’t load
        </figcaption>
      )}
    </div>
  )
}
