import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// 对应参考视频 0:06 "Add ... p" 空中散落飞入对齐的单字（前两字锚定可读，后四字错落悬空随滚轮归位）
const SCATTER_NIGHT_CHARS = [
  { ch: '点', x: 0, y: 12, r: -5, op: 0.96, s: 0.96 },
  { ch: '亮', x: 10, y: -26, r: 8, op: 0.92, s: 0.94 },
  { ch: '城', x: 26, y: 54, r: -15, op: 0.72, s: 0.88 },
  { ch: '市', x: 44, y: -68, r: 18, op: 0.56, s: 0.84 },
  { ch: '夜', x: 64, y: 62, r: -20, op: 0.45, s: 0.82 },
  { ch: '空', x: 88, y: -76, r: 22, op: 0.38, s: 0.8 },
]

// popo 波浪起伏字群：随滚轮触发大幅度行波弹跳后落入错落波浪位
const POPO_WAVE_CHARS = [
  { ch: '沉', fromY: 58, fromR: 16, dy: 14, rot: -8 },
  { ch: '浸', fromY: -62, fromR: -15, dy: -8, rot: 6 },
  { ch: '剧', fromY: 66, fromR: 18, dy: 18, rot: -6 },
  { ch: '场', fromY: -56, fromR: -14, dy: 4, rot: 7 },
  { ch: '舞', fromY: 62, fromR: 15, dy: -12, rot: -5 },
  { ch: '美', fromY: -68, fromR: -18, dy: -22, rot: 9 },
]

const FINALE_CHARS = ['闭', '环', '交', '付']

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

/**
 * 融合当前全站构成主义图形字体风格 + 最初参考视频 (gsap.com 0:06–0:11) 的核心词间联动动效：
 * 1. 舞台浮动几何：左侧双色立体渐变球 + 顶部随滚轮横移旋转的渐变菱形方块 + 滚轮速度惯性微倾斜 (skewX)
 * 2. 开场 BIOBLITZ 四色叠圆交错旋转 + 倾斜紫罗兰小标签弧线弹跳 (Nice and + Easy) +「点亮城市夜空」单字空中散落归位 (Add ... p)
 * 3. 词间实时绘制多彩 SVG 贝塞尔缓动曲线 + 发光轨迹球沿弧线穿梭桥接
 * 4.「沉浸剧场舞美」逐字行波弹跳 + 锯齿星芒/风车复合圆盘高速旋转并动态推开两侧词距
 * 5. 弹性青蓝斜标跳入 + THEATER COMMONS -24° 三行反向错位咬合与放射字母卫星弹射
 * 6. 复刻 0:11 Choreograph + animation：DOOSAN 四层多色色带差速横向追逐卡位 + 荧光时间轴指针扫过
 * 7. 荧光绿弹性折线弹簧拉伸 -> 紫色 X 横梁扣合 +「CLOSED-LOOP 闭环交付」逐字翻转落位
 */
