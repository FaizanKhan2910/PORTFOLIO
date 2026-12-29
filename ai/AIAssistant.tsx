"use client"

// ai/AIAssistant.tsx
// Faizan's AI assistant — streaming SSE responses, voice + microphone.
// The gold FK orb trigger stays hidden during the intro/hero and only
// springs in after the intro finishes and the visitor scrolls past the hero.

import React, { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import dynamic from "next/dynamic"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import "./assistant.css"
import {
  ASSISTANT_NAME,
  ASSISTANT_TAGLINE,
  GREETING,
  LIMITS,
} from "./config"
import { speakDeep, stopSpeaking } from "./voice"

// Lazy-loaded so Three.js never slows down the intro or first paint.
const RobotScene = dynamic(() => import("@/components/robot3d/RobotScene"), { ssr: false })

const CHAT_CHIPS: { label: string; query: string }[] = [
  { label: "Projects", query: "Tell me about Faizan's projects" },
  { label: "Hackathons", query: "Tell me about Faizan's hackathon wins" },
  { label: "Skills", query: "What is Faizan's technical skill stack?" },
  { label: "Resume", query: "Can I download Faizan's resume?" },
]

interface Message {
  id: number
  role: "user" | "assistant"
  content: string
  time: string
  streaming?: boolean // true while tokens are still arriving
}

// Extend window for SpeechRecognition across browsers
declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    SpeechRecognition: any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    webkitSpeechRecognition: any
    /** Set by components/Loader.jsx once the intro finishes or is skipped. */
    fkIntroDone?: boolean
  }
}

function getFormattedTime(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

function renderInlineMarkdown(str: string): React.ReactNode {
  // Support **bold** syntax
  const parts = str.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="fkai-highlight">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return part
  })
}

function FormattedContent({ text, isStreaming }: { text: string; isStreaming?: boolean }) {
  if (!text) return null

  // Split by double newlines into distinct paragraphs/blocks
  const blocks = text.split(/\n\s*\n/)

  return (
    <div className="fkai-formatted-content">
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim()
        if (!trimmed) return null

        const lines = trimmed.split("\n")
        // Check if all or multiple lines are bullet points or numbered items
        const isList = lines.length > 1 && lines.every((l) => /^\s*([•\-\*]|\d+[\.\)])\s+/.test(l))

        if (isList) {
          return (
            <ul key={bIdx} className="fkai-content-list">
              {lines.map((line, lIdx) => {
                const isNumbered = /^\s*\d+[\.\)]\s+/.test(line)
                const numberMatch = line.match(/^\s*(\d+)[\.\)]\s+/)
                const cleanLine = line.replace(/^\s*([•\-\*]|\d+[\.\)])\s+/, "")
                return (
                  <li key={lIdx} className="fkai-content-item">
                    {isNumbered ? (
                      <span className="fkai-number-badge">{numberMatch?.[1] || lIdx + 1}</span>
                    ) : (
                      <span className="fkai-bullet-dot">✦</span>
                    )}
                    <span>{renderInlineMarkdown(cleanLine)}</span>
                  </li>
                )
              })}
            </ul>
          )
        }

        return (
          <p key={bIdx} className="fkai-content-p">
            {lines.map((line, lIdx) => {
              const isBulletLine = /^\s*([•\-\*]|\d+[\.\)])\s+/.test(line)
              if (isBulletLine) {
                const isNumbered = /^\s*\d+[\.\)]\s+/.test(line)
                const numberMatch = line.match(/^\s*(\d+)[\.\)]\s+/)
                const cleanLine = line.replace(/^\s*([•\-\*]|\d+[\.\)])\s+/, "")
                return (
                  <span key={lIdx} className="fkai-content-item" style={{ marginTop: "4px" }}>
                    {isNumbered ? (
                      <span className="fkai-number-badge">{numberMatch?.[1] || lIdx + 1}</span>
                    ) : (
                      <span className="fkai-bullet-dot">✦</span>
                    )}
                    <span>{renderInlineMarkdown(cleanLine)}</span>
                  </span>
                )
              }
              return (
                <React.Fragment key={lIdx}>
                  {renderInlineMarkdown(line)}
                  {lIdx < lines.length - 1 && <br />}
                </React.Fragment>
              )
            })}
          </p>
        )
      })}
      {isStreaming && <span className="fkai-cursor">▍</span>}
    </div>
  )
}

