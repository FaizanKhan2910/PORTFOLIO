'use client'

/**
 * Continuous cinematic cosmic backdrop for the WHOLE site — intentionally STATIC.
 * One fixed layer (planet + mountains + golden sun) sits behind every section
 * while content scrolls above it. No parallax, no canvas loop, no blending:
 * just the optimized WebP landscape, static fog/ray gradients, static CSS dust
 * specks, and an obsidian readability shade. Zero per-frame work.
 */
export default function CosmicBackground() {
  return (
    <div className="fk-cosmic" aria-hidden="true">
      {/* The landscape itself — one layer for the entire site */}
      <div className="fk-cosmic__img" />
      {/* Volumetric light rays from the sun (static gradients) */}
      <div className="fk-cosmic__rays" />
      {/* Golden fog banks (static, no blur filter) */}
      <div className="fk-cosmic__fog fk-cosmic__fog--far" />
      <div className="fk-cosmic__fog fk-cosmic__fog--near" />
      {/* Static golden dust specks (CSS only — no animation loop) */}
      <div className="fk-cosmic__dust" />
      {/* Readability: obsidian gradients + vignette */}
      <div className="fk-cosmic__shade" />
    </div>
  )
}
