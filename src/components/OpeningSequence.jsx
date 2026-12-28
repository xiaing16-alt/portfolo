import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Check, Copy } from 'lucide-react'
import {
  educationAndAwards,
  experiences,
  metrics,
  profile,
  skillTools,
} from '../data/portfolioData'
import HeroVideoBackdrop from './HeroVideoBackdrop'
import MosaicPortrait from './MosaicPortrait'

gsap.registerPlugin(ScrollTrigger)

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0))
  return t * t * (3 - 2 * t)
}

const CONSTRUCT_ANCHORS = [
  { id: 'anc-1', className: 'pf-anc-1', depth: 0.75 },
  { id: 'anc-2', className: 'pf-anc-2', depth: 1.0 },
  { id: 'anc-3', className: 'pf-anc-3', depth: 0.85 },
  { id: 'anc-4', className: 'pf-anc-4', depth: 0.95 },
  { id: 'anc-5', className: 'pf-anc-5', depth: 1.15 },
]

const CONSTRUCT_NODES = [
  {
    id: 'node-1',
    className: 'pf-node-one',
    cn: '城市光影叙事',
    en: ['URBAN LIGHT &', 'LASER MAPPING'],
    slices: [
      { id: 's1a', bg: '#FFFCE1', t: '2%', l: '18%', w: '56%', h: '52%', factor: 1 },
      { id: 's1b', bg: '#FF8709', t: '64%', l: '52%', w: '44%', h: '34%', factor: -0.8 },
    ],
  },
  {
    id: 'node-2',
    className: 'pf-node-two',
    cn: '演艺与沉浸展陈',
    en: ['STAGE ART AND', 'IMMERSIVE', 'EXHIBITION'],
    slices: [
      { id: 's2a', bg: '#A374FF', t: '2%', l: '4%', w: '52%', h: '40%', factor: 1.1 },
      { id: 's2b', bg: '#FFFCE1', t: '50%', l: '38%', w: '46%', h: '30%', factor: -0.9 },
    ],
  },
  {
    id: 'node-3',
    className: 'pf-node-three',
    cn: '商业全案与 AIGC',
    en: ['BRAND KV & AIGC', 'VISUAL PIPELINE'],
    slices: [
      { id: 's3a', bg: '#FFFCE1', t: '3%', l: '6%', w: '48%', h: '52%', factor: 0.9 },
      { id: 's3b', bg: '#00BAE2', t: '34%', l: '58%', w: '38%', h: '36%', factor: -1.05 },
    ],
  },
  {
    id: 'node-4',
    className: 'pf-node-four',
    cn: '贵阳 · 夏炜',
    en: ['GUIYANG · XIA WEI', '2022 — 2026'],
    slices: [
      { id: 's4a', bg: '#0AE448', t: '4%', l: '20%', w: '60%', h: '56%', factor: 1 },
    ],
  },
]

const CAREER_STAGES = [
  {
    index: '01',
    accent: '#0AE448',
    title: '城市地标光影与演艺舞台',
    detail:
      '主导 2026 江汉关跨年建筑激光秀、长江灯光秀夜游视觉概念，以及随州博物馆演艺、《家住长江边》与黄鹤楼《落梅轩》剧场舞美与演出手册。',
    tags: ['江汉关激光秀', '长江灯光秀', '随州博物馆', '《家住长江边》'],
  },
  {
    index: '02',
    accent: '#FF8709',
    title: '商业巡展与节庆全案主视觉',
    detail:
      '完成「车谷造」× 黄鹤楼公园品牌巡展、中国文旅博览会展馆与湖北主题花车、长江文学周及武汉赏樱季等城市级活动主 KV 与延展落地。',
    tags: ['车谷造 × 黄鹤楼', '文旅博览会', '长江文学周', '二十四节气海报'],
  },
  {
    index: '03',
    accent: '#A374FF',
    title: 'AIGC 商业管线与出版信息设计',
    detail:
      '搭建黔南文旅漫画 IP 角色锁型资产库与多期条漫连载，独立完成 26P《考古中国·长江之夜》大型文化画册、工业信息三折页与旅居惠民码小程序 UI。',
    tags: ['黔南文旅 AIGC', '《考古中国》画册', '信息可视化', '旅居惠民码 UI'],
  },
]

/**
 * 一体化连续开场与纵向滚动个人介绍：
 * 1. 首屏「PÖRTFŐLIÕ」暗底海报 —— 默认静止状态下「Ő」圆环内纯净无任何人物人影；
 * 2. 向下滚动 —— 镜头锁定红框「Ő」圆心穿孔放大，2.5D 马赛克人像在滚动开启后从扩张的「Ő」孔径内渐现并一路放大至第一版同款 ~2.16x 巨幅特写尺度
 *    （人物宽阔深色肩胸铺满画面中右部，完整覆盖承托第一版布局的左缘 XW + 右中荧光绿三栏档案表）；
 * 3. 继续向下滚动 —— 巨幅特写人像平滑缩小退回完整半身像并落位至左栏粘性陪伴，右栏「个人介绍」分四段纵向自然滚动展开，全程零白线分割。
 */
