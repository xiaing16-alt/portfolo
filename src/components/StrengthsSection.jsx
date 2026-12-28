import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { capabilities } from '../data/portfolioData'

gsap.registerPlugin(ScrollTrigger)

// 打破机械 L-R-L-R 均等节拍：3 大核心王牌能力放大突出 (is-lead)，3 项专项能力轻巧偏置穿插 (is-compact)
const CAP_EDITORIAL_PRESETS = [
  { align: 'left', tier: 'is-lead', artScale: 1.22 },
  { align: 'right', tier: 'is-lead', artScale: 1.18 },
  { align: 'right', tier: 'is-compact', artScale: 0.95 },
  { align: 'left', tier: 'is-lead', artScale: 1.2 },
  { align: 'left', tier: 'is-compact', artScale: 0.96 },
  { align: 'right', tier: 'is-compact', artScale: 0.96 },
]

/**
 * 六组一对一定制图形字体海报组件（严格致敬上传参考图中的 6 种实验图形字体构成）：
 * 0: BIOBLITZ 四色交叠圆环 + 紧缩黑体字
 * 1: ABSTRACT CENTER 荧光青柠拱门剪影 + 沿轮廓环绕微字
 * 2: 木++17 / LEMON 六边几何色条环 + 沿边旋转环绕字
 * 3: DOOSAN ART SCHOOL 四层无隙不等宽彩色胶带拼字
 * 4: popo toe-co 错位跳跃字母 + 锯齿星芒太阳圆盘
 * 5: Children's Institute 阶梯翠绿模块簇 + 嵌字排版
 */
