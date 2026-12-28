import { useEffect, useRef, useState } from 'react'

const TONE_MAP = {
  '查看 ↗': 'is-green',
  切换: 'is-yellow',
  '+': 'is-yellow is-plus-only',
  复制: 'is-lavender',
  '简历 ↗': 'is-cyan',
}

/**
 * 桌面端构成主义交互鼠标光标：
 * - 仅在支持精细指针 (pointer: fine) 的 PC 设备激活，移动端触屏自动隐藏不干扰
 * - 常态为克制反色几何锚点方块，自动适配上半程暗黑画布与下半程亮色画布
 * - 悬停到作品主卡、详情大图（纯 + 号）、复制联系方式、PDF 简历下载时平滑变形为彩色构成胶带标签
 */
export default function CustomCursor() {
  const cursorRef = useRef(null)
  const [enabled, setEnabled] = useState(false)
  const [visible, setVisible] = useState(false)
  const [label, setLabel] = useState('')
  const [pressed, setPressed] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const syncMedia = () => setEnabled(mq.matches)
    syncMedia()
    mq.addEventListener?.('change', syncMedia)
    return () => mq.removeEventListener?.('change', syncMedia)
  }, [])

  useEffect(() => {
    if (!enabled) return undefined

    let targetX = -100
    let targetY = -100
    let curX = -100
    let curY = -100
    let rafId = 0
    let initialized = false

    const resolveCursorLabel = (target) => {
      if (!target || typeof target.closest !== 'function') return ''
      const explicit = target.closest('[data-cursor]')
      if (explicit) {
        const val = explicit.getAttribute('data-cursor') || ''
        if (val === '简历') return '简历 ↗'
        if (val === '查看') return '查看 ↗'
        if (val === '放大' || val === '+') return '+'
        return val
      }
      if (target.closest('.showcase-slide-card.is-active')) return '查看 ↗'
      if (target.closest('.showcase-slide-card.is-peeking')) return '切换'
      if (target.closest('.ec-stream-img-wrap')) return '+'
      return ''
    }

    const tick = () => {
      curX += (targetX - curX) * 0.28
      curY += (targetY - curY) * 0.28
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`
      }
      if (Math.abs(targetX - curX) > 0.15 || Math.abs(targetY - curY) > 0.15) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        rafId = 0
      }
    }

    const onPointerMove = (e) => {
      targetX = e.clientX
      targetY = e.clientY
      if (!initialized) {
        curX = targetX
        curY = targetY
        initialized = true
      }
      setVisible(true)
      setLabel(resolveCursorLabel(e.target))
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const onPointerDown = () => setPressed(true)
    const onPointerUp = () => setPressed(false)
    const onMouseLeaveDoc = () => setVisible(false)

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    document.documentElement.addEventListener('mouseleave', onMouseLeaveDoc)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      document.documentElement.removeEventListener('mouseleave', onMouseLeaveDoc)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [enabled])

  if (!enabled) return null

  const toneClass = label ? TONE_MAP[label] || 'is-green' : ''

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`construct-custom-cursor ${visible ? 'is-visible' : ''} ${
        label ? `has-label ${toneClass}` : ''
      } ${pressed ? 'is-pressed' : ''}`}
    >
      <span className="ccc-inner">{label || ''}</span>
    </div>
  )
}