export default function OpeningSequence({ reducedMotion = false }) {
  const [copiedKey, setCopiedKey] = useState('')
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth || 1600 : 1600,
    h: typeof window !== 'undefined' ? window.innerHeight || 900 : 900,
  }))

  const masterRef = useRef(null)
  const stickyRef = useRef(null)
  const measureBoxRef = useRef(null)
  const act1StageRef = useRef(null)
  const videoWrapRef = useRef(null)

  const portraitMorphRef = useRef(null)
  const plaqueRef = useRef(null)
  const firstEdHudRef = useRef(null)
  const constructFieldRef = useRef(null)
  const aboutStreamRef = useRef(null)
  const metricNumRefs = useRef([])

  const portalGeomRef = useRef({
    ox: 1072,
    oy: 196,
    oRingR: 78,
  })

  const motionRef = useRef({
    targetScrolled: 0,
    currentScrolled: 0,
    rafId: 0,
    initialized: false,
  })

  // 精确测量未缩放状态下红框字母「Ő」(cx=1072, cy=170, r=86 in viewBox 1660x392) 的视口圆心与内环半径
  const measurePortalGeometry = useCallback(() => {
    if (!stickyRef.current || !measureBoxRef.current) return
    const hostRect = stickyRef.current.getBoundingClientRect()
    const boxRect = measureBoxRef.current.getBoundingClientRect()
    if (boxRect.width <= 0 || boxRect.height <= 0) return

    const left = boxRect.left - hostRect.left
    const top = boxRect.top - hostRect.top
    portalGeomRef.current = {
      ox: left + (1072 / 1660) * boxRect.width,
      oy: top + (170 / 326) * boxRect.height,
      oRingR: (83.5 / 1660) * boxRect.width,
    }
  }, [])

  // 首屏海报字标 0.62s 干脆构成主义开场进画动效 + 默认静止态持续微动效
  useEffect(() => {
    const ctx = gsap.context(() => {
      // 动态读取每条建筑连接线真实几何长度，确保入场绘制动画 100% 精准生效
      const lines = gsap.utils.toArray('.pf-construct-line')
      lines.forEach((lineEl) => {
        const len =
          typeof lineEl.getTotalLength === 'function'
            ? Math.ceil(lineEl.getTotalLength())
            : 600
        lineEl.style.strokeDasharray = `${len}`
        lineEl.style.strokeDashoffset = `${len}`
      })

      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })

      tl.fromTo(
        '.pf-glyph',
        {
          y: reducedMotion ? 16 : 44,
          opacity: 0,
          clipPath: 'inset(100% -8% -12% -8%)',
        },
        {
          y: 0,
          opacity: 1,
          clipPath: 'inset(-14% -8% -14% -8%)',
          duration: reducedMotion ? 0.32 : 0.56,
          stagger: 0.032,
          clearProps: 'clipPath',
        },
        0
      )
        .fromTo(
          '.pf-diacritic',
          { y: -16, scale: 0, opacity: 0, transformOrigin: 'center' },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.42,
            stagger: 0.055,
            ease: 'back.out(2.3)',
          },
          0.18
        )
        .to(
          lines,
          {
            strokeDashoffset: 0,
            duration: reducedMotion ? 0.35 : 0.56,
            stagger: 0.022,
            ease: 'power3.out',
          },
          0.12
        )
        .fromTo(
          '.pf-anchor-rect',
          { scaleX: 0, opacity: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.44,
            stagger: 0.035,
          },
          0.16
        )
        .fromTo(
          '.pf-construct-node',
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.48,
            stagger: 0.045,
          },
          0.18
        )
        .fromTo(
          '.pf-clipped-slice',
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 0.44,
            stagger: 0.03,
            clearProps: 'transform',
          },
          0.26
        )

      if (!reducedMotion) {
        // 默认常态动效 1：PÖRTFŐLIÕ 三组彩色重音符号低频舒缓呼吸（拉长周期避免闪烁焦躁感）
        gsap.to('.pf-diacritic', {
          y: (i) => (i % 2 === 0 ? -3.5 : 3),
          rotation: (i) => (i === 1 ? 2 : i === 2 ? -2.5 : 0),
          transformOrigin: 'center',
          duration: 5.2,
          stagger: 0.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 1.2,
        })

        // 默认常态动效 2：正负形色块视窗超慢周期微幅游走（移动端幅度收窄保证小字切割精准对齐）
        if (constructFieldRef.current) {
          const isNarrow = (window.innerWidth || 1600) <= 768
          gsap.to(constructFieldRef.current, {
            '--ax': isNarrow ? '2.5px' : '6px',
            '--ay': isNarrow ? '-2px' : '-4px',
            duration: 8.5,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            delay: 1.2,
          })
        }

        // 默认常态动效 3：5 枚主题色锚点块低频沉稳悬浮（移除连接线随机透明度闪烁，杜绝加载故障错觉）
        gsap.to('.pf-anchor-rect', {
          yPercent: (i) => (i % 2 === 0 ? -9 : 9),
          xPercent: (i) => (i % 3 === 0 ? 7 : -6),
          duration: (i) => 5.6 + i * 0.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 1.3,
        })

        // Hero 与个人介绍常态微动效：星芒太阳慢速旋转、四色叠圆沉稳浮动
        gsap.to('.hud-mini-orbs span, .ca-orb', {
          y: (i) => (i % 2 === 0 ? -3.5 : 3.5),
          duration: 3.6,
          stagger: 0.3,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.starburst-sun-svg', {
          rotation: 360,
          transformOrigin: '50% 50%',
          duration: 24,
          repeat: -1,
          ease: 'none',
        })
      }
    }, masterRef)

    return () => ctx.revert()
  }, [reducedMotion])

  // 右栏「个人介绍」纵向分屏滚轮进画动效（分层渐入、色带错位滑入、徽章弹入，消除生硬整块浮现）
  useEffect(() => {
    const ctx = gsap.context(() => {
      // 各段顶部胶囊标签渐入进画
      gsap.utils.toArray('.about-scroll-stage .graphic-sheet-index').forEach((idxBar) => {
        gsap.fromTo(
          idxBar,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: idxBar,
              start: 'top 92%',
              end: 'top 74%',
              scrub: 0.35,
            },
          }
        )
      })

      // 段落 01：DOOSAN 四层多色色带左右交错滑入进画 + 导语与联系胶囊依次浮现
      gsap.utils.toArray('.about-bio-stage .doosan-ribbon-stack > *').forEach((row, i) => {
        gsap.fromTo(
          row,
          {
            x: reducedMotion ? 0 : i % 2 === 0 ? -44 : 44,
            y: reducedMotion ? 0 : 24,
            opacity: 0,
            filter: 'blur(5px)',
          },
          {
            x: 0,
            y: 0,
            opacity: 1,
            filter: 'blur(0px)',
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '.about-bio-stage',
              start: `top ${92 - i * 3}%`,
              end: `top ${68 - i * 2}%`,
              scrub: 0.35,
            },
          }
        )
      })

      gsap.fromTo(
        '.about-scroll-lead, .about-tonal-contacts',
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.12,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.about-scroll-lead',
            start: 'top 92%',
            end: 'top 70%',
            scrub: 0.35,
          },
        }
      )

      // 段落 02：四组实验图形数据海报错落弹入进画 + 数字滚动递增
      gsap.utils.toArray('.gmetric-poster').forEach((poster, idx) => {
        gsap.fromTo(
          poster,
          {
            y: reducedMotion ? 0 : 46,
            x: reducedMotion ? 0 : idx % 2 === 0 ? -24 : 24,
            scale: 0.92,
            opacity: 0,
            filter: 'blur(4px)',
          },
          {
            y: 0,
            x: 0,
            scale: 1,
            opacity: 1,
            filter: 'blur(0px)',
            ease: 'power3.out',
            scrollTrigger: {
              trigger: poster,
              start: 'top 93%',
              end: 'top 70%',
              scrub: 0.35,
            },
          }
        )
      })

      // 段落 03：工作经历刊头与三组非对称定制图形+文案分步进画
      gsap.utils.toArray('.career-poster-masthead').forEach((head) => {
        gsap.fromTo(
          head,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: head,
              start: 'top 92%',
              end: 'top 72%',
              scrub: 0.35,
            },
          }
        )
      })

      gsap.utils.toArray('.about-career-stagger-item').forEach((card, idx) => {
        const isRight = idx % 2 === 1
        const art = card.querySelector('.career-unique-artwork')
        const copy = card.querySelector('.career-stagger-copy')

        if (art) {
          gsap.fromTo(
            art,
            {
              scale: 0.76,
              rotation: reducedMotion ? 0 : isRight ? 10 : -10,
              y: 34,
              opacity: 0,
            },
            {
              scale: 1,
              rotation: 0,
              y: 0,
              opacity: 1,
              ease: 'back.out(1.5)',
              scrollTrigger: {
                trigger: card,
                start: 'top 92%',
                end: 'top 68%',
                scrub: 0.38,
              },
            }
          )
        }

        if (copy) {
          gsap.fromTo(
            copy,
            {
              x: reducedMotion ? 0 : isRight ? 48 : -48,
              y: 28,
              opacity: 0,
              filter: 'blur(4px)',
            },
            {
              x: 0,
              y: 0,
              opacity: 1,
              filter: 'blur(0px)',
              ease: 'power3.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 90%',
                end: 'top 66%',
                scrub: 0.35,
              },
            }
          )
        }
      })

      // 段落 04：国家级奖项横条与设计工具栈色砖逐级进画
      gsap.utils.toArray('.graphic-award-strip').forEach((strip, idx) => {
        gsap.fromTo(
          strip,
          {
            x: reducedMotion ? 0 : idx % 2 === 0 ? -42 : 46,
            y: 22,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: strip,
              start: 'top 93%',
              end: 'top 72%',
              scrub: 0.35,
            },
          }
        )
      })

      gsap.utils.toArray('.tools-cluster-row').forEach((row, idx) => {
        gsap.fromTo(
          row,
          {
            x: reducedMotion ? 0 : idx % 2 === 0 ? -32 : 36,
            y: 24,
            opacity: 0,
          },
          {
            x: 0,
            y: 0,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 94%',
              end: 'top 74%',
              scrub: 0.35,
            },
          }
        )
      })

      ScrollTrigger.create({
        trigger: '.about-metrics-stage',
        start: 'top 82%',
        once: true,
        onEnter: () => {
          metrics.forEach((m, idx) => {
            const el = metricNumRefs.current[idx]
            if (!el) return
            const targetVal = parseInt(m.value, 10) || 0
            if (reducedMotion) {
              el.textContent = String(targetVal).padStart(2, '0')
              return
            }
            const counter = { val: 0 }
            gsap.to(counter, {
              val: targetVal,
              duration: 1.35,
              delay: idx * 0.09,
              ease: 'power3.out',
              onUpdate: () => {
                const rounded = Math.round(counter.val)
                el.textContent =
                  targetVal < 100 ? String(rounded).padStart(2, '0') : String(rounded)
              },
            })
          })

          gsap.fromTo(
            '.bb-orb, .t-blk',
            { scale: 0.4, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.75,
              stagger: 0.05,
              ease: 'back.out(1.8)',
            }
          )
        },
      })
    }, aboutStreamRef)

    return () => ctx.revert()
  }, [reducedMotion])

  // 首屏正负形色块窗口与几何锚点随光标轻微滑动，产生笔画正负切割动态响应
  useEffect(() => {
    if (reducedMotion) return undefined

    const onPointerMove = (e) => {
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      if (motionRef.current.currentScrolled >= vh * 0.42 || !act1StageRef.current) return
      const nx = e.clientX / vw - 0.5
      const ny = e.clientY / vh - 0.5

      if (constructFieldRef.current) {
        gsap.to(constructFieldRef.current, {
          '--mx': `${(nx * 18).toFixed(2)}px`,
          '--my': `${(ny * 10).toFixed(2)}px`,
          duration: 0.55,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      }

      gsap.to('.pf-anchor-rect', {
        x: (_, target) => nx * 12 * Number(target.dataset.depth || 1),
        y: (_, target) => ny * 8 * Number(target.dataset.depth || 1),
        duration: 0.7,
        ease: 'power2.out',
        overwrite: 'auto',
      })
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [reducedMotion])

  // 核心连续插值（按正常人阅读速度精调各阶段停留与过渡行程）：
  // 1) 0.00vh -> 0.10vh：首屏静止阅读缓冲，轻触滚轮不突兀跳走，且默认 0 人影；
  // 2) 0.10vh -> 1.04vh：「Ő」圆环平滑移至中央穿孔放大，人像严格居中内嵌同步长大；
  // 3) 1.08vh -> 2.18vh：Hero 构成星图稳定停留约 90vh（充足阅读姓名、方向、数据与联系方式，不会一闪而过）；
  // 4) 2.12vh -> 2.62vh：零黑场空窗，Hero 淡出的同时人像缩回左栏，右栏「个人介绍」首段无缝滑入阅读位。
  const applyChoreography = useCallback(
    (scrolled) => {
      const vw = viewport.w
      const vh = viewport.h
      const isCompact = vw <= 1024
      const { ox, oy, oRingR } = portalGeomRef.current

      // 1. 第一幕首页：预留 0.06vh 首屏阅读缓冲后，将红框「Ő」利落移向视口中央穿孔放大 (0.06vh -> 0.90vh)
      const portalT = clamp01((scrolled - vh * 0.06) / Math.max(1, vh * 0.84))
      const panEase = smoothstep(0.0, 0.72, portalT)
      const panX = (vw * 0.5 - ox) * panEase
      const panY = (vh * 0.48 - oy) * panEase
      const s1 = 1 + Math.pow(portalT, 2.0) * 14.8
      const op1 = 1 - smoothstep(0.44, 0.88, portalT)

      const portalCx = ox + panX
      const portalCy = oy + panY
      const ringRScreen = oRingR * s1

      // 关键过渡修复：一旦开始向「Ő」穿孔放大，立即将下方正负形色块与几何色砖先行柔和模糊消隐 (0 -> 0.17)，
      // 彻底杜绝下方绿色/彩色色块随放大倍率膨胀覆盖半屏造成的生硬切割感
      if (constructFieldRef.current) {
        const fieldOut = 1 - smoothstep(0.0, 0.17, portalT)
        const fieldShiftY = smoothstep(0.0, 0.2, portalT) * 20
        const fieldBlur = smoothstep(0.02, 0.17, portalT) * 6
        constructFieldRef.current.style.opacity = fieldOut.toFixed(3)
        constructFieldRef.current.style.transform = `translate3d(0, ${fieldShiftY.toFixed(1)}px, 0)`
        constructFieldRef.current.style.filter =
          fieldBlur > 0.12 ? `blur(${fieldBlur.toFixed(1)}px)` : 'none'
        constructFieldRef.current.style.visibility =
          fieldOut > 0.004 ? 'visible' : 'hidden'
      }

      if (act1StageRef.current) {
        const blur1 = smoothstep(0.5, 0.92, portalT) * 7
        const diacriticOp = 1 - smoothstep(0.2, 0.48, portalT)
        act1StageRef.current.style.setProperty('--diacritic-op', diacriticOp.toFixed(3))
        act1StageRef.current.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`
        act1StageRef.current.style.transform = `translate3d(${panX.toFixed(1)}px, ${panY.toFixed(1)}px, 0) scale(${s1.toFixed(4)})`
        act1StageRef.current.style.opacity = op1.toFixed(3)
        act1StageRef.current.style.filter =
          blur1 > 0.15 ? `blur(${blur1.toFixed(1)}px)` : 'none'
        act1StageRef.current.style.pointerEvents = portalT < 0.08 ? 'auto' : 'none'
      }

      if (videoWrapRef.current) {
        const vidOp = 1 - smoothstep(vh * 0.1, vh * 0.56, scrolled) * 0.88
        videoWrapRef.current.style.opacity = vidOp.toFixed(3)
      }

      // 2. 共享 2.5D 马赛克人像连续柔和过渡曲线（窄屏竖屏按视口高度保底铺满，防止人像底边半截悬空）
      const baseW = vh * 0.84
      const baseH = baseW / 0.77

      const embedU = 0.42
      const embedV = 0.31
      const embedScale = (ringRScreen * 2.46) / Math.max(1, baseH)
      const embedLeft = portalCx - embedU * baseW * embedScale
      const embedTop = portalCy - embedV * baseH * embedScale

      const heroRenderH = isCompact
        ? Math.max(vh * 1.16, (vw * 1.34) / 0.77)
        : (vw * 1.15) / 0.77
      const heroRenderW = heroRenderH * 0.77
      const heroScale = heroRenderW / Math.max(1, baseW)
      const heroLeft = isCompact ? (vw - heroRenderW) * 0.5 : -0.048 * vw
      const heroTop = isCompact ? -0.09 * heroRenderH : -0.225 * heroRenderH

      const padX = Math.min(52, Math.max(24, vw * 0.03))
      const containerW = Math.min(1740, vw - padX * 2)
      const containerLeft = (vw - containerW) * 0.5

      const dockW = isCompact
        ? Math.min(280, vw * 0.62)
        : Math.min(392, containerW * 0.245)
      const dockScale = dockW / Math.max(1, baseW)
      const dockH = baseH * dockScale
      const dockLeft = isCompact ? (vw - dockW) * 0.5 : containerLeft
      const dockTop = isCompact ? 56 : Math.max(44, (vh - dockH) * 0.48)

      const toHeroT = smoothstep(vh * 0.54, vh * 1.02, scrolled)
      const dockT = smoothstep(vh * 1.58, vh * 2.04, scrolled)

      let curLeft = embedLeft + (heroLeft - embedLeft) * toHeroT
      let curTop = embedTop + (heroTop - embedTop) * toHeroT
      let curScale = embedScale + (heroScale - embedScale) * toHeroT

      if (dockT > 0) {
        curLeft = curLeft + (dockLeft - curLeft) * dockT
        curTop = curTop + (dockTop - curTop) * dockT
        curScale = curScale + (dockScale - curScale) * dockT
      }

      const fadeInOp = smoothstep(vh * 0.08, vh * 0.4, scrolled)
      const emergeBlur = (1 - smoothstep(vh * 0.08, vh * 0.35, scrolled)) * 3.0
      const bgDimIn = smoothstep(vh * 0.74, vh * 1.0, scrolled)
      const bgDimOut = 1 - smoothstep(vh * 1.62, vh * 2.06, scrolled)
      const bgDimT = Math.min(bgDimIn, bgDimOut)

      const heroBgOpacityScale = 1 - bgDimT * 0.24
      const compactDim = isCompact ? 1 - dockT * 0.82 : 1
      const finalPortraitOp = fadeInOp * heroBgOpacityScale * compactDim
      const portraitBrightness = 1 - bgDimT * 0.72

      if (portraitMorphRef.current) {
        portraitMorphRef.current.style.width = `${baseW.toFixed(1)}px`
        portraitMorphRef.current.style.height = `${baseH.toFixed(1)}px`
        portraitMorphRef.current.style.transform = `translate3d(${curLeft.toFixed(1)}px, ${curTop.toFixed(1)}px, 0) scale(${curScale.toFixed(4)})`
        portraitMorphRef.current.style.opacity = finalPortraitOp.toFixed(3)

        const filterParts = []
        if (emergeBlur > 0.08) {
          filterParts.push(`blur(${emergeBlur.toFixed(2)}px)`)
        }
        if (bgDimT > 0.005) {
          filterParts.push(`brightness(${portraitBrightness.toFixed(3)})`)
        }
        portraitMorphRef.current.style.filter =
          filterParts.length > 0 ? filterParts.join(' ') : 'none'

        portraitMorphRef.current.style.visibility =
          finalPortraitOp > 0.003 ? 'visible' : 'hidden'

        const localOuterR = (ringRScreen * 1.01) / Math.max(0.001, curScale)
        const maxDiag = Math.hypot(baseW, baseH) * 1.32
        if (portalT < 0.94 && localOuterR < maxDiag) {
          const localCx = (portalCx - curLeft) / Math.max(0.001, curScale)
          const localCy = (portalCy - curTop) / Math.max(0.001, curScale)
          const radialMask = `radial-gradient(circle ${localOuterR.toFixed(1)}px at ${localCx.toFixed(1)}px ${localCy.toFixed(1)}px, #000 0%, #000 76%, rgba(0,0,0,0.46) 91%, transparent 100%)`
          portraitMorphRef.current.style.webkitMaskImage = radialMask
          portraitMorphRef.current.style.maskImage = radialMask
        } else {
          portraitMorphRef.current.style.webkitMaskImage = 'none'
          portraitMorphRef.current.style.maskImage = 'none'
        }
      }

      // 3. 第二幕：Hero 构成星图 —— 三组节点分层次错位渐入进画，紧凑阅读后利落退场（先于 #about 入场，杜绝重叠）
      if (firstEdHudRef.current) {
        const hudMasterIn = smoothstep(vh * 0.83, vh * 1.0, scrolled)
        const hudOut = 1 - smoothstep(vh * 1.54, vh * 1.74, scrolled)
        const hudOp = Math.min(hudMasterIn, hudOut)
        const exitBlur = (1 - hudOut) * 5

        firstEdHudRef.current.style.opacity = hudOp.toFixed(3)
        firstEdHudRef.current.style.filter =
          exitBlur > 0.12 ? `blur(${exitBlur.toFixed(1)}px)` : 'none'
        firstEdHudRef.current.style.pointerEvents = hudOp > 0.45 ? 'auto' : 'none'

        const nodeA = firstEdHudRef.current.querySelector('.hud-node-identity')
        const nodeB = firstEdHudRef.current.querySelector('.hud-node-stats')
        const nodeC = firstEdHudRef.current.querySelector('.hud-node-contacts')
        const linesSvg = firstEdHudRef.current.querySelector('.hero-hud-lines-svg')

        const tA = smoothstep(vh * 0.85, vh * 1.02, scrolled)
        const tLines = smoothstep(vh * 0.89, vh * 1.07, scrolled)
        const tB = smoothstep(vh * 0.92, vh * 1.09, scrolled)
        const tC = smoothstep(vh * 0.97, vh * 1.14, scrolled)
        const outShift = (1 - hudOut) * -22

        if (nodeA) {
          nodeA.style.opacity = Math.min(tA, hudOut).toFixed(3)
          nodeA.style.transform = `translate3d(${((1 - tA) * -36).toFixed(1)}px, ${((1 - tA) * 22 + outShift).toFixed(1)}px, 0) scale(${(0.94 + tA * 0.06).toFixed(3)})`
        }
        if (linesSvg) {
          linesSvg.style.opacity = Math.min(tLines, hudOut).toFixed(3)
          linesSvg.style.transform = `translate3d(0, ${((1 - tLines) * 14 + outShift).toFixed(1)}px, 0)`
        }
        if (nodeB) {
          nodeB.style.opacity = Math.min(tB, hudOut).toFixed(3)
          nodeB.style.transform = `translate3d(${((1 - tB) * 40).toFixed(1)}px, ${((1 - tB) * 24 + outShift).toFixed(1)}px, 0) scale(${(0.94 + tB * 0.06).toFixed(3)})`
        }
        if (nodeC) {
          nodeC.style.opacity = Math.min(tC, hudOut).toFixed(3)
          nodeC.style.transform = `translate3d(${((1 - tC) * -30).toFixed(1)}px, ${((1 - tC) * 26 + outShift).toFixed(1)}px, 0)`
        }
      }

      // 4. 第三幕：左栏粘性人像底部极简无分割线署名
      if (plaqueRef.current) {
        const plaqueOp = isCompact
          ? 0
          : smoothstep(vh * 1.98, vh * 2.16, scrolled)
        const plaqueX = dockLeft
        const plaqueY = Math.min(vh - 64, dockTop + dockH - 6)
        plaqueRef.current.style.width = `${dockW.toFixed(1)}px`
        plaqueRef.current.style.transform = `translate3d(${plaqueX.toFixed(1)}px, ${(plaqueY + (1 - plaqueOp) * 14).toFixed(1)}px, 0)`
        plaqueRef.current.style.opacity = plaqueOp.toFixed(3)
      }
    },
    [viewport.h, viewport.w]
  )

  const scheduleTick = useCallback(() => {
    const m = motionRef.current
    if (m.rafId) return

    const tick = () => {
      const diff = m.targetScrolled - m.currentScrolled
      if (Math.abs(diff) < 0.3) {
        m.currentScrolled = m.targetScrolled
        m.rafId = 0
        applyChoreography(m.currentScrolled)
        return
      }
      // 响应跟手且不拖沓的自然阻尼 (0.155)
      m.currentScrolled += diff * (reducedMotion ? 0.45 : 0.155)
      applyChoreography(m.currentScrolled)
      m.rafId = window.requestAnimationFrame(tick)
    }

    m.rafId = window.requestAnimationFrame(tick)
  }, [applyChoreography, reducedMotion])

  const syncFromScroll = useCallback(
    (immediate = false) => {
      const master = masterRef.current
      if (!master) return
      const rect = master.getBoundingClientRect()
      const maxScroll = Math.max(1, master.offsetHeight - window.innerHeight)
      const scrolled = Math.max(0, Math.min(maxScroll, -rect.top))

      const m = motionRef.current
      m.targetScrolled = scrolled
      if (immediate || !m.initialized) {
        m.currentScrolled = scrolled
        m.initialized = true
        applyChoreography(scrolled)
      } else {
        scheduleTick()
      }
    },
    [applyChoreography, scheduleTick]
  )

  useEffect(() => {
    measurePortalGeometry()
    syncFromScroll(true)

    const onScroll = () => syncFromScroll(false)
    const onResize = () => {
      const nw = window.innerWidth || 1600
      const nh = window.innerHeight || 900
      setViewport((prev) => {
        // 忽略手机浏览器地址栏在滑动时自动收起/展开造成的细微高度抖动，防止穿孔缩放跳帧
        if (nw <= 768 && Math.abs(nw - prev.w) <= 2 && Math.abs(nh - prev.h) < 135) {
          return prev
        }
        return { w: nw, h: nh }
      })
      measurePortalGeometry()
      syncFromScroll(true)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (motionRef.current.rafId) {
        window.cancelAnimationFrame(motionRef.current.rafId)
        motionRef.current.rafId = 0
      }
    }
  }, [measurePortalGeometry, syncFromScroll])

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev))
      }, 2000)
    } catch {
      // 忽略剪贴板受限环境
    }
  }

  const mainExp = experiences[0]
  const allTools = skillTools

  return (
    <section id="hero" ref={masterRef} className="opening-master-section">
      {/* ================================================================
          粘性全屏主舞台（首页 PÖRTFŐLIÕ -> 第一版布局巨幅特写 Hero -> 个人介绍左栏粘性人像）
          ================================================================ */}
      <div ref={stickyRef} className="opening-sticky-viewport">
        {/* 静态不可见参考盒：恒定提供未缩放前「Ő」圆环精确像素坐标 */}
        <div className="container-1700 pf-static-measure-shell" aria-hidden="true">
          <div ref={measureBoxRef} className="pf-static-wordmark-box" />
        </div>

        {/* 暗色动态光影氛围底幕 */}
        <div ref={videoWrapRef} className="opening-video-layer">
          <HeroVideoBackdrop />
        </div>

        {/* ================================================================
            共享无底 2.5D 鼠标视角跟随马赛克人像（默认 0 隐藏；滚动后从 Ő 放大至 2.16x 满屏肩胸特写）
            ================================================================ */}
        <div ref={portraitMorphRef} className="opening-portrait-morph">
          <MosaicPortrait src={profile.portrait} reducedMotion={reducedMotion} cols={92} />
        </div>

        {/* ================================================================
            第二幕：图1 构成主义错落色带与斜线牵引 Hero 档案层（叠于压暗 2.5D 马赛克人像之上，呼应全站图形字体语言）
            ================================================================ */}
        <div ref={firstEdHudRef} className="first-ed-hero-board is-graphic-constellation">
          {/* 右半场错落非对称三节点构成星图 */}
          <div className="hero-hud-constellation">
            <svg
              className="hero-hud-lines-svg"
              viewBox="0 0 760 540"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line x1="258" y1="138" x2="368" y2="214" />
              <line x1="354" y1="322" x2="226" y2="398" />
              <rect x="376" y="198" width="14" height="28" fill="#FFE142" />
              <rect x="194" y="392" width="18" height="18" fill="#9F8EF8" />
            </svg>

            {/* 节点 A（左上）：DOOSAN 错位平铺多色身份色带（含 AIGC 标签） */}
            <div className="hud-node hud-node-identity">
              <div className="hud-strip-row">
                <span className="hud-tape tape-green">
                  {profile.name} · {profile.englishName}
                </span>
                <span className="hud-tape tape-yellow">01/2000</span>
              </div>
              <div className="hud-strip-row is-indented">
                <span className="hud-tape tape-lavender">文旅视觉</span>
                <span className="hud-tape tape-cream">展览展示 · 活动创意</span>
                <span className="hud-tape tape-cyan">AIGC</span>
              </div>
            </div>

            {/* 节点 B（中右错位）：三组跳动档案数字 + 切口紫青常驻地色砖 */}
            <div className="hud-node hud-node-stats">
              <div className="hud-mini-orbs" aria-hidden="true">
                <span className="hmo-y" />
                <span className="hmo-c" />
                <span className="hmo-o" />
                <span className="hmo-g" />
              </div>

              <div className="hud-stats-cluster">
                <div className="hud-stat-chip">
                  <strong>04+</strong>
                  <span>实战设计经验</span>
                </div>
                <div className="hud-stat-chip is-shifted">
                  <strong>13</strong>
                  <span>完整项目档案</span>
                </div>
                <div className="hud-stat-chip">
                  <strong>02</strong>
                  <span>计算机设计大赛奖</span>
                </div>
              </div>

              <div className="hud-base-cutout">
                <span className="hud-base-kicker">BASE</span>
                <strong>贵州 · 贵阳</strong>
              </div>
            </div>

            {/* 节点 C（左下回摆）：错位可点击复制联系胶带条 */}
            <div className="hud-node hud-node-contacts">
              <button
                type="button"
                className="hud-contact-strip"
                data-cursor="复制"
                onClick={() => handleCopy(profile.phoneRaw, 'hud-tel')}
                title="点击复制电话/微信"
              >
                <em className="hcs-tag tag-green">TEL / WX</em>
                <span className="hcs-val">
                  {copiedKey === 'hud-tel' ? '已复制电话' : profile.phone}
                </span>
              </button>

              <button
                type="button"
                className="hud-contact-strip is-offset-right"
                data-cursor="复制"
                onClick={() => handleCopy(profile.email, 'hud-mail')}
                title="点击复制邮箱"
              >
                <em className="hcs-tag tag-pink">E-MAIL</em>
                <span className="hcs-val">
                  {copiedKey === 'hud-mail' ? '已复制邮箱' : profile.email}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 第三幕左栏粘性人像底部无分割线铭牌 */}
        <div ref={plaqueRef} className="about-dock-caption">
          <div className="plaque-name">
            <strong>{profile.name}</strong>
            <span>· {profile.englishName}</span>
          </div>
          <div className="plaque-sub">{profile.location}</div>
        </div>

        {/* ================================================================
            第一幕：首页「PÖRTFŐLIÕ」+ 克制秩序感正负形反白实验排版（默认「Ő」内纯净无影）
            ================================================================ */}
        <div ref={act1StageRef} className="act1-homepage-layer">
          <div className="container-1700 pf-poster-shell">
            {/* 顶部主字标（去除多余交叉曲线与副标堆叠，保持极简干净） */}
            <div className="pf-top-wordmark-wrap">
              <svg
                className="pf-wordmark-svg"
                viewBox="0 0 1660 326"
                role="img"
                aria-label="PORTFOLIO"
              >
                {/* P */}
                <g className="pf-glyph">
                  <rect x="24" y="28" width="34" height="208" fill="currentColor" />
                  <path
                    d="M 56 45 H 102 A 50 50 0 0 1 102 145 H 56"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="34"
                  />
                </g>

                {/* Ö —— 双圆点呼应后文空间光影暖橙色 #FF8709 */}
                <g className="pf-glyph">
                  <circle
                    cx="286"
                    cy="188"
                    r="88"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="14"
                  />
                  <g className="pf-diacritic">
                    <circle cx="264" cy="66" r="11.5" fill="#FF8709" />
                    <circle cx="308" cy="66" r="11.5" fill="#FF8709" />
                  </g>
                </g>

                {/* R */}
                <g className="pf-glyph">
                  <rect x="424" y="30" width="34" height="212" fill="currentColor" />
                  <path
                    d="M 456 47 H 504 A 50 50 0 0 1 504 147 H 456"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="34"
                  />
                  <path
                    d="M 498 140 L 566 242"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="34"
                  />
                </g>

                {/* T */}
                <g className="pf-glyph">
                  <rect x="604" y="82" width="162" height="34" fill="currentColor" />
                  <rect x="668" y="82" width="34" height="196" fill="currentColor" />
                </g>

                {/* F */}
                <g className="pf-glyph">
                  <rect x="808" y="66" width="34" height="226" fill="currentColor" />
                  <rect x="808" y="66" width="138" height="34" fill="currentColor" />
                  <rect x="808" y="160" width="116" height="32" fill="currentColor" />
                </g>

                {/* Ő —— 滚动时穿孔放大的锚点圆环 */}
                <g className="pf-glyph">
                  <circle
                    cx="1072"
                    cy="170"
                    r="86"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="14"
                  />
                  <g className="pf-diacritic" stroke="#0AE448">
                    <line
                      x1="1050"
                      y1="60"
                      x2="1068"
                      y2="18"
                      strokeWidth="10.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="1084"
                      y1="60"
                      x2="1102"
                      y2="18"
                      strokeWidth="10.5"
                      strokeLinecap="round"
                    />
                  </g>
                </g>

                {/* L */}
                <g className="pf-glyph">
                  <rect x="1206" y="86" width="34" height="200" fill="currentColor" />
                  <rect x="1206" y="252" width="128" height="34" fill="currentColor" />
                </g>

                {/* I */}
                <g className="pf-glyph">
                  <rect x="1368" y="110" width="36" height="202" fill="currentColor" />
                </g>

                {/* Õ —— 波浪符呼应后文全案视觉电光紫 #A374FF */}
                <g className="pf-glyph">
                  <circle
                    cx="1536"
                    cy="186"
                    r="85"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="14"
                  />
                  <path
                    className="pf-diacritic"
                    d="M 1498 68 C 1510 46, 1526 46, 1536 60 C 1546 74, 1562 74, 1574 52"
                    fill="none"
                    stroke="#A374FF"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            </div>

            {/* 满宽横向构成主义正负形小字实验场：PC 端撑满 1700px 横向版心；手机端自动切换为竖幅 Z 字错落构成海报 */}
            <div ref={constructFieldRef} className="pf-construct-field">
              <svg
                className="pf-construct-lines-svg pf-lines-desktop"
                viewBox="0 0 1660 480"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {/* 横跨左右全版面的建筑感直线牵引（严格避开文字，撑满横向气场） */}
                <line className="pf-construct-line is-accent-green" x1="74" y1="80" x2="538" y2="70" />
                <line className="pf-construct-line" x1="72" y1="114" x2="154" y2="152" />
                <line className="pf-construct-line" x1="268" y1="222" x2="402" y2="354" />
                <line className="pf-construct-line is-accent-pink" x1="438" y1="372" x2="574" y2="314" />
                <line className="pf-construct-line" x1="602" y1="88" x2="688" y2="208" />
                <line className="pf-construct-line" x1="606" y1="70" x2="964" y2="114" />
                <line className="pf-construct-line" x1="820" y1="314" x2="954" y2="384" />
                <line className="pf-construct-line is-accent-cyan" x1="1084" y1="184" x2="996" y2="354" />
                <line className="pf-construct-line is-accent-lavender" x1="1228" y1="116" x2="1546" y2="86" />
                <line className="pf-construct-line" x1="1574" y1="118" x2="1486" y2="258" />
                <line className="pf-construct-line" x1="1022" y1="386" x2="1308" y2="338" />
              </svg>

              {/* 手机竖屏专属建筑斜线网络：精准牵引竖向 Z 字错落四节点与五枚色彩锚点，告别中间大块空洞 */}
              <svg
                className="pf-construct-lines-svg pf-lines-mobile"
                viewBox="0 0 360 540"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <line className="pf-construct-line is-accent-green" x1="196" y1="54" x2="312" y2="54" />
                <line className="pf-construct-line" x1="316" y1="84" x2="236" y2="148" />
                <line className="pf-construct-line" x1="56" y1="118" x2="56" y2="176" />
                <line className="pf-construct-line is-accent-lavender" x1="74" y1="196" x2="164" y2="242" />
                <line className="pf-construct-line" x1="190" y1="256" x2="288" y2="306" />
                <line className="pf-construct-line is-accent-cyan" x1="214" y1="342" x2="294" y2="324" />
                <line className="pf-construct-line is-accent-pink" x1="118" y1="382" x2="64" y2="432" />
                <line className="pf-construct-line" x1="78" y1="452" x2="176" y2="452" />
              </svg>

              {/* 5 枚横向分布的实心色彩呼应锚点块 */}
              {CONSTRUCT_ANCHORS.map((anc) => (
                <span
                  key={anc.id}
                  data-depth={anc.depth}
                  className={`pf-anchor-rect ${anc.className}`}
                  aria-hidden="true"
                />
              ))}

              {/* 4 组横跨左、中左、中右、右缘的双语正负形切割节点（块外暖白字，块内精准深黑字 + 品牌主题色块） */}
              {CONSTRUCT_NODES.map((node) => (
                <div key={node.id} className={`pf-construct-node ${node.className}`}>
                  <div className="pf-node-copy pf-copy-light">
                    <span className="pf-cn-line">{node.cn}</span>
                    {node.en.map((line) => (
                      <span key={line} className="pf-en-line">
                        {line}
                      </span>
                    ))}
                  </div>

                  {node.slices.map((sl) => (
                    <div
                      key={sl.id}
                      className="pf-clipped-slice"
                      style={{
                        '--slice-bg': sl.bg,
                        '--t': sl.t,
                        '--l': sl.l,
                        '--w': sl.w,
                        '--h': sl.h,
                        '--f': sl.factor,
                      }}
                      aria-hidden="true"
                    >
                      <div className="pf-node-copy pf-copy-dark">
                        <span className="pf-cn-line">{node.cn}</span>
                        {node.en.map((line) => (
                          <span key={line} className="pf-en-line">
                            {line}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 为「首屏 -> Ő 穿孔放大 -> 第一版布局巨幅 Hero 主屏」预留的滚轮行程 */}
      <div className="opening-cinema-spacer" aria-hidden="true" />

      {/* ================================================================
          第三幕：向下滚动式「个人介绍」叙事流（参考构成海报：叠圆、错位色带、切口色条与阶梯模块排版，零白线分割）
          ================================================================ */}
      <div id="about" ref={aboutStreamRef} className="container-1700 about-vertical-stream">
        <div className="about-stream-grid">
          <div className="about-stream-left-placeholder" aria-hidden="true" />

          <div className="about-stream-col-right">
            {/* 段落 01：个人简介 —— 参考 DOOSAN 错位多色平铺色带字标排版 */}
            <article className="about-scroll-stage about-bio-stage">
              <div className="graphic-sheet-index">
                <span className="graphic-pill-badge">
                  <i />
                  个人简介
                </span>
              </div>

              {/* 紧贴堆叠不等宽多色色带主标题（增加 AIGC 色带标签） */}
              <h2
                className="doosan-ribbon-stack"
                aria-label="4年+ 文旅展陈、城市光影与演艺、大型活动全案视觉、AIGC 商业管线与现场落地"
              >
                <span className="doosan-strip strip-lavender">4年+ 文旅展陈</span>
                <span className="doosan-strip-row">
                  <span className="doosan-strip strip-yellow">城市光影与演艺</span>
                  <span className="doosan-strip strip-pink" aria-hidden="true">
                    ✦ KV
                  </span>
                </span>
                <span className="doosan-strip-row">
                  <span className="doosan-strip strip-green">大型活动全案视觉</span>
                  <span className="doosan-strip strip-cream">AIGC</span>
                </span>
                <span className="doosan-strip-row">
                  <span className="doosan-strip strip-cyan">概念推演</span>
                  <span className="doosan-strip strip-coral">→ 现场落地</span>
                </span>
              </h2>

              <p className="about-scroll-lead">
                长期参与国家级文旅展会、城市灯光秀、跨年建筑激光 Mapping
                与剧场演艺舞美项目，打通从前期空间概念推演、AIGC
                商业视觉资产到现场高还原落地的完整闭环。
              </p>

              <div className="about-tonal-contacts">
                <button
                  type="button"
                  className="about-tonal-chip is-high-contrast"
                  data-cursor="复制"
                  onClick={() => handleCopy(profile.phoneRaw, 'bio-phone')}
                >
                  <span>TEL / WX · {profile.phone}</span>
                  {copiedKey === 'bio-phone' ? <Check size={13} /> : <Copy size={13} />}
                </button>

                <button
                  type="button"
                  className="about-tonal-chip"
                  data-cursor="复制"
                  onClick={() => handleCopy(profile.email, 'bio-email')}
                >
                  <span>{profile.email}</span>
                  {copiedKey === 'bio-email' ? <Check size={13} /> : <Copy size={13} />}
                </button>

                <span className="about-tonal-chip is-static">
                  BASE · {profile.location}
                </span>
              </div>
            </article>

            {/* 段落 02：项目核心数据 —— 四组独立实验图形字体徽章 */}
            <article className="about-scroll-stage about-metrics-stage">
              <div className="graphic-sheet-index">
                <span className="graphic-pill-badge">
                  <i />
                  项目沉淀
                </span>
              </div>

              <div className="graphic-metrics-posters">
                {/* 徽章 1：BIOBLITZ 四色交叠圆锁定核心数字 + 侧接双色构成胶带（消除白字撞亮色圆边缘问题） */}
                <div className="gmetric-poster gmetric-bioblitz">
                  <div className="bioblitz-orbs-lockup">
                    <div className="bioblitz-orbs" aria-hidden="true">
                      <span className="bb-orb orb-y" />
                      <span className="bb-orb orb-b" />
                      <span className="bb-orb orb-o" />
                      <span className="bb-orb orb-g" />
                    </div>
                    <strong
                      className="bioblitz-center-num"
                      ref={(el) => {
                        metricNumRefs.current[0] = el
                      }}
                    >
                      {metrics[0].value.padStart(2, '0')}
                    </strong>
                  </div>

                  <div className="gmetric-side-tapes is-overlap-left">
                    <span className="gm-tape is-yellow">{metrics[0].suffix}</span>
                    <span className="gm-tape is-cream">{metrics[0].label}</span>
                  </div>
                </div>

                {/* 徽章 2：popo 跃动错位大字 + 紧贴咬合锯齿星芒太阳（消除右侧大幅断层空隙） */}
                <div className="gmetric-poster gmetric-starburst">
                  <div className="starburst-tight-lockup">
                    <div className="gmetric-bouncy-copy">
                      <div className="gmetric-num-line is-bouncy">
                        <strong
                          ref={(el) => {
                            metricNumRefs.current[1] = el
                          }}
                        >
                          {metrics[1].value}
                        </strong>
                        <span>{metrics[1].suffix}</span>
                      </div>
                      <span className="gm-tape is-pink">{metrics[1].label}</span>
                    </div>

                    <svg
                      className="starburst-sun-svg"
                      viewBox="0 0 120 120"
                      aria-hidden="true"
                    >
                      <polygon
                        fill="#FFD426"
                        points="60,4 67,11 76,6 81,15 91,12 93,22 103,22 102,32 112,35 108,45 116,50 110,59 116,67 108,74 112,84 102,88 103,98 93,98 91,108 81,105 76,114 67,109 60,116 53,109 44,114 39,105 29,108 27,98 17,98 18,88 8,84 12,74 4,67 10,59 4,50 12,45 8,35 18,32 17,22 27,22 29,12 39,15 44,6 53,11"
                      />
                    </svg>
                  </div>
                </div>

                {/* 徽章 3：阶梯翠绿几何方块簇 + 右侧阶梯缺口嵌合大字与色带（消除白字压方块黑缝问题） */}
                <div className="gmetric-poster gmetric-tetris">
                  <div className="tetris-cluster" aria-hidden="true">
                    <span className="t-blk t-top" />
                    <span className="t-blk t-mid-l" />
                    <span className="t-blk t-mid-c" />
                    <span className="t-blk t-bot-l" />
                    <span className="t-blk t-bot-c" />
                    <span className="t-blk t-bot-r" />
                    <em className="tetris-corner-code">P.01—13</em>
                  </div>

                  <div className="tetris-side-copy">
                    <div className="gmetric-num-line">
                      <strong
                        ref={(el) => {
                          metricNumRefs.current[2] = el
                        }}
                      >
                        {metrics[2].value}
                      </strong>
                      <span className="gm-unit-green">{metrics[2].suffix}</span>
                    </div>
                    <span className="gm-tape is-green">{metrics[2].label}</span>
                  </div>
                </div>

                {/* 徽章 4：APIECEOF 紧凑等宽紫色 X 横梁（收敛多余过长紫条，与 100% 严密对齐） */}
                <div className="gmetric-poster gmetric-apiece">
                  <div className="apiece-notched-bar">
                    <div className="apiece-top-ribbon" aria-hidden="true">
                      <span className="apiece-v-notch">X</span>
                    </div>
                    <div className="apiece-cutout-body">
                      <div className="gmetric-num-line">
                        <strong
                          ref={(el) => {
                            metricNumRefs.current[3] = el
                          }}
                        >
                          {metrics[3].value}
                        </strong>
                        <span>{metrics[3].suffix}</span>
                      </div>
                      <span className="gm-tape is-cyan">{metrics[3].label}</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>

            {/* 段落 03：工作经历 —— 左右错落交错 + 三组独立定制图形字体徽章 */}
            <article className="about-scroll-stage about-career-stage">
              <div className="graphic-sheet-index">
                <span className="graphic-pill-badge">
                  <i />
                  工作经历
                </span>
              </div>

              <div className="career-poster-masthead is-asymmetric-head">
                <h3 className="about-company-title">{mainExp.org}</h3>
                <span className="doosan-role-strip is-tilted">{mainExp.role}</span>
                <span className="doosan-period-tape">{mainExp.period}</span>
              </div>

              <div className="about-career-stagger-flow">
                {CAREER_STAGES.map((item, idx) => {
                  const isRight = idx % 2 === 1
                  return (
                    <div
                      key={item.index}
                      className={`about-career-stagger-item c-slot-${idx + 1} ${
                        isRight ? 'is-right' : 'is-left'
                      }`}
                    >
                      {/* 三组完全不同的独立图形字体作品，彻底告别重复规整模板 */}
                      <div className="career-unique-artwork" aria-hidden="true">
                        {idx === 0 && (
                          <div className="c-art-bioblitz">
                            <span className="ca-orb o-1" />
                            <span className="ca-orb o-2" />
                            <span className="ca-orb o-3" />
                            <span className="ca-orb o-4" />
                            <div className="ca-bb-label">
                              <strong>01</strong>
                              <span>MAPPING</span>
                            </div>
                          </div>
                        )}

                        {idx === 1 && (
                          <svg className="c-art-arch" viewBox="0 0 180 156" fill="none">
                            <path
                              d="M 34 52 L 66 46 C 68 16, 114 10, 128 40 L 150 96 C 158 120, 140 144, 112 142 L 44 140 Z"
                              fill="#A6F826"
                            />
                            <text
                              x="70"
                              y="24"
                              fill="#FFFCE1"
                              fontSize="8.5"
                              fontWeight="700"
                              transform="rotate(-34 70 24)"
                            >
                              BRAND KV
                            </text>
                            <text
                              x="130"
                              y="44"
                              fill="#FFFCE1"
                              fontSize="8.5"
                              fontWeight="700"
                              transform="rotate(66 130 44)"
                            >
                              FESTIVAL
                            </text>
                            <text
                              x="82"
                              y="94"
                              fill="#0E100F"
                              fontSize="24"
                              fontWeight="900"
                              transform="rotate(-16 82 94)"
                            >
                              02
                            </text>
                            <text
                              x="80"
                              y="112"
                              fill="#0E100F"
                              fontSize="10.5"
                              fontWeight="800"
                              transform="rotate(-16 80 112)"
                            >
                              EXPO &amp; KV
                            </text>
                          </svg>
                        )}

                        {idx === 2 && (
                          <svg className="c-art-poly" viewBox="0 0 188 152" fill="none">
                            <rect x="54" y="30" width="58" height="14" fill="#FFE142" />
                            <rect
                              x="116"
                              y="36"
                              width="44"
                              height="14"
                              transform="rotate(46 116 36)"
                              fill="#9F8EF8"
                            />
                            <rect x="136" y="72" width="14" height="34" fill="#33C5F3" />
                            <rect x="70" y="110" width="60" height="14" fill="#FFE142" />
                            <rect
                              x="38"
                              y="82"
                              width="44"
                              height="14"
                              transform="rotate(48 38 82)"
                              fill="#FFA8E4"
                            />
                            <rect x="34" y="46" width="14" height="32" fill="#48E558" />
                            <text x="54" y="23" fill="#FFFCE1" fontSize="11.5" fontWeight="800">
                              03_AIGC
                            </text>
                            <text
                              x="132"
                              y="34"
                              fill="#FFFCE1"
                              fontSize="10.5"
                              fontWeight="700"
                              transform="rotate(46 132 34)"
                            >
                              BOOK
                            </text>
                            <text x="74" y="138" fill="#FFFCE1" fontSize="11" fontWeight="800" letterSpacing="0.08em">
                              LOCKED IP
                            </text>
                          </svg>
                        )}
                      </div>

                      <div className="career-stagger-copy">
                        <h4 className="about-career-card-title">{item.title}</h4>
                        <p className="about-career-card-desc">{item.detail}</p>
                        <div className="about-career-tags">
                          {item.tags.map((tag, tIdx) => (
                            <span
                              key={tag}
                              className={`career-color-tape ctape-${(idx * 2 + tIdx) % 5}`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </article>

            {/* 段落 04：教育、获奖与工具栈 —— 错位阶梯排布打破对齐拘谨感 */}
            <article className="about-scroll-stage about-edu-stage">
              <div className="graphic-sheet-index">
                <span className="graphic-pill-badge">
                  <i />
                  教育与工具
                </span>
              </div>

              <div className="career-poster-masthead is-asymmetric-head">
                <h3 className="about-company-title">武汉传媒学院</h3>
                <span className="doosan-period-tape is-cyan">
                  视觉传达设计（信息可视化方向）· 本科
                </span>
              </div>

              <div className="graphic-awards-strips is-staggered-awards">
                <div className="graphic-award-strip strip-accent-green">
                  <span className="ga-year">2022.06</span>
                  <strong className="ga-title">第十五届中国大学生计算机设计大赛</strong>
                  <em className="ga-prize">中南地区赛二等奖</em>
                </div>

                <div className="graphic-award-strip strip-accent-lavender is-shifted-award">
                  <span className="ga-year">2021.06</span>
                  <strong className="ga-title">第十四届中国大学生计算机设计大赛</strong>
                  <em className="ga-prize is-pink-prize">中南地区赛三等奖</em>
                </div>
              </div>

              <div className="doosan-tools-clusters" aria-label="设计工具栈">
                <div className="tools-cluster-row row-a">
                  {allTools.slice(0, 3).map((tool, i) => (
                    <span key={tool} className={`doosan-tool-brick brick-tone-${i % 5}`}>
                      {tool}
                    </span>
                  ))}
                </div>
                <div className="tools-cluster-row row-b">
                  {allTools.slice(3, 6).map((tool, i) => (
                    <span
                      key={tool}
                      className={`doosan-tool-brick brick-tone-${(i + 2) % 5}`}
                    >
                      {tool}
                    </span>
                  ))}
                </div>
                <div className="tools-cluster-row row-c">
                  {allTools.slice(6).map((tool, i) => (
                    <span
                      key={tool}
                      className={`doosan-tool-brick brick-tone-${(i + 4) % 5}`}
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