function CapabilityPosterArtwork({ index }) {
  switch (index) {
    case 0:
      return (
        <div className="cap-art-stage art-bioblitz" aria-hidden="true">
          <div className="art-bb-orbs">
            <span className="morph-part art-bb-circle c-yellow" />
            <span className="morph-part art-bb-circle c-blue" />
            <span className="morph-part art-bb-circle c-orange" />
            <span className="morph-part art-bb-circle c-green" />
          </div>
          <div className="art-bb-words">
            <span>LASER &amp;</span>
            <span>MAPPING</span>
          </div>
        </div>
      )

    case 1:
      return (
        <div className="cap-art-stage art-abstract-arch" aria-hidden="true">
          <svg className="art-arch-svg" viewBox="0 0 250 210" fill="none">
            <path
              className="morph-part"
              d="M 52 72 L 94 64 C 96 24, 156 16, 174 54 L 204 128 C 216 162, 192 194, 154 192 L 64 190 Z"
              fill="#A6F826"
            />
            <text
              x="98"
              y="34"
              fill="#0E100F"
              fontSize="9.5"
              fontWeight="700"
              letterSpacing="0.06em"
              transform="rotate(-36 98 34)"
            >
              OPENING
            </text>
            <text
              x="176"
              y="56"
              fill="#0E100F"
              fontSize="9.5"
              fontWeight="700"
              letterSpacing="0.05em"
              transform="rotate(66 176 56)"
            >
              EXHIBITION KV
            </text>
            <text
              x="57"
              y="184"
              fill="#0E100F"
              fontSize="9.5"
              fontWeight="700"
              letterSpacing="0.06em"
              transform="rotate(-84 57 184)"
            >
              STAGE &amp; FLOAT
            </text>
            <text
              x="124"
              y="130"
              fill="#0E100F"
              fontSize="11.5"
              fontWeight="700"
              transform="rotate(-18 124 130)"
            >
              FULL-CASE
            </text>
            <text
              x="129"
              y="144"
              fill="#0E100F"
              fontSize="11.5"
              fontWeight="700"
              transform="rotate(-18 129 144)"
            >
              VISUAL
            </text>
          </svg>
        </div>
      )

    case 2:
      return (
        <div className="cap-art-stage art-polygon-ring" aria-hidden="true">
          <svg className="art-poly-svg" viewBox="0 0 250 200" fill="none">
            {/* 六段亮黄色构成主义色条围合成开放多边形环 */}
            <rect className="morph-part" x="76" y="42" width="76" height="18" fill="#FFE042" />
            <rect
              className="morph-part"
              x="156"
              y="50"
              width="58"
              height="18"
              transform="rotate(46 156 50)"
              fill="#FFE042"
            />
            <rect className="morph-part" x="184" y="96" width="18" height="44" fill="#FFE042" />
            <rect className="morph-part" x="98" y="144" width="78" height="18" fill="#FFE042" />
            <rect
              className="morph-part"
              x="56"
              y="108"
              width="58"
              height="18"
              transform="rotate(48 56 108)"
              fill="#FFE042"
            />
            <rect className="morph-part" x="52" y="62" width="18" height="42" fill="#FFE042" />

            {/* 沿多边形外周旋转伴随的实验文字 */}
            <text x="76" y="34" fill="#0E100F" fontSize="15" fontWeight="700" letterSpacing="0.06em">
              26P_画册
            </text>
            <text
              x="176"
              y="48"
              fill="#0E100F"
              fontSize="13.5"
              fontWeight="700"
              transform="rotate(46 176 48)"
            >
              POSTER
            </text>
            <text
              x="208"
              y="102"
              fill="#0E100F"
              fontSize="14"
              fontWeight="700"
              transform="rotate(90 208 102)"
            >
              版式
            </text>
            <text x="102" y="179" fill="#0E100F" fontSize="14.5" fontWeight="700" letterSpacing="0.12em">
              LAYOUT
            </text>
            <text
              x="34"
              y="100"
              fill="#0E100F"
              fontSize="14"
              fontWeight="700"
              transform="rotate(-90 34 100)"
            >
              UI
            </text>
          </svg>
        </div>
      )

    case 3:
      return (
        <div className="cap-art-stage art-doosan-strips" aria-hidden="true">
          <div className="art-doosan-box">
            <div className="morph-part art-ds-line ds-lav">LOCKED IP</div>
            <div className="morph-part art-ds-split">
              <span className="ds-yel">ASSET</span>
              <span className="ds-pnk">✦ AI</span>
            </div>
            <div className="morph-part art-ds-line ds-grn">STORYBOARD</div>
            <div className="morph-part art-ds-split">
              <span className="ds-cyn">SD</span>
              <span className="ds-cor">COMIC</span>
            </div>
          </div>
        </div>
      )

    case 4:
      return (
        <div className="cap-art-stage art-popo-sun" aria-hidden="true">
          <svg className="morph-part art-sun-svg" viewBox="0 0 120 120">
            <polygon
              fill="#FFD41F"
              points="60,4 67,11 76,6 81,15 91,12 93,22 103,22 102,32 112,35 108,45 116,50 110,59 116,67 108,74 112,84 102,88 103,98 93,98 91,108 81,105 76,114 67,109 60,116 53,109 44,114 39,105 29,108 27,98 17,98 18,88 8,84 12,74 4,67 10,59 4,50 12,45 8,35 18,32 17,22 27,22 29,12 39,15 44,6 53,11"
            />
          </svg>
          <div className="art-popo-letters">
            <div className="popo-row-top">
              <span style={{ transform: 'translateY(6px) rotate(-6deg)' }}>L</span>
              <span style={{ transform: 'translateY(-3px) rotate(4deg)' }}>e</span>
              <span style={{ transform: 'translateY(5px) rotate(-4deg)' }}>n</span>
              <span style={{ transform: 'translateY(-7px) rotate(7deg)' }}>s</span>
            </div>
            <div className="popo-row-bot">
              <span style={{ transform: 'translateY(2px) rotate(-8deg)' }}>t</span>
              <span style={{ transform: 'translateY(9px) rotate(4deg)' }}>o</span>
              <span style={{ transform: 'translateY(13px) rotate(-5deg)' }}>n</span>
              <span style={{ transform: 'translateY(5px)' }}>-</span>
              <span style={{ transform: 'translateY(-2px) rotate(-7deg)' }}>c</span>
              <span style={{ transform: 'translateY(-13px) rotate(8deg)' }}>o</span>
            </div>
          </div>
        </div>
      )

    default:
      return (
        <div className="cap-art-stage art-stepped-cluster" aria-hidden="true">
          <div className="art-emerald-blocks">
            <span className="morph-part em-cell cell-r1c2" />
            <span className="morph-part em-cell cell-r2c1" />
            <span className="morph-part em-cell cell-r2c2" />
            <span className="morph-part em-cell cell-r3c1" />
            <span className="morph-part em-cell cell-r3c2" />
            <span className="morph-part em-cell cell-r3c3" />
            <div className="em-cluster-label">
              <span>On-Site</span>
              <span>Closed</span>
              <span>Loop</span>
            </div>
          </div>
        </div>
      )
  }
}

