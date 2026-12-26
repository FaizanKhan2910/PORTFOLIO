'use client'

import React from 'react'

/**
 * Engineered retrieval-pipeline visual for TRACE-DSA (Project 01).
 * Renders the project's `pipeline` steps as a numbered node grid —
 * lecture ingest → transcription → embedding → vector index →
 * retrieval → grounded answer — in the portfolio's gold/dark language.
 * Used instead of a static thumbnail so the RAG architecture itself
 * is the visual story. Step copy lives in components/Work.jsx.
 */
export default function TracePipeline({ steps, isMobile, isHovered }) {
  const cols = isMobile ? 2 : 3

  return (
    <div
      style={{
        width: '100%',
        // Mobile uses a 2-col × 3-row grid that is taller than a 16:9 box;
        // the parent drops its aspect-ratio there so content sizes the box.
        height: isMobile ? 'auto' : '100%',
        display: 'flex',
        flexDirection: 'column',
        background:
          'linear-gradient(160deg, #111114 0%, #0B0B0D 55%, #100E0C 100%)',
        padding: isMobile ? '10px 12px' : '14px 18px',
        boxSizing: 'border-box',
        transform: isHovered ? 'scale(1.02)' : 'scale(1)',
        transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Pipeline header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '8px',
          marginBottom: '10px',
          borderBottom: '1px solid rgba(229, 169, 123, 0.16)',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-space)',
            fontSize: isMobile ? '8.5px' : '9.5px',
            fontWeight: 700,
            letterSpacing: '1.6px',
            color: '#E5A97B',
          }}
        >
          TRACE // RETRIEVAL PIPELINE
        </span>
        <span
          style={{
            fontFamily: 'var(--font-space)',
            fontSize: isMobile ? '8px' : '9px',
            letterSpacing: '1px',
            color: '#7A7572',
          }}
        >
          QDRANT · COSINE · 384-DIM
        </span>
      </div>

      {/* Numbered pipeline nodes */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: isMobile ? '7px' : '10px',
          alignContent: 'stretch',
        }}
      >
        {steps.map((step, i) => {
          const atRowEnd = (i + 1) % cols === 0
          const isLast = i === steps.length - 1
          return (
            <div
              key={step.title}
              style={{
                position: 'relative',
                borderRadius: '8px',
                border: '1px solid rgba(229, 169, 123, 0.2)',
                background: 'rgba(255, 255, 255, 0.025)',
                padding: isMobile ? '7px 8px' : '9px 11px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '5px',
                  marginBottom: '3px',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-space)',
                    fontSize: isMobile ? '8px' : '9px',
                    fontWeight: 700,
                    color: '#E5A97B',
                    letterSpacing: '0.5px',
                  }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-space)',
                    fontSize: isMobile ? '9px' : '10.5px',
                    fontWeight: 700,
                    letterSpacing: '1.2px',
                    color: '#F0ECE3',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {step.title}
                </span>
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-space)',
                  fontSize: isMobile ? '8px' : '9px',
                  lineHeight: 1.45,
                  color: '#C6C2BC',
                }}
              >
                {step.detail}
              </div>
              {step.meta && (
                <div
                  style={{
                    fontFamily: 'var(--font-space)',
                    fontSize: isMobile ? '7.5px' : '8px',
                    lineHeight: 1.4,
                    color: '#7A7572',
                    marginTop: '1px',
                  }}
                >
                  {step.meta}
                </div>
              )}

              {/* Flow arrow to the next stage (hidden at row end / final node) */}
              {!isLast && !atRowEnd && (
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    right: isMobile ? '-8px' : '-11px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 2,
                    fontSize: isMobile ? '9px' : '11px',
                    color: '#E5A97B',
                    lineHeight: 1,
                  }}
                >
                  →
                </span>
              )}
              {!isLast && atRowEnd && (
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    right: '10px',
                    bottom: isMobile ? '-11px' : '-13px',
                    zIndex: 2,
                    fontSize: isMobile ? '9px' : '11px',
                    color: 'rgba(229, 169, 123, 0.7)',
                    lineHeight: 1,
                  }}
                >
                  ↓
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
