import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { profile } from '../data/portfolioData'
import MosaicPortrait from './MosaicPortrait'

const GRADIENT_STOP_COUNT = 12

/**
 * 参考第一版作品集 (silence-design-portfolio.netlify.app) 的首屏呈现形式：
 * 1. 初始状态：深邃暗场星空微粒与底部弧形天际微光，中央纯净几何大字「Portfolio」（带酸绿→纯白斜向流光扫掠），
 *    下方克制排布「夏炜 · 文旅 / 展览展示 / 活动视觉设计师」，底部单箭头微提示。
 * 2. 滚轮下滑穿孔放大转场：以「Portfolio」中间字母 "o" 的内孔为视窗锚点平滑放大穿越，
 *    直接进入全屏舞台版的阶梯马赛克动态人像（参考 Pinterest Tandem 像素风格），随后自然衔接进入下方模块。
 */
export default function Hero({ reducedMotion = false }) {
  const wrapperRef = useRef(null)
  const starCanvasRef = useRef(null)
  const wordmarkRef = useRef(null)
  const portalGroupRef = useRef(null)
  const curtainSvgRef = useRef(null)
  const interiorVeilRef = useRef(null)
  const subcopyRef = useRef(null)
  const bottomCueRef = useRef(null)
  const gradientStopRefs = useRef([])

  // "Portf[o]lio" 第 6 个字符 (index 5) "o" 的精确内孔坐标
  const [oAperture, setOAperture] = useState({
    cx: 798,
    cy: 416,
    rx: 25,
    ry: 31,
  })

  const pointerRef = useRef({ x: -999, y: -999 })
  const scrollMotionRef = useRef({
    targetRatio: 0,
    currentRatio: 0,
    rafId: 0,
    initialized: false,
  })

  // 动态测量 SVG <text> 中间字母 "o" (index 5) 的真实几何中心与内孔半径，确保任何系统字体下 100% 精准穿孔
  const measureLetterO = useCallback(() => {
    const textEl = wordmarkRef.current
    if (!textEl || typeof textEl.getExtentOfChar !== 'function') return
    try {
      const ext = textEl.getExtentOfChar(5) // 'P'(0) 'o'(1) 'r'(2) 't'(3) 'f'(4) 'o'(5)
      if (ext && ext.width > 10 && ext.height > 10) {
        setOAperture({
          cx: Number((ext.x + ext.width * 0.5).toFixed(2)),
          cy: Number((ext.y + ext.height * 0.555).toFixed(2)),
          rx: Number((ext.width * 0.245).toFixed(2)),
          ry: Number((ext.height * 0.215).toFixed(2)),
        })
      }
    } catch {
      // 保持默认安全坐标
    }
  }, [])

  useEffect(() => {
    measureLetterO()
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => measureLetterO()).catch(() => {})
    }
    window.addEventListener('resize', measureLetterO)
    return () => window.removeEventListener('resize', measureLetterO)
  }, [measureLetterO])

  // 1. 首屏暗场宇宙星尘 + 底部行星弧光 + 光标触感柔光晕 + "Portfolio" 12 段酸绿斜向流光扫掠
  useEffect(() => {
    const canvas = starCanvasRef.current
    const ctx = canvas ? canvas.getContext('2d') : null

    let disposed = false
    let rafId = 0

    const stars = Array.from({ length: 68 }, (_, i) => ({
      x: ((i * 97 + 13) % 1000) / 1000,
      y: ((i * 53 + 29) % 1000) / 1000,
      r: 0.55 + (i % 3) * 0.42,
      vy: -0.0025 - (i % 4) * 0.0014,
      phase: i * 0.91,
    }))

    const resize = () => {
      if (!canvas) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    const t0 = performance.now()
    let prevT = t0

    const tick = (now) => {
      if (disposed) return
      const elapsed = (now - t0) / 1000
      const dt = Math.min(0.05, (now - prevT) / 1000)
      prevT = now

      // 更新 "Portfolio" 斜向流光渐变节点（复刻第一版 #63ff54 -> #c3ffc0 -> #ffffff 光泽扫掠）
      const cycle = reducedMotion ? 0.85 : (elapsed * 0.34) % 2.4
      const centerPos = cycle * 1.15 - 0.35

      for (let i = 0; i < GRADIENT_STOP_COUNT; i++) {
        const stopEl = gradientStopRefs.current[i]
        if (!stopEl) continue
        const pos = i / (GRADIENT_STOP_COUNT - 1)
        const dist = Math.abs(pos - centerPos)
        const glow = Math.max(0, 1 - dist / 0.32)
        const smooth = glow * glow * (3 - 2 * glow)
        // 由纯白 (#f5f7f4) 平滑过渡至酸绿高光 (#63ff54)
        const r = Math.round(245 - smooth * 146)
        const g = Math.round(247 + smooth * 8)
        const b = Math.round(244 - smooth * 160)
        stopEl.setAttribute('stop-color', `rgb(${r}, ${g}, ${b})`)
      }

      // 绘制深空微粒与底部弧形天际光场（仅当帷幕尚未完全放大透明时渲染以节省算力）
      if (ctx && canvas && scrollMotionRef.current.currentRatio < 0.72) {
        const w = canvas.width
        const h = canvas.height
        const dpr = w / Math.max(1, window.innerWidth)
        ctx.clearRect(0, 0, w, h)

        // 底部弧形行星天际柔光
        const horizonGrad = ctx.createRadialGradient(
          w * 0.5,
          h * 1.18,
          w * 0.05,
          w * 0.5,
          h * 1.18,
          w * 0.68
        )
        horizonGrad.addColorStop(0, 'rgba(110, 146, 170, 0.30)')
        horizonGrad.addColorStop(0.45, 'rgba(99, 255, 84, 0.055)')
        horizonGrad.addColorStop(1, 'rgba(5, 6, 8, 0)')
        ctx.fillStyle = horizonGrad
        ctx.fillRect(0, 0, w, h)

        // 漂浮星尘微粒
        for (const s of stars) {
          if (!reducedMotion) {
            s.y = (s.y + s.vy * dt + 1) % 1
          }
          const alpha = 0.14 + 0.28 * (0.5 + 0.5 * Math.sin(elapsed * 1.3 + s.phase))
          ctx.fillStyle = `rgba(226, 236, 242, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.arc(s.x * w, s.y * h, s.r * dpr, 0, Math.PI * 2)
          ctx.fill()
        }

        // 光标微弱触感柔光晕（复刻第一版 tactile-indent-canvas）
        const px = pointerRef.current.x * dpr
        const py = pointerRef.current.y * dpr
        if (px > 0 && py > 0) {
          const halo = ctx.createRadialGradient(px, py, 0, px, py, 140 * dpr)
          halo.addColorStop(0, 'rgba(150, 255, 165, 0.075)')
          halo.addColorStop(1, 'rgba(5, 6, 8, 0)')
          ctx.fillStyle = halo
          ctx.fillRect(0, 0, w, h)
        }
      }

      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [reducedMotion])

  // 2. 滚轮下滑驱动字母 "o" 穿孔放大转场
  const applyPortalFrame = useCallback(
    (ratio) => {
      // 0.00 -> 0.72 完成从 1x 到 58x 的穿过 "o" 内孔镜头推进；0.72 -> 1.00 停留检视马赛克人像舞台
      const zoomNorm = Math.max(0, Math.min(1, ratio / 0.7))
      const easedZoom = zoomNorm * zoomNorm * zoomNorm
      const scale = 1 + easedZoom * 62

      // 焦点从画布中心 (720, 450) 平滑吸附至字母 "o" 中心 (oAperture.cx, oAperture.cy)
      const lockT = Math.min(1, zoomNorm * 2.4)
      const anchorX = 720 + (oAperture.cx - 720) * lockT
      const anchorY = 450 + (oAperture.cy - 450) * lockT

      if (portalGroupRef.current) {
        portalGroupRef.current.setAttribute(
          'transform',
          `translate(720 450) scale(${scale.toFixed(4)}) translate(${(-anchorX).toFixed(2)} ${(-anchorY).toFixed(2)})`
        )
      }

      // 帷幕整体在完全穿过 "o" 内孔后淡出并释放鼠标交互给内部马赛克人像
      const curtainOpacity = zoomNorm < 0.82 ? 1 : Math.max(0, 1 - (zoomNorm - 0.82) / 0.18)
      if (curtainSvgRef.current) {
        curtainSvgRef.current.style.opacity = curtainOpacity.toFixed(3)
        curtainSvgRef.current.style.pointerEvents = curtainOpacity < 0.05 ? 'none' : 'auto'
      }
      if (starCanvasRef.current) {
        const starOp = Math.max(0, 1 - zoomNorm * 2.8)
        starCanvasRef.current.style.opacity = starOp.toFixed(3)
      }

      // 初始遮蔽在 "o" 孔洞后的暗幕在前 18% 滚动内迅速消散，露出背后的马赛克人像舞台
      if (interiorVeilRef.current) {
        const veilOp = Math.max(0, 1 - ratio / 0.16)
        interiorVeilRef.current.style.opacity = veilOp.toFixed(3)
      }

      // 副标题与底部箭头在前 15% 滚动内干净隐退
      const metaOp = Math.max(0, 1 - ratio / 0.14)
      if (subcopyRef.current) {
        subcopyRef.current.style.opacity = metaOp.toFixed(3)
        subcopyRef.current.style.transform = `translate3d(0, ${((1 - metaOp) * -14).toFixed(1)}px, 0)`
      }
      if (bottomCueRef.current) {
        bottomCueRef.current.style.opacity = metaOp.toFixed(3)
      }
    },
    [oAperture]
  )

  const scheduleScrollTick = useCallback(() => {
    const m = scrollMotionRef.current
    if (m.rafId) return

    const step = () => {
      const diff = m.targetRatio - m.currentRatio
      if (Math.abs(diff) < 0.0007) {
        m.currentRatio = m.targetRatio
        m.rafId = 0
        applyPortalFrame(m.currentRatio)
        return
      }
      m.currentRatio += diff * (reducedMotion ? 0.45 : 0.18)
      applyPortalFrame(m.currentRatio)
      m.rafId = window.requestAnimationFrame(step)
    }

    m.rafId = window.requestAnimationFrame(step)
  }, [applyPortalFrame, reducedMotion])

  const syncScroll = useCallback(
    (immediate = false) => {
      const wrapper = wrapperRef.current
      if (!wrapper) return
      const rect = wrapper.getBoundingClientRect()
      const maxScroll = Math.max(1, wrapper.offsetHeight - window.innerHeight)
      const scrolled = Math.max(0, Math.min(maxScroll, -rect.top))
      const ratio = scrolled / maxScroll

      const m = scrollMotionRef.current
      m.targetRatio = ratio
      if (immediate || !m.initialized) {
        m.currentRatio = ratio
        m.initialized = true
        applyPortalFrame(ratio)
      } else {
        scheduleScrollTick()
      }
    },
    [applyPortalFrame, scheduleScrollTick]
  )

  useEffect(() => {
    syncScroll(true)
    const onScroll = () => syncScroll(false)
    const onResize = () => syncScroll(true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (scrollMotionRef.current.rafId) {
        window.cancelAnimationFrame(scrollMotionRef.current.rafId)
        scrollMotionRef.current.rafId = 0
      }
    }
  }, [syncScroll])

  const handleHeroPointerMove = (e) => {
    pointerRef.current = { x: e.clientX, y: e.clientY }
  }

  const handleExploreClick = (e) => {
    e.preventDefault()
    const wrapper = wrapperRef.current
    if (!wrapper) return
    // 如果还在首屏顶部，平滑推进穿过 "o" 孔洞展示完整马赛克人像；若已穿过则滚入下一模块
    if (scrollMotionRef.current.currentRatio < 0.55) {
      const docTop = window.scrollY + wrapper.getBoundingClientRect().top
      const maxScroll = Math.max(1, wrapper.offsetHeight - window.innerHeight)
      window.scrollTo({ top: docTop + maxScroll * 0.78, behavior: 'smooth' })
    } else {
      document.getElementById('about')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <section
      id="hero"
      ref={wrapperRef}
      className="portal-hero-track"
      onPointerMove={handleHeroPointerMove}
    >
      <div className="portal-sticky-stage">
        {/* 底层（穿过字母 "o" 后显现）：全屏舞台版阶梯马赛克动态人像 */}
        <div className="portal-mosaic-interior">
          <div className="portal-mosaic-frame">
            <MosaicPortrait
              src={profile.portrait}
              variant="stage"
              reducedMotion={reducedMotion}
            />
          </div>
          <div ref={interiorVeilRef} className="portal-interior-veil" aria-hidden="true" />
        </div>

        {/* 顶层帷幕：第一版作品集「Portfolio」斜向流光 SVG 字标 + 字母 "o" 镂空遮罩 */}
        <svg
          ref={curtainSvgRef}
          className="portal-curtain-svg"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          aria-label="Portfolio"
        >
          <defs>
            <linearGradient
              id="portfolio-shiny-grad"
              x1="0%"
              y1="20%"
              x2="100%"
              y2="80%"
            >
              {Array.from({ length: GRADIENT_STOP_COUNT }).map((_, i) => (
                <stop
                  key={i}
                  ref={(el) => {
                    gradientStopRefs.current[i] = el
                  }}
                  offset={`${((i / (GRADIENT_STOP_COUNT - 1)) * 100).toFixed(1)}%`}
                  stopColor="#f5f7f4"
                />
              ))}
            </linearGradient>

            <mask id="portfolio-letter-o-mask">
              <rect x="-1440" y="-900" width="4320" height="2700" fill="white" />
              <ellipse
                cx={oAperture.cx}
                cy={oAperture.cy}
                rx={oAperture.rx}
                ry={oAperture.ry}
                fill="black"
              />
            </mask>
          </defs>

          <g ref={portalGroupRef}>
            <rect
              x="-1440"
              y="-900"
              width="4320"
              height="2700"
              fill="#050608"
              mask="url(#portfolio-letter-o-mask)"
            />
            <text
              ref={wordmarkRef}
              x="720"
              y="468"
              textAnchor="middle"
              dominantBaseline="alphabetic"
              className="portal-svg-wordmark"
              fill="url(#portfolio-shiny-grad)"
              mask="url(#portfolio-letter-o-mask)"
            >
              Portfolio
            </text>
          </g>
        </svg>

        {/* 深空星尘、底部弧形行星微光与光标触感柔光层 */}
        <canvas ref={starCanvasRef} className="portal-lightfield-canvas" aria-hidden="true" />

        {/* 中央克制副标题（复刻第一版：夏炜 · 文旅 / 展览展示 / 活动视觉设计师） */}
        <div ref={subcopyRef} className="portal-subcopy-overlay">
          <p className="portal-sub-cn">
            {profile.name} · {profile.roleTitle}
          </p>
        </div>

        {/* 底部极简向下浏览箭头（复刻第一版 a.rail-explore-link） */}
        <div ref={bottomCueRef} className="portal-bottom-cue">
          <a
            href="#about"
            className="rail-explore-link"
            onClick={handleExploreClick}
            aria-label="向下浏览作品集"
          >
            <ArrowDown size={16} strokeWidth={1.6} />
          </a>
        </div>
      </div>
    </section>
  )
}