export default function StrengthsSection({ reducedMotion = false }) {
  const sectionRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      // 明暗过渡区视差构成横带：双向交错滑移，消除半屏空白断档感
      gsap.fromTo(
        '.wpb-track-primary',
        { xPercent: -8 },
        {
          xPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: '.theme-wipe-divider',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.45,
          },
        }
      )

      gsap.fromTo(
        '.wpb-track-secondary',
        { xPercent: 8 },
        {
          xPercent: -7,
          ease: 'none',
          scrollTrigger: {
            trigger: '.theme-wipe-divider',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.45,
          },
        }
      )

      // 章节顶栏胶囊渐入进画
      gsap.fromTo(
        '.poster-sheet-topbar',
        { y: 32, opacity: 0, filter: 'blur(4px)' },
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.poster-sheet-topbar',
            start: 'top 90%',
            end: 'top 68%',
            scrub: 0.35,
          },
        }
      )

      // 6 组非对称主次分明的图形字体海报分层次进画：王牌主项放大镇场，专项副项灵动穿插
      gsap.utils.toArray('.graphic-cap-poster-item').forEach((item, idx) => {
        const preset = CAP_EDITORIAL_PRESETS[idx] || CAP_EDITORIAL_PRESETS[0]
        const isRight = preset.align === 'right'
        const targetArtScale = preset.artScale
        const art = item.querySelector('.cap-art-stage')
        const caption = item.querySelector('.graphic-cap-caption')

        if (art) {
          gsap.fromTo(
            art,
            {
              scale: targetArtScale * 0.72,
              rotation: reducedMotion ? 0 : isRight ? 9 : -9,
              y: 42,
              opacity: 0,
              filter: 'blur(5px)',
            },
            {
              scale: targetArtScale,
              rotation: 0,
              y: 0,
              opacity: 1,
              filter: 'blur(0px)',
              ease: 'back.out(1.45)',
              scrollTrigger: {
                trigger: item,
                start: 'top 92%',
                end: 'top 64%',
                scrub: 0.38,
              },
            }
          )
        }

        if (caption) {
          gsap.fromTo(
            caption,
            {
              x: reducedMotion ? 0 : isRight ? 54 : -54,
              y: 30,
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
                trigger: item,
                start: 'top 90%',
                end: 'top 64%',
                scrub: 0.35,
              },
            }
          )
        }
      })

      // 默认常态微动效：让 6 组图形字体在静止浏览时依然富有生命力
      if (!reducedMotion) {
        gsap.to('.art-bb-circle', {
          y: (i) => (i % 2 === 0 ? -6 : 6),
          x: (i) => (i % 2 === 0 ? 4 : -4),
          duration: (i) => 2.2 + i * 0.28,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.art-arch-svg', {
          rotation: 2.6,
          transformOrigin: '50% 55%',
          duration: 3.0,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.art-poly-svg', {
          rotation: -3,
          transformOrigin: '50% 50%',
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.art-doosan-box > *', {
          x: (i) => (i % 2 === 0 ? 4 : -4),
          duration: 2.4,
          stagger: 0.25,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.art-sun-svg polygon', {
          rotation: 360,
          transformOrigin: '60px 60px',
          duration: 18,
          repeat: -1,
          ease: 'none',
        })

        gsap.to('.em-cell', {
          scale: 0.94,
          transformOrigin: 'center',
          duration: 1.8,
          stagger: { each: 0.18, from: 'edges' },
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })
      }
    }, sectionRef)

    return () => ctx.revert()
  }, [reducedMotion])

  const animateShapeHover = (e, entering) => {
    if (reducedMotion) return
    const target = e.currentTarget.querySelectorAll('.morph-part')
    if (!target.length) return
    if (entering) {
      gsap.to(target, {
        x: (i) => (i % 2 === 0 ? 7 : -7),
        y: (i) => (i % 3 === 0 ? -6 : 5),
        rotation: (i) => (i % 2 === 0 ? 6 : -7),
        scale: 1.04,
        duration: 0.5,
        ease: 'back.out(1.7)',
      })
    } else {
      gsap.to(target, {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        duration: 0.45,
        ease: 'power3.out',
      })
    }
  }

  return (
    <section id="capabilities" ref={sectionRef} className="gsap-capabilities-wrapper">
      {/* 精选项目暗场至个人优势亮场的视差构成转场带（消除空白渐变断档，形成翻页衔接） */}
      <div className="theme-wipe-divider" aria-hidden="true">
        <div className="wipe-parallax-bridge">
          <div className="wpb-track wpb-track-primary">
            <span className="wpb-chip is-dark">13 SELECTED WORKS</span>
            <span className="wpb-chip is-lavender-x">X</span>
            <span className="wpb-chip is-green">空间光影 × 展陈全案 × AIGC</span>
            <span className="wpb-chip is-cream">CONCEPT → ON-SITE</span>
          </div>
          <div className="wpb-track wpb-track-secondary">
            <span className="wpb-chip is-yellow">CAPABILITIES · 核心能力体系 ↘</span>
            <span className="wpb-chip is-cyan">VISUAL SYSTEM</span>
          </div>
        </div>
      </div>

      {/* 下半段亮色海报展板：非对称主次画册流 */}
      <div className="gsap-light-capabilities-zone">
        <div className="light-ambient-glow" aria-hidden="true" />

        <div className="container-1700">
          {/* 精简干净的章节顶栏 */}
          <div className="poster-sheet-topbar">
            <span className="poster-outline-pill">
              <i />
              个人优势
            </span>
          </div>

          {/* 打破 L-R-L-R 机械均等：3 大主项放大领衔 + 3 项副项偏置穿插的艺术画册流 */}
          <div className="graphic-capabilities-sheet is-staggered-flow">
            {capabilities.map((item, idx) => {
              const preset = CAP_EDITORIAL_PRESETS[idx] || CAP_EDITORIAL_PRESETS[0]
              const isRight = preset.align === 'right'
              const isLead = preset.tier === 'is-lead'
              return (
                <article
                  key={item.id}
                  className={`graphic-cap-poster-item ${preset.tier} stagger-slot-${
                    idx + 1
                  } ${isRight ? 'is-right-stagger' : 'is-left-stagger'}`}
                  onMouseEnter={(e) => animateShapeHover(e, true)}
                  onMouseLeave={(e) => animateShapeHover(e, false)}
                >
                  {isLead && (
                    <span className="cap-lead-ghost-num" aria-hidden="true">
                      {item.id}
                    </span>
                  )}

                  <CapabilityPosterArtwork index={idx} />

                  <div className="graphic-cap-caption">
                    <div className="graphic-cap-title-row">
                      <span className={`graphic-cap-idx ${isLead ? 'is-lead-badge' : ''}`}>
                        {item.id}
                      </span>
                      <h3 className="light-cap-title">{item.title}</h3>
                    </div>
                    <p className="light-cap-desc">{item.description}</p>
                    <div className="graphic-cap-tape-tags">
                      {item.tags.map((tag, tIdx) => (
                        <span
                          key={tag}
                          className={`graphic-mini-tape tape-c-${(idx + tIdx) % 5}`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
