import { useEffect, useRef } from 'react'
import {
  TOTAL_VIDEO_FRAMES,
  scrollytellingEngine,
} from '../utils/scrollytellingBus'

const frameSrc = (idx) =>
  `/assets/scroll-frames/frame-${String(idx).padStart(3, '0')}.jpg`

export default function ScrollVideoBackdrop({ theme = 'dark' }) {
  const canvasRef = useRef(null)
  const scrimRef = useRef(null)
  const themeRef = useRef(theme)

  themeRef.current = theme

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return undefined

    let width = 0
    let height = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let lastDrawnFrame = -1
    let lastDrawnScale = -1
    let disposed = false

    const images = new Array(TOTAL_VIDEO_FRAMES).fill(null)
    const loaded = new Array(TOTAL_VIDEO_FRAMES).fill(false)

    const resize = () => {
      width = window.innerWidth || 1
      height = window.innerHeight || 1
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      lastDrawnFrame = -1
    }

    const findNearestLoaded = (targetIdx) => {
      if (loaded[targetIdx]) return targetIdx
      for (let offset = 1; offset < TOTAL_VIDEO_FRAMES; offset++) {
        const prev = targetIdx - offset
        if (prev >= 0 && loaded[prev]) return prev
        const next = targetIdx + offset
        if (next < TOTAL_VIDEO_FRAMES && loaded[next]) return next
      }
      return -1
    }

    const drawFrame = (frameIdx, smoothProgress) => {
      const resolvedIdx = findNearestLoaded(frameIdx)
      if (resolvedIdx === -1) return
      const img = images[resolvedIdx]
      if (!img || !img.naturalWidth) return

      /* 随滚动产生极克制的电影缓慢推镜（1.0 -> 1.055） */
      const zoom = 1 + smoothProgress * 0.055
      if (
        resolvedIdx === lastDrawnFrame &&
        Math.abs(zoom - lastDrawnScale) < 0.0005
      ) {
        return
      }
      lastDrawnFrame = resolvedIdx
      lastDrawnScale = zoom

      const iw = img.naturalWidth
      const ih = img.naturalHeight
      const scale = Math.max(width / iw, height / ih) * zoom
      const dw = iw * scale
      const dh = ih * scale
      const dx = (width - dw) * 0.5
      const dy = (height - dh) * 0.5

      ctx.drawImage(img, dx, dy, dw, dh)
    }

    /* 分级优先预加载：首帧即刻呈现 → 关键节点帧快速覆盖 → 剩余全部 150 帧并发补全 */
    const loadFrame = (idx) => {
      if (images[idx]) return
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (disposed) return
        loaded[idx] = true
        if (
          idx === 0 ||
          Math.abs(idx - scrollytellingEngine.state.frameIndex) <= 2
        ) {
          drawFrame(
            scrollytellingEngine.state.frameIndex,
            scrollytellingEngine.state.smoothProgress
          )
        }
      }
      img.src = frameSrc(idx)
      images[idx] = img
    }

    resize()
    window.addEventListener('resize', resize)

    // 1. 首帧与关键里程碑帧最先加载
    loadFrame(0)
    for (let i = 5; i < TOTAL_VIDEO_FRAMES; i += 5) {
      loadFrame(i)
    }

    // 2. 分批加载其余中间帧，保证首屏丝滑无阻塞
    let cursor = 1
    const loadBatch = () => {
      if (disposed) return
      let count = 0
      while (cursor < TOTAL_VIDEO_FRAMES && count < 12) {
        if (!images[cursor]) {
          loadFrame(cursor)
          count += 1
        }
        cursor += 1
      }
      if (cursor < TOTAL_VIDEO_FRAMES) {
        window.setTimeout(loadBatch, 24)
      }
    }
    window.setTimeout(loadBatch, 40)

    /* 订阅全局 Scrollytelling 引擎：每帧更新画面与动态氛围遮罩 */
    const unsubscribe = scrollytellingEngine.subscribe((s) => {
      drawFrame(s.frameIndex, s.smoothProgress)

      /* 动态调整遮罩浓度：保持首屏 Portfolio 纯净高级对比，同时在全页滚动中持续呈现视频前进与倒放 */
      if (scrimRef.current) {
        const isCream = themeRef.current === 'cream'
        const veilOpacity = isCream ? 0.78 : 0.74
        scrimRef.current.style.setProperty('--veil-opacity', veilOpacity.toFixed(3))
      }
    })

    return () => {
      disposed = true
      unsubscribe()
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <div className="scroll-video-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="scroll-video-canvas" />
      <div ref={scrimRef} className="scroll-video-scrim" />
    </div>
  )
}