export default function KineticTextBand({ reducedMotion = false }) {
  const wrapperRef = useRef(null)
  const viewportRef = useRef(null)
  const trackRef = useRef(null)
  const skewStageRef = useRef(null)
  const entryTlRef = useRef(null)
  const pinTlRef = useRef(null)

  const [vh, setVh] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight || 900 : 900
  )
  const [travelPx, setTravelPx] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 1580 : 1860
  )

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [vh, travelPx])

  const motionRef = useRef({
    targetEntry: 0,
    currentEntry: 0,
    targetRatio: 0,
    currentRatio: 0,
    currentSkew: 0,
    maxShift: 0,
    rafId: 0,
    initialized: false,
  })

  const measureTrack = useCallback(() => {
    const vp = viewportRef.current
    const tr = trackRef.current
    if (!vp || !tr) return
    const mobileScale = (window.innerWidth || 1600) <= 768 ? 0.72 : 1
    const shift = Math.max(0, tr.offsetWidth * mobileScale - vp.clientWidth)
    motionRef.current.maxShift = shift
    // 利落紧凑的过场间奏行程（提速约 28%，既有词间动效冲击力，又不拖慢进入精选项目的节奏）
    const desiredTravel = Math.max(
      mobileScale < 1 ? 1120 : 1580,
      Math.round(shift * 0.84) + (mobileScale < 1 ? 140 : 180)
    )
    setTravelPx((prev) => (Math.abs(prev - desiredTravel) > 8 ? desiredTravel : prev))
  }, [])

  useEffect(() => {
    const ctx = gsap.context(() => {
      // =========================================================================
      // A. 滚轮下滑「进画」时间轴 (rect.top: 94%vh -> 16%vh)：从下方滚入视口时的绽放渐入
      // =========================================================================
      const entryTl = gsap.timeline({ paused: true })

      entryTl.fromTo(
        '.kt-stage-diamond, .kt-edge-floaters',
        { scale: 0.3, opacity: 0, rotation: -45 },
        { scale: 1, opacity: 1, rotation: 0, duration: 50, stagger: 8, ease: 'back.out(1.8)' },
        0
      )

      entryTl.fromTo(
        '.kt-lockup-bioblitz',
        { y: 64, scale: 0.88, opacity: 0, filter: 'blur(8px)' },
        { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 48, ease: 'power3.out' },
        0
      )

      entryTl.fromTo(
        '.kt-bb-orb',
        {
          scale: 0.18,
          x: (i) => (i - 1.5) * 52,
          y: (i) => (i % 2 === 0 ? -48 : 48),
          opacity: 0,
        },
        {
          scale: 1,
          x: 0,
          y: 0,
          opacity: 1,
          duration: 54,
          stagger: 5,
          ease: 'back.out(1.85)',
        },
        4
      )

      entryTl.fromTo(
        '.kt-arc-badge-wrap, .kt-scatter-phrase, .kt-bezier-bridge, .kt-lockup-popo',
        { y: 58, opacity: 0, filter: 'blur(6px)' },
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 48,
          stagger: 7,
          ease: 'power3.out',
        },
        16
      )

      // =========================================================================
      // B. 吸顶横向推进主时间轴 (0 -> 100)：完整复刻参考视频词与词、字与字之间的联动编排
      // =========================================================================
      const pinTl = gsap.timeline({ paused: true })

      // 00 -> 100: 舞台顶部渐变菱形与左侧几何球全程跨场漂移旋转（对应视频 0:06 浮动几何）
      pinTl.fromTo(
        '.kt-stage-diamond',
        { x: 0, y: 0, rotation: 18 },
        { x: 220, y: -44, rotation: 310, duration: 100, ease: 'none' },
        0
      )

      pinTl.fromTo(
        '.kt-edge-floaters',
        { y: 26, rotation: 0 },
        { y: -64, rotation: 24, duration: 100, ease: 'none' },
        0
      )

      // 00 -> 26: Beat 1 —— BIOBLITZ 四色圆球差速公转交错 + 绿色「MAPPING」色块弹跳回正 + 紫罗兰斜标弧线跃起 +「点亮城市夜空」悬空单字逐一飞入归位
      pinTl.fromTo(
        '.kt-bb-orb',
        {
          x: (i) => (i - 1.5) * -8,
          y: (i) => (i % 2 === 0 ? -6 : 6),
          scale: 0.96,
        },
        {
          x: (i) => (i - 1.5) * 18,
          y: (i) => (i % 2 === 0 ? 14 : -14),
          scale: (i) => (i % 2 === 0 ? 1.08 : 0.94),
          duration: 28,
          ease: 'sine.inOut',
        },
        0
      )

      pinTl.fromTo(
        '.kt-mapping-pill',
        { rotation: -6, scale: 0.9 },
        { rotation: 0, scale: 1, duration: 16, ease: 'back.out(2.0)' },
        0
      )

      // 词间紫罗兰小标签沿抛物线跃起（对应视频 0:06 "Easy"）
      pinTl.fromTo(
        '.kt-arc-badge',
        { y: 54, x: -20, scale: 0.48, rotation: -26, opacity: 0.25 },
        {
          y: -28,
          x: 0,
          scale: 1,
          rotation: -9,
          opacity: 1,
          duration: 16,
          ease: 'back.out(2.3)',
        },
        1.5
      )

      // 「点亮城市夜空」悬空错落单字逐个俯冲/跃起对齐基线（对应视频 0:06 "Add ... p"）
      gsap.utils.toArray('.kt-scatter-char').forEach((ch, idx) => {
        const sx = Number(ch.dataset.sx || 0)
        const sy = Number(ch.dataset.sy || 0)
        const sr = Number(ch.dataset.sr || 0)
        const sop = Number(ch.dataset.sop || 1)
        const ss = Number(ch.dataset.ss || 1)

        pinTl.fromTo(
          ch,
          { x: sx, y: sy, rotation: sr, opacity: sop, scale: ss },
          {
            x: 0,
            y: 0,
            rotation: 0,
            opacity: 1,
            scale: 1,
            duration: 17,
            ease: 'back.out(1.75)',
          },
          2 + idx * 2.4
        )
      })

      // 14 -> 42: Beat 2 —— 词间实时绘制多彩贝塞尔缓动曲线 + 荧光轨迹球沿 S 弧线穿梭 +「沉浸剧场舞美」逐字行波弹跳
      pinTl.fromTo(
        '.kt-bezier-path',
        { strokeDashoffset: 340 },
        { strokeDashoffset: 0, duration: 22, ease: 'power2.inOut' },
        13
      )

      pinTl.fromTo(
        '.kt-bezier-rider',
        { x: 0, y: 48, scale: 0.35, opacity: 0 },
        {
          keyframes: [
            { x: 52, y: -20, scale: 1.25, opacity: 1, duration: 8 },
            { x: 112, y: -24, scale: 1.1, opacity: 1, duration: 7 },
            { x: 168, y: 24, scale: 1, opacity: 1, duration: 7 },
          ],
          ease: 'sine.inOut',
        },
        14
      )

      // 贝塞尔光球抵达瞬间，「沉浸剧场舞美」触发弹性行波跳跃后落入错落波浪造型
      gsap.utils.toArray('.kt-popo-char').forEach((ch, idx) => {
        const fromY = Number(ch.dataset.fromy || 0)
        const fromR = Number(ch.dataset.fromr || 0)
        const targetDy = Number(ch.dataset.dy || 0)
        const targetRot = Number(ch.dataset.rot || 0)

        pinTl.fromTo(
          ch,
          { y: fromY, rotation: fromR, scale: 0.84 },
          {
            keyframes: [
              {
                y: targetDy + (idx % 2 === 0 ? -24 : 24),
                rotation: -targetRot * 1.15,
                scale: 1.1,
                duration: 9,
                ease: 'power2.out',
              },
              {
                y: targetDy,
                rotation: targetRot,
                scale: 1,
                duration: 11,
                ease: 'elastic.out(1, 0.55)',
              },
            ],
          },
          21 + idx * 2.1
        )
      })

      // 30 -> 58: Beat 3 —— 黄色星芒圆盘 + 内嵌四叶风车旋转放大，并像弹簧一样动态推开左右两侧文字间距！
      pinTl.fromTo(
        '.kt-starburst-spacer',
        { scale: 0.52, rotation: -140, marginLeft: -18, marginRight: -18 },
        {
          scale: 1.08,
          rotation: 200,
          marginLeft: 18,
          marginRight: 26,
          duration: 26,
          ease: 'back.out(1.55)',
        },
        29
      )

      pinTl.fromTo(
        '.kt-inner-pinwheel',
        { rotation: 90, scale: 0.4 },
        { rotation: -260, scale: 1, duration: 28, ease: 'power2.out' },
        29
      )

      // 词间 AIGC 双色斜切标签从上下双向弹性跳入咬合
      pinTl.fromTo(
        '.kt-cyan-bounce-tag',
        { y: -68, rotation: 24, scale: 0.35, opacity: 0 },
        {
          y: -6,
          rotation: 7,
          scale: 1,
          opacity: 1,
          duration: 17,
          ease: 'elastic.out(1.05, 0.5)',
        },
        40
      )

      pinTl.fromTo(
        '.kt-pink-aigc-subtag',
        { y: 64, rotation: -22, scale: 0.35, opacity: 0 },
        {
          y: 12,
          rotation: -6,
          scale: 1,
          opacity: 1,
          duration: 17,
          ease: 'back.out(2.1)',
        },
        42.5
      )

      // 42 -> 70: Beat 4 —— THEATER COMMONS -24° 斜切三行反向错位滑入咬合 + 外围放射字母卫星弹射张开
      pinTl.fromTo(
        '.kt-theater-core',
        { rotation: -6, scale: 0.86, opacity: 0.25 },
        { rotation: -24, scale: 1, opacity: 1, duration: 22, ease: 'back.out(1.6)' },
        43
      )

      gsap.utils.toArray('.kt-theater-line').forEach((line, idx) => {
        pinTl.fromTo(
          line,
          { x: idx % 2 === 0 ? -68 : 68, opacity: 0.2 },
          { x: 0, opacity: 1, duration: 18, ease: 'power3.out' },
          44 + idx * 2.2
        )
      })

      pinTl.fromTo(
        '.kt-radial-node',
        {
          scale: 0.2,
          x: (i) => (i % 2 === 0 ? 28 : -28),
          y: (i) => (i < 2 ? 26 : -26),
          opacity: 0,
        },
        {
          scale: 1,
          x: 0,
          y: 0,
          opacity: 1,
          duration: 18,
          stagger: 2.2,
          ease: 'back.out(2.2)',
        },
        47
      )

      // 60 -> 88: Beat 5 —— 复刻视频 0:11 Choreograph + animation：DOOSAN 四层多色色带以不同初速度差速追逐错位卡位 + 荧光时间轴指针扫掠
      const chaseOffsets = [
        { x: 190, r: 4.5 },
        { x: 320, r: -5 },
        { x: 145, r: 3.5 },
        { x: 280, r: -4 },
      ]

      gsap.utils.toArray('.kt-doosan-row').forEach((row, idx) => {
        const preset = chaseOffsets[idx % chaseOffsets.length]
        pinTl.fromTo(
          row,
          { x: preset.x, rotation: preset.r, opacity: 0.15 },
          {
            x: idx % 2 === 1 ? 26 : 0,
            rotation: 0,
            opacity: 1,
            duration: 21,
            ease: 'back.out(1.35)',
          },
          60 + idx * 3
        )
      })

      pinTl.fromTo(
        '.kt-timeline-playhead',
        { x: -16, scaleY: 0.2, opacity: 0 },
        {
          keyframes: [
            { opacity: 1, scaleY: 1, duration: 5 },
            { x: 330, opacity: 1, scaleY: 1, duration: 19, ease: 'power2.inOut' },
            { x: 348, opacity: 0.85, scaleY: 0.92, duration: 4 },
          ],
        },
        62
      )

      // 76 -> 98: Beat 6 —— 荧光绿折线弹簧弹性拉开 -> 紫色 X 横梁落锁 +「CLOSED-LOOP 闭环交付」逐字 3D 翻转归位
      pinTl.fromTo(
        '.kt-spring-zigzag',
        { scaleX: 0.28, scaleY: 1.35, rotation: -24, opacity: 0.15 },
        {
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
          opacity: 1,
          duration: 18,
          ease: 'elastic.out(1.15, 0.42)',
        },
        76
      )

      pinTl.fromTo(
        '.kt-apiece-purple-cap',
        { x: 120, scaleX: 0.4, opacity: 0 },
        {
          x: 0,
          scaleX: 1,
          opacity: 1,
          transformOrigin: 'left center',
          duration: 16,
          ease: 'expo.out',
        },
        80
      )

      gsap.utils.toArray('.kt-finale-unit').forEach((unit, idx) => {
        pinTl.fromTo(
          unit,
          { y: 44, rotationX: -75, rotation: 8, opacity: 0 },
          {
            y: 0,
            rotationX: 0,
            rotation: 0,
            opacity: 1,
            duration: 14,
            ease: 'back.out(1.8)',
          },
          82 + idx * 2.2
        )
      })

      // =========================================================================
      // C. 默认静止态持续微动效（作用于独立内层，静止不滚时画面依然充满呼吸与律动）
      // =========================================================================
      if (!reducedMotion) {
        gsap.to('.kt-orb-ambient', {
          y: (i) => (i % 2 === 0 ? -10 : 10),
          x: (i) => (i % 2 === 0 ? 7 : -7),
          scale: (i) => (i % 2 === 0 ? 1.06 : 0.95),
          duration: (i) => 2.1 + i * 0.28,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.kt-arc-badge-ambient', {
          y: -6,
          rotation: 3,
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.kt-char-ambient', {
          y: (i) => (i % 2 === 0 ? -7 : 7),
          rotation: (i) => (i % 2 === 0 ? 3 : -3),
          duration: 1.75,
          stagger: 0.14,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.kt-sun-ambient', {
          rotation: 360,
          transformOrigin: '60px 60px',
          duration: 14,
          repeat: -1,
          ease: 'none',
        })

        gsap.to('.kt-rider-pulse', {
          scale: 1.32,
          duration: 1.1,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.kt-node-ambient', {
          y: (i) => (i % 2 === 0 ? -6 : 6),
          duration: 2.0,
          stagger: 0.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
      }

      entryTlRef.current = entryTl
      pinTlRef.current = pinTl
    }, wrapperRef)

    return () => {
      entryTlRef.current = null
      pinTlRef.current = null
      ctx.revert()
    }
  }, [reducedMotion])

  const applyFrame = useCallback(
    (entryRatio, pinRatio, skewDeg) => {
      const maxShift = motionRef.current.maxShift
      const moveRatio = clamp01((pinRatio - 0.04) / 0.9)
      const x = -moveRatio * maxShift

      const exitFade = 1 - clamp01((pinRatio - 0.95) / 0.05) * 0.16
      const entryLift = (1 - entryRatio) * 36

      if (trackRef.current) {
        const mobileScale = (window.innerWidth || 1600) <= 768 ? 0.72 : 1
        trackRef.current.style.transformOrigin = 'left center'
        trackRef.current.style.transform =
          mobileScale < 1
            ? `translate3d(${x.toFixed(2)}px, ${entryLift.toFixed(1)}px, 0) scale(${mobileScale})`
            : `translate3d(${x.toFixed(2)}px, ${entryLift.toFixed(1)}px, 0)`
        trackRef.current.style.opacity = exitFade.toFixed(3)
      }

      if (skewStageRef.current) {
        skewStageRef.current.style.transform =
          Math.abs(skewDeg) > 0.04 ? `skewX(${skewDeg.toFixed(2)}deg)` : 'none'
      }

      if (entryTlRef.current) {
        entryTlRef.current.progress(reducedMotion ? 1 : entryRatio)
      }

      if (pinTlRef.current) {
        const animRatio = clamp01(pinRatio / 0.95)
        pinTlRef.current.progress(reducedMotion ? 1 : animRatio)
      }
    },
    [reducedMotion]
  )

  const scheduleTick = useCallback(() => {
    const m = motionRef.current
    if (m.rafId) return

    const tick = () => {
      const dEntry = m.targetEntry - m.currentEntry
      const dRatio = m.targetRatio - m.currentRatio

      // 根据滚轮推进瞬时速度生成弹性惯性倾斜 (skewX)，停下后自动丝滑回正
      const targetSkew = reducedMotion
        ? 0
        : Math.max(-7.5, Math.min(7.5, -dRatio * 145))
      m.currentSkew += (targetSkew - m.currentSkew) * 0.22

      if (
        Math.abs(dEntry) < 0.001 &&
        Math.abs(dRatio) < 0.0006 &&
        Math.abs(m.currentSkew) < 0.04
      ) {
        m.currentEntry = m.targetEntry
        m.currentRatio = m.targetRatio
        m.currentSkew = 0
        m.rafId = 0
        applyFrame(m.currentEntry, m.currentRatio, 0)
        return
      }

      const ease = reducedMotion ? 0.45 : 0.16
      m.currentEntry += dEntry * ease
      m.currentRatio += dRatio * ease
      applyFrame(m.currentEntry, m.currentRatio, m.currentSkew)
      m.rafId = window.requestAnimationFrame(tick)
    }

    m.rafId = window.requestAnimationFrame(tick)
  }, [applyFrame, reducedMotion])

  const syncFromScroll = useCallback(
    (immediate = false) => {
      const wrapper = wrapperRef.current
      if (!wrapper) return
      const curVh = window.innerHeight || vh
      const rect = wrapper.getBoundingClientRect()

      const entryRatio = clamp01((curVh * 0.94 - rect.top) / Math.max(1, curVh * 0.78))

      const maxScroll = Math.max(1, wrapper.offsetHeight - curVh)
      const scrolled = Math.max(0, Math.min(maxScroll, -rect.top))
      const pinRatio = scrolled / maxScroll

      const m = motionRef.current
      m.targetEntry = entryRatio
      m.targetRatio = pinRatio

      if (immediate || !m.initialized) {
        m.currentEntry = entryRatio
        m.currentRatio = pinRatio
        m.currentSkew = 0
        m.initialized = true
        applyFrame(entryRatio, pinRatio, 0)
      } else {
        scheduleTick()
      }
    },
    [applyFrame, scheduleTick, vh]
  )

  useEffect(() => {
    measureTrack()
    syncFromScroll(true)

    const onScroll = () => syncFromScroll(false)
    const onResize = () => {
      setVh(window.innerHeight || 900)
      measureTrack()
      syncFromScroll(true)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    let ro = null
    if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
      ro = new ResizeObserver(() => {
        measureTrack()
        syncFromScroll(true)
      })
      ro.observe(trackRef.current)
    }

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      ro?.disconnect()
      if (motionRef.current.rafId) {
        window.cancelAnimationFrame(motionRef.current.rafId)
        motionRef.current.rafId = 0
      }
    }
  }, [measureTrack, syncFromScroll])

  return (
    <section
      ref={wrapperRef}
      className="kinetic-scroll-wrapper"
      style={{ height: `${vh + travelPx}px` }}
      aria-label="核心视觉理念横向构成动态画卷"
    >
      <div ref={viewportRef} className="kinetic-sticky-viewport">
        {/* 参考视频 0:06 舞台边缘立体几何球与上方随滚动旋转横移的渐变菱形 */}
        <div className="kt-edge-floaters" aria-hidden="true">
          <span className="kt-edge-sphere is-pink" />
          <span className="kt-edge-sphere is-emerald" />
        </div>
        <div className="kt-stage-diamond" aria-hidden="true" />

        <div ref={trackRef} className="kinetic-single-stage is-graphic-poster-band">
          <div ref={skewStageRef} className="kinetic-velocity-skew-rail">
            {/* 1. BIOBLITZ 四色叠圆 + 高亮色块词「MAPPING」 */}
            <div className="kt-lockup-bioblitz">
              <div className="kt-bb-circles" aria-hidden="true">
                <span className="kt-bb-orb pos-yellow">
                  <i className="kt-orb-ambient is-yellow" />
                </span>
                <span className="kt-bb-orb pos-cyan">
                  <i className="kt-orb-ambient is-cyan" />
                </span>
                <span className="kt-bb-orb pos-orange">
                  <i className="kt-orb-ambient is-orange" />
                </span>
                <span className="kt-bb-orb pos-green">
                  <i className="kt-orb-ambient is-green" />
                </span>
              </div>
              <div className="kt-bioblitz-copy">
                <div className="kt-bioblitz-top-row">
                  <span>地标光影</span>
                  <em className="kt-mapping-pill">MAPPING</em>
                </div>
              </div>
            </div>

            {/* 词间动效桥 1：参考视频 0:06 "Easy" 沿弧线弹跳跃起的倾斜紫罗兰标签 */}
            <div className="kt-arc-badge-wrap" aria-hidden="true">
              <span className="kt-arc-badge">
                <em className="kt-arc-badge-ambient">光影 × 空间</em>
              </span>
            </div>

            {/* 参考视频 0:06 "Add ... p"：空中错落悬空单字随滚轮飞入对齐 */}
            <div className="kt-scatter-phrase" aria-label="点亮城市夜空">
              {SCATTER_NIGHT_CHARS.map((item, idx) => (
                <span
                  key={idx}
                  data-sx={item.x}
                  data-sy={item.y}
                  data-sr={item.r}
                  data-sop={item.op}
                  data-ss={item.s}
                  className="kt-scatter-char"
                >
                  {item.ch}
                </span>
              ))}
            </div>

            {/* 词间动效桥 2：实时随滚轮绘制的多彩贝塞尔缓动曲线 + 沿轨迹穿梭的荧光球 */}
            <div className="kt-bezier-bridge" aria-hidden="true">
              <svg viewBox="0 0 184 92" fill="none">
                <defs>
                  <linearGradient
                    id="kt-bezier-grad"
                    x1="0"
                    y1="46"
                    x2="184"
                    y2="46"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#48E558" />
                    <stop offset="50%" stopColor="#FFA8E4" />
                    <stop offset="100%" stopColor="#FFE142" />
                  </linearGradient>
                </defs>
                <path
                  className="kt-bezier-path"
                  d="M 8 70 C 48 70, 58 14, 98 14 C 134 14, 144 62, 176 44"
                  stroke="url(#kt-bezier-grad)"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray="340"
                  strokeDashoffset="340"
                />
              </svg>
              <span className="kt-bezier-rider">
                <i className="kt-rider-pulse" />
              </span>
            </div>

            {/* 2. popo 波浪行波弹跳字群 + 旋转撑开词距的锯齿星芒风车复合圆盘 */}
            <div className="kt-lockup-popo">
              <div className="kt-popo-words" aria-label="沉浸剧场舞美">
                {POPO_WAVE_CHARS.map((item, idx) => (
                  <span
                    key={idx}
                    data-fromy={item.fromY}
                    data-fromr={item.fromR}
                    data-dy={item.dy}
                    data-rot={item.rot}
                    className="kt-popo-char"
                  >
                    <em className="kt-char-ambient">{item.ch}</em>
                  </span>
                ))}
              </div>

              <div className="kt-starburst-spacer" aria-hidden="true">
                <svg className="kt-starburst-disk" viewBox="0 0 120 120">
                  <polygon
                    className="kt-sun-ambient"
                    fill="#FFD426"
                    points="60,4 67,11 76,6 81,15 91,12 93,22 103,22 102,32 112,35 108,45 116,50 110,59 116,67 108,74 112,84 102,88 103,98 93,98 91,108 81,105 76,114 67,109 60,116 53,109 44,114 39,105 29,108 27,98 17,98 18,88 8,84 12,74 4,67 10,59 4,50 12,45 8,35 18,32 17,22 27,22 29,12 39,15 44,6 53,11"
                  />
                </svg>
                {/* 内嵌反向旋转构成四叶风车核 */}
                <svg className="kt-inner-pinwheel" viewBox="0 0 64 64" fill="none">
                  <path d="M32 32V8C19 8 11 17 11 28L32 32Z" fill="#0E100F" />
                  <path d="M32 32H56C56 19 47 11 36 11L32 32Z" fill="#FF6E91" />
                  <path d="M32 32V56C45 56 53 47 53 36L32 32Z" fill="#0E100F" />
                  <path d="M32 32H8C8 45 17 53 28 53L32 32Z" fill="#48E558" />
                </svg>
              </div>
            </div>

            {/* 词间动效桥 3（图5 位置）：AIGC 商业视觉双色交错弹跳标签组 */}
            <div className="kt-inter-cyan-wrap" aria-hidden="true">
              <span className="kt-cyan-bounce-tag">✦ AIGC 商业视觉</span>
              <span className="kt-pink-aigc-subtag">角色锁型 · 场景推演</span>
            </div>

            {/* 3. THEATER COMMONS 形式：三行反向错位咬合 + 放射字母卫星弹射（融入 AIGC 文案与 AI 锚点） */}
            <div className="kt-lockup-theater">
              <span className="kt-radial-node node-top-t" aria-hidden="true">
                <i className="kt-node-ambient">K</i>
              </span>
              <span className="kt-radial-node node-slash" aria-hidden="true">
                <i className="kt-node-ambient">/</i>
              </span>
              <span className="kt-radial-node node-left-c" aria-hidden="true">
                <i className="kt-node-ambient">V</i>
              </span>
              <span className="kt-radial-node node-dash" aria-hidden="true">
                <i className="kt-node-ambient">—</i>
              </span>
              <span className="kt-radial-node node-bot-t" aria-hidden="true">
                <i className="kt-node-ambient">AI</i>
              </span>

              <div className="kt-theater-core">
                <span className="kt-theater-line">大型展陈与花车</span>
                <span className="kt-theater-line">城市节庆主视觉</span>
                <span className="kt-theater-line is-aigc-highlight">AIGC 视觉管线</span>
              </div>
            </div>

            {/* 4. 复刻参考视频 0:11 Choreograph + animation：DOOSAN 四层色带差速横向追逐卡位 + 荧光时间轴指针扫掠 */}
            <div className="kt-lockup-doosan is-chasing-timeline">
              <span className="kt-timeline-playhead" aria-hidden="true" />
              <div className="kt-doosan-row">
                <span className="doosan-strip strip-lavender">前期概念推演</span>
              </div>
              <div className="kt-doosan-row doosan-strip-row">
                <span className="doosan-strip strip-yellow">商业全案 KV</span>
                <span className="doosan-strip strip-pink" aria-hidden="true">
                  ✦
                </span>
              </div>
              <div className="kt-doosan-row">
                <span className="doosan-strip strip-green">现场高还原落地</span>
              </div>
              <div className="kt-doosan-row doosan-strip-row">
                <span className="doosan-strip strip-cyan">IP 资产库</span>
                <span className="doosan-strip strip-coral">多页画册出版</span>
              </div>
            </div>

            {/* 词间动效桥 4：荧光绿弹性折线弹簧拉伸衔接 */}
            <div className="kt-spring-zigzag" aria-hidden="true">
              <svg viewBox="0 0 72 88" fill="none">
                <path
                  d="M 10 14 L 60 27 L 12 44 L 60 60 L 16 74"
                  stroke="#48E558"
                  strokeWidth="9.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* 5. APIECEOF 紫色 X 横梁扣合 + 逐字翻转落位收尾 */}
            <div className="kt-apiece-end">
              <div className="kt-apiece-purple-cap" aria-hidden="true">
                <span>X</span>
              </div>
              <div className="kt-apiece-word">
                <span className="kt-finale-unit is-en">CLOSED-LOOP</span>
                {FINALE_CHARS.map((ch, idx) => (
                  <span key={idx} className="kt-finale-unit">
                    {ch}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