// Robot face avatar (chat header + WebGL fallback) — a flat SVG echo of the
// 3D robot: white/gold helmet, black visor, glowing amber eyes and smile.
export function RobotAvatar({
  size = 56,
  className = "",
}: {
  size?: number
  className?: string
}) {
  return (
    <div
      className={`fkai-face ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" role="presentation">
        <defs>
          <linearGradient id="fk-face-helmet" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6efdd" />
            <stop offset="0.55" stopColor="#d9c9a3" />
            <stop offset="1" stopColor="#a8842f" />
          </linearGradient>
        </defs>
        <line x1="63" y1="11" x2="72" y2="4" stroke="#8a6d2f" strokeWidth="3" strokeLinecap="round" />
        <circle cx="74" cy="4" r="4" fill="#ffb84d" />
        <circle cx="8" cy="56" r="7" fill="#8a6d2f" />
        <circle cx="92" cy="56" r="7" fill="#8a6d2f" />
        <circle cx="50" cy="54" r="44" fill="url(#fk-face-helmet)" stroke="#c9a96e" strokeWidth="2" />
        <ellipse cx="50" cy="55" rx="31" ry="24" fill="#070708" stroke="#c9a96e" strokeWidth="2" />
        <ellipse cx="38" cy="43" rx="13" ry="6" fill="#ffffff" opacity="0.14" transform="rotate(-18 38 43)" />
        <ellipse cx="39" cy="51" rx="4.6" ry="7" fill="#ffb84d" />
        <ellipse cx="61" cy="51" rx="4.6" ry="7" fill="#ffb84d" />
        <path d="M41 62 Q50 69 59 62" stroke="#ffb84d" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  )
}

export default function AIAssistant() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    { id: 0, role: "assistant", content: GREETING, time: "" },
  ])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)

  // Mic state for voice typing on chat bar
  const [micActive, setMicActive] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null)

  // Speaker / Audio Output state — permanently OFF by default, turns ON only when clicked
  const [soundEnabled, setSoundEnabled] = useState(false)
  const soundEnabledRef = useRef(false)
  soundEnabledRef.current = soundEnabled

  // Restore voice preference from localStorage if previously enabled
  useEffect(() => {
    try {
      const saved = localStorage.getItem("fk_ai_voice_enabled")
      if (saved === "true") {
        setSoundEnabled(true)
        soundEnabledRef.current = true
      }
    } catch {
      /* ignore */
    }
  }, [])

  // Ref to always hold the latest sendMessage (avoids circular dep in startMic)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sendMessageRef = useRef<(text: string) => Promise<void>>(async () => {})

  // Visibility gates: the FAB only appears once the intro is over AND the
  // visitor has scrolled ~80% past the hero. It hides again on scroll-up.
  const [introDone, setIntroDone] = useState(false)
  const [heroActive, setHeroActive] = useState(false)
  const [robotMounted, setRobotMounted] = useState(false)
  const [grandKey, setGrandKey] = useState(0)
  const [reenterKey, setReenterKey] = useState(0)
  const [spinKey, setSpinKey] = useState(0)
  const [skipKey, setSkipKey] = useState(0)
  const [entrancePlaying, setEntrancePlaying] = useState(false)
  const [greeting, setGreeting] = useState(false)
  const [webglFailed, setWebglFailed] = useState(false)
  const [chatError, setChatError] = useState(false)
  const [portalReady, setPortalReady] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const grandPlayedRef = useRef(false)
  const prevHeroActiveRef = useRef(false)
  const focusTimerRef = useRef<number | null>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => { setPortalReady(true) }, [])

  // Move robot above footer when footer is visible — writes the CSS var
  // directly to the DOM (no React state updates during scroll).
  useEffect(() => {
    const footer = document.querySelector('footer')
    if (!footer) return
    let last = -1
    let rafId = 0
    const update = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        const r = footer.getBoundingClientRect()
        const overlap = Math.round(Math.max(0, window.innerHeight - r.top))
        if (overlap !== last) {
          last = overlap
          rootRef.current?.style.setProperty('--fk-footer-lift', `${overlap}px`)
        }
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const nextId = useRef(1)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // ── 1. INTRO GATE ──
  // On the home page the Loader dispatches "fk-ai-intro-done" (and sets
  // window.fkIntroDone) when the intro finishes naturally or is skipped.
  // Other pages have no intro, so the gate opens immediately.
  useEffect(() => {
    if (typeof window === "undefined") return
    if (window.location.pathname !== "/") {
      setIntroDone(true)
      return
    }
    if (window.fkIntroDone) {
      setIntroDone(true)
      return
    }
    const onDone = () => setIntroDone(true)
    window.addEventListener("fk-ai-intro-done", onDone, { once: true })
    return () => window.removeEventListener("fk-ai-intro-done", onDone)
  }, [])

  // ── 2. HERO/PORTRAIT VISIBILITY (IntersectionObserver + scroll fallback) ──
  // The robot only lives on the home hero, where the particle portrait is.
  // The scroll-based computation (same pattern Hero/ParticlePortrait use)
  // backs up the observer, which does not fire reliably in some browsers.
  useEffect(() => {
    if (typeof window === "undefined") return
    if (window.location.pathname !== "/") return
    const hero = document.getElementById("hero-wrapper")
    if (!hero) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => setHeroActive(e.intersectionRatio > 0.12))
      },
      { threshold: [0, 0.05, 0.12, 0.2, 0.35, 0.5] }
    )
    observer.observe(hero)

    let rafId = 0
    const updateFromScroll = () => {
      const rect = hero.getBoundingClientRect()
      const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0))
      setHeroActive(rect.height > 0 && visible / rect.height > 0.12)
    }
    const onScroll = () => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(updateFromScroll)
    }
    updateFromScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(rafId)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  // Mount the (lazy) 3D scene once intro is done; keep it visible on every section.
  useEffect(() => {
    if (introDone) setRobotMounted(true)
  }, [introDone])

  // ── 3. GRAND ENTRANCE — once per page load, ~800ms after intro done ──
  useEffect(() => {
    if (!introDone || grandPlayedRef.current) return
    const timer = window.setTimeout(() => {
      grandPlayedRef.current = true
      setEntrancePlaying(true)
      setGrandKey((k) => k + 1)
    }, 800)
    return () => window.clearTimeout(timer)
  }, [introDone])

  // ── 4. Keep robot visible across sections (no hide on hero exit). ──
  useEffect(() => {
    if (!introDone) return
    if (heroActive && !prevHeroActiveRef.current && grandPlayedRef.current) {
      setReenterKey((k) => k + 1)
    }
    prevHeroActiveRef.current = heroActive
  }, [heroActive, introDone])

  // Greeting bubble auto-hides after 6s
  useEffect(() => {
    if (!greeting) return
    const timer = window.setTimeout(() => setGreeting(false), 6000)
    return () => window.clearTimeout(timer)
  }, [greeting])

  const isVisible = introDone

  // Clear the pending input-focus timer on unmount
  useEffect(() => {
    return () => {
      if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current)
    }
  }, [])

  // ── 4. AUTO-SCROLL ──
  useEffect(() => {
    const el = listRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages, loading, open])

  // ── 5. ESCAPE KEY ──
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        stopSpeaking()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open])

  // ── 6. MICROPHONE — toggleable (click to turn OFF / ON) ──
  const stopMic = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.abort() } catch { /* ignore */ }
      try { recognitionRef.current.stop() } catch { /* ignore */ }
      recognitionRef.current = null
    }
    setMicActive(false)
  }, [])

  const startMic = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setMicError("Mic not supported in this browser")
      return
    }

    stopMic()

    const recognition = new SR()
    recognitionRef.current = recognition
    recognition.lang = "en-US"
    recognition.interimResults = true
    recognition.continuous = false
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setMicActive(true)
      setMicError(null)
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let transcript = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setInput(transcript)
    }

    recognition.onend = () => {
      setMicActive(false)
      // Auto-submit via ref to avoid circular dependency with sendMessage
      setInput((current) => {
        const trimmed = current.trim()
        if (trimmed) {
          setTimeout(() => void sendMessageRef.current(trimmed), 80)
        }
        return current
      })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      setMicActive(false)
      if (event.error === "not-allowed") {
        setMicError("Microphone permission denied")
      }
    }

    try {
      recognition.start()
    } catch { /* already running */ }
  }, [stopMic])

  // Mic button on chat bar: toggles voice typing
  const toggleMic = useCallback(() => {
    if (micActive) {
      stopMic()
    } else {
      setMicError(null)
      startMic()
    }
  }, [micActive, startMic, stopMic])

  // Header sound button: when clicked off, voice stops immediately and saves preference!
  const toggleSound = useCallback(() => {
    if (soundEnabled) {
      setSoundEnabled(false)
      soundEnabledRef.current = false
      stopSpeaking() // When off voice stops immediately!
      try {
        localStorage.setItem("fk_ai_voice_enabled", "false")
      } catch {
        /* ignore */
      }
    } else {
      setSoundEnabled(true)
      soundEnabledRef.current = true
      try {
        localStorage.setItem("fk_ai_voice_enabled", "true")
      } catch {
        /* ignore */
      }
    }
  }, [soundEnabled])

  // Stop any mic or speech when chat window closes
  useEffect(() => {
    if (!open) {
      stopMic()
      stopSpeaking()
    }
  }, [open, stopMic])

  const toggleOpen = useCallback(() => {
    if (open) {
      stopSpeaking()
      setOpen(false)
    } else {
      setOpen(true)
      setGreeting(false)
      setChatError(false)
      if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current)
      focusTimerRef.current = window.setTimeout(() => inputRef.current?.focus(), 250)
    }
  }, [open])

  const openChat = useCallback(() => {
    setOpen(true)
    setGreeting(false)
    setChatError(false)
    if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current)
    focusTimerRef.current = window.setTimeout(() => inputRef.current?.focus(), 250)
  }, [])

  // Robot/hit-area activation: skip the entrance if it is playing,
  // otherwise trigger the happy spin (chat opens when the spin completes).
  const handleRobotActivate = useCallback(() => {
    if (open) {
      toggleOpen()
      return
    }
    if (webglFailed) {
      openChat()
      return
    }
    if (entrancePlaying) {
      setSkipKey((k) => k + 1)
      return
    }
    setSpinKey((k) => k + 1)
  }, [open, toggleOpen, webglFailed, entrancePlaying, openChat])

  // ── 7. SEND MESSAGE — streaming SSE consumer ──
  const sendMessage = useCallback(
    async (rawText: string) => {
      const query = rawText.trim().slice(0, LIMITS.maxInputChars)
      if (!query || loading) return

      // Stop and restart mic so it doesn't pick up the TTS voice
      if (recognitionRef.current) {
        try { recognitionRef.current.stop() } catch { /* ignore */ }
      }

      const userMsg: Message = {
        id: nextId.current++,
        role: "user",
        content: query,
        time: getFormattedTime(),
      }

      const updatedHistory = [...messages, userMsg]
      setMessages(updatedHistory)
      setInput("")
      setLoading(true)
      setChatError(false)

      // Insert an empty streaming assistant bubble immediately
      const streamId = nextId.current++
      setMessages((prev) => [
        ...prev,
        {
          id: streamId,
          role: "assistant",
          content: "",
          time: "",
          streaming: true,
        },
      ])
      setLoading(false) // typing dots replaced by live bubble

      let fullReply = ""

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: updatedHistory
              .filter((m) => m.id !== 0)
              .map((m) => ({ role: m.role, content: m.content })),
          }),
        })

        if (!res.ok || !res.body) {
          throw new Error(`HTTP ${res.status}`)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ""

        // Stream loop — consume SSE chunks and update the live bubble
        outer: while (true) {
          const { value, done } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split("\n")
          buffer = lines.pop() ?? "" // keep incomplete last line

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed.startsWith("data:")) continue
            const jsonStr = trimmed.slice(5).trim()
            if (jsonStr === "[DONE]") break outer

            try {
              const parsed = JSON.parse(jsonStr) as { token?: string }
              const token = parsed.token ?? ""
              if (!token) continue

              fullReply += token

              // Update the streaming bubble token-by-token
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === streamId
                    ? { ...m, content: fullReply }
                    : m
                )
              )

              // Auto-scroll as tokens arrive
              if (listRef.current) {
                listRef.current.scrollTop = listRef.current.scrollHeight
              }
            } catch { /* malformed SSE chunk — skip */ }
          }
        }
      } catch (err) {
        console.error("Streaming error:", err)
        fullReply = "I'm sorry — something went wrong on my end and I couldn't load that answer. Please try again, or email Faizan at fk6307672466@email.com."
        setChatError(true)
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamId ? { ...m, content: fullReply } : m
          )
        )
      }

      // Finalise bubble — mark not streaming, add timestamp
      setMessages((prev) =>
        prev.map((m) =>
          m.id === streamId
            ? { ...m, content: fullReply, time: getFormattedTime(), streaming: false }
            : m
        )
      )

      // Speak response only if sound is enabled
      if (fullReply && soundEnabledRef.current) {
        speakDeep(fullReply)
      }
    },
    [messages, loading]
  )

  const lastMessage = messages[messages.length - 1]
  const robotState: "idle" | "thinking" | "answering" | "error" = chatError
    ? "error"
    : loading || (lastMessage?.streaming && !lastMessage.content)
      ? "thinking"
      : lastMessage?.streaming
        ? "answering"
        : "idle"

  // Keep ref in sync with latest sendMessage on every render
  sendMessageRef.current = sendMessage

  const ui = (
    <div className="fkai-root" ref={rootRef}>
      {/* WhatsApp-inspired Sci-Fi Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fkai-panel"
            role="dialog"
            aria-label={`${ASSISTANT_NAME} Chat Window`}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 22, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, y: 22, scale: 0.92 }}
            transition={reduceMotion ? { duration: 0.15 } : { type: "spring", stiffness: 340, damping: 28 }}
          >
            {/* Header */}
            <header className="fkai-head">
              <RobotAvatar size={42} />
              <div className="fkai-title">
                <strong>{ASSISTANT_NAME}</strong>
                <span>
                  <i className="fkai-dot" /> {ASSISTANT_TAGLINE}
                </span>
              </div>
              <div className="fkai-actions">
                {/* Single Voice Audio Button — when off voice stops immediately! */}
                <button
                  type="button"
                  className={`fkai-speaker-btn ${soundEnabled ? "sound-on" : "sound-muted"}`}
                  title={soundEnabled ? "Voice is ON (click so voice stops)" : "Voice is OFF (click to turn ON)"}
                  aria-label={soundEnabled ? "Mute voice speech" : "Unmute voice speech"}
                  onClick={toggleSound}
                >
                  {soundEnabled ? "🔊" : "🔇"}
                </button>

                <button
                  type="button"
                  className="fkai-icon-btn"
                  aria-label="Close assistant"
                  title="Close chat"
                  onClick={toggleOpen}
                >
                  ✕
                </button>
              </div>
            </header>

            {/* Message List */}
            <div className="fkai-list" ref={listRef} aria-live="polite">
              {messages.map((m) => (
                <div key={m.id} className={`fkai-row fkai-${m.role}`}>
                  <div className={`fkai-bubble ${m.streaming ? "fkai-streaming" : ""}`}>
                    <FormattedContent text={m.content} isStreaming={m.streaming} />
                    {m.time && !m.streaming && (
                      <span className="fkai-meta">
                        {m.time}
                        {m.role === "user" && <span className="fkai-ticks"> ✓✓</span>}
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {/* Typing Indicator — shown only briefly before first token */}
              {loading && (
                <div className="fkai-row fkai-assistant">
                  <div className="fkai-bubble fkai-typing" aria-label="Assistant is thinking">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              )}
            </div>

            {/* Predefined Quick Question Buttons */}
            <div className="fkai-chips" role="toolbar" aria-label="Predefined questions">
              {CHAT_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(chip.query)}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              className="fkai-form"
              onSubmit={(e) => {
                e.preventDefault()
                void sendMessage(input)
              }}
            >
              <input
                ref={inputRef}
                value={input}
                maxLength={LIMITS.maxInputChars}
                onChange={(e) => setInput(e.target.value)}
                placeholder={micActive ? "🎙️ Listening… speak now" : "Ask anything about Faizan..."}
                aria-label="Ask a question about Faizan Khan"
              />

              {/* Voice Typing Microphone Button on Chat Bar */}
              <button
                type="button"
                className={`fkai-input-mic-btn ${micActive ? "active" : ""}`}
                title={micActive ? "Listening (click to stop)" : "Voice typing (click to speak)"}
                aria-label={micActive ? "Stop microphone" : "Voice typing"}
                onClick={toggleMic}
              >
                {micActive ? "🎙️" : "🎤"}
              </button>

              <button
                type="submit"
                className="fkai-send-btn"
                aria-label="Send query"
                title="Send"
                disabled={loading || input.trim().length === 0}
              >
                ➤
              </button>
            </form>

            {/* Mic error banner */}
            {micError && (
              <div className="fkai-mic-error" role="alert">
                ⚠️ {micError}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3D robot — mounted lazily after the intro on the hero only;
          hidden (and rendering paused) when the hero scrolls away */}
      {robotMounted && (
        <>
          {entrancePlaying && (
            <>
              <div className="fk-robot-dim" aria-hidden="true" />
              <div className="fk-robot-spotlight" aria-hidden="true" />
            </>
          )}
          <div
            className={`fk-robot-wrap${isVisible ? "" : " is-hidden"}${open ? " is-open" : ""}`}
          >
            {webglFailed ? (
              <button
                type="button"
                className="fkai-fab-fallback"
                aria-label={open ? "Close Faizan's AI assistant" : "Open Faizan's AI assistant"}
                title={open ? "Close chat" : "Ask Faizan's AI"}
                onClick={handleRobotActivate}
              >
                {open ? <span className="fkai-fab-close">✕</span> : <RobotAvatar size={56} />}
              </button>
            ) : (
              <>
                <RobotScene
                  active={isVisible}
                  entranceKey={grandKey}
                  reenterKey={reenterKey}
                  spinKey={spinKey}
                  skipKey={skipKey}
                  robotState={robotState}
                  reducedMotion={reduceMotion}
                  onGreeting={() => setGreeting(true)}
                  onEntered={() => setEntrancePlaying(false)}
                  onSpinComplete={openChat}
                  onFail={() => setWebglFailed(true)}
                />
                <button
                  type="button"
                  className="fk-robot-hitarea"
                  aria-label={open ? "Close Faizan's AI assistant" : "Open Faizan's AI assistant"}
                  title={open ? "Close chat" : "Ask Faizan's AI"}
                  onClick={handleRobotActivate}
                />
              </>
            )}
            {greeting && !open && isVisible && (
              <div className="fk-robot-greeting" role="status">
                Hi! I&apos;m Faizan&apos;s AI — ask me anything.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )

  return portalReady ? createPortal(ui, document.body) : null
}
