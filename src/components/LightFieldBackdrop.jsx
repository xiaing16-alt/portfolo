import { useEffect, useRef } from 'react'
import { createLightFieldFilm } from '../motion/lightFieldFilm'
import { scrollytellingEngine } from '../utils/scrollytellingBus'

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

/* 按叙事段落调节短片亮度：首屏完整 → 剪影 / 履历段收敛 → 海报深空略回升 → 优势段收敛 → 尾页再度点亮 */
function intensityFor(s) {
  let v = lerp(1, 0.6, smoothstep(0.12, 0.3, s.heroProgress))
  v = lerp(v, 0.8, smoothstep(0.15, 0.9, s.transitionProgress))
  v = lerp(v, 0.65, smoothstep(0.05, 0.35, s.strengthsProgress))
  v = lerp(v, 1, smoothstep(0.3, 0.9, s.contactProgress))
  return v
}

/**
 * LIGHT FIELD · 光场 —— 全站固定背景动态图形短片
 * 位于所有内容之下（z-index: 0），由全局 Scrollytelling 引擎驱动亮度、时间流速与粒子扰动。
 */
export default function LightFieldBackdrop({ theme = 'dark' }) {
  const canvasRef = useRef(null)
  const filmRef = useRef(null)
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const film = createLightFieldFilm(canvas, {
      theme: themeRef.current,
      startTime: 7.5,
      autoplay: !reduce,
      intro: !reduce,
    })

    if (!film) {
      canvas.parentElement?.setAttribute('data-unsupported', 'true')
      return undefined
    }
    filmRef.current = film

    /* 减少动态偏好：仅呈现「破晓」关键帧的静帧 */
    if (reduce) film.renderAt(10)

    const unsubscribe = scrollytellingEngine.subscribe((s) => {
      film.setScrollVelocity(s.smoothVelocity || 0)
      film.setIntensity(intensityFor(s))
    })

    const onPointer = (e) => {
      film.setPointer(
        (e.clientX / (window.innerWidth || 1)) * 2 - 1,
        (e.clientY / (window.innerHeight || 1)) * 2 - 1
      )
    }
    const onTouch = (e) => {
      const t = e.touches?.[0]
      if (!t) return
      film.setPointer(
        (t.clientX / (window.innerWidth || 1)) * 2 - 1,
        (t.clientY / (window.innerHeight || 1)) * 2 - 1
      )
    }
    const onVisibility = () => {
      if (reduce) return
      if (document.hidden) film.pause()
      else film.play()
    }

    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      unsubscribe()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('touchmove', onTouch)
      document.removeEventListener('visibilitychange', onVisibility)
      film.destroy()
      filmRef.current = null
    }
  }, [])

  useEffect(() => {
    filmRef.current?.setTheme(theme)
  }, [theme])

  return (
    <div className="lightfield-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="lightfield-canvas" />
      <div className="lightfield-scrim" />
    </div>
  )
}
