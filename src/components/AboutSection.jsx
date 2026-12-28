import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Check, Copy } from 'lucide-react'
import MosaicPortrait from './MosaicPortrait'
import {
  educationAndAwards,
  experiences,
  metrics,
  profile,
  skillTools,
} from '../data/portfolioData'

gsap.registerPlugin(ScrollTrigger)

const METRIC_ACCENTS = ['#0AE448', '#FF8709', '#A374FF', '#00BAE2']

const CAREER_MODULES = [
  {
    index: '01',
    accent: '#0AE448',
    title: '城市地标光影与演艺舞台',
    detail: '2026 江汉关跨年激光秀、长江灯光秀、随州博物馆演艺及《家住长江边》舞美与演出手册。',
    highlights: ['江汉关激光秀', '长江灯光秀', '随州博物馆', '《家住长江边》'],
  },
  {
    index: '02',
    accent: '#FF8709',
    title: '商业巡展与节庆全案主视觉',
    detail: '「车谷造」× 黄鹤楼巡展、文旅博览会花车、长江文学周与武汉赏樱季主 KV 及现场物料。',
    highlights: ['车谷造 × 黄鹤楼', '文旅博览会花车', '长江文学周', '节气系列海报'],
  },
  {
    index: '03',
    accent: '#A374FF',
    title: 'AIGC 管线与出版信息架构',
    detail: '黔南文旅 IP 角色锁型与连载、26P《考古中国》画册、工业三折页及旅居惠民码小程序 UI。',
    highlights: ['黔南文旅 IP', '《考古中国》画册', '工业三折页', '小程序 UI'],
  },
]

const NARRATIVE_TOKENS = [
  { text: '4 年+ ', highlight: true, color: '#0AE448' },
  { text: '城市文旅、演艺舞台与商业活动全案视觉经验。专注 ', highlight: false },
  { text: '地标光影 Mapping', pill: true, bg: '#0AE448' },
  { text: '、', highlight: false },
  { text: '大型活动主视觉', pill: true, bg: '#FEC5FB' },
  { text: ' 与 ', highlight: false },
  { text: 'AIGC 商业设计', pill: true, bg: '#A985FF' },
  { text: ' 从概念到现场落地。', highlight: true, color: '#FFFCE1' },
]

export default function AboutSection({ reducedMotion = false }) {
  const [copiedKey, setCopiedKey] = useState('')
  const rootRef = useRef(null)
  const portraitCardRef = useRef(null)
  const metricNumRefs = useRef([])
  const careerLineRef = useRef(null)
  const toolsRowOneRef = useRef(null)
  const toolsRowTwoRef = useRef(null)

  const mainExp = experiences[0]

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.about-hero-enter',
        { y: reducedMotion ? 0 : 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.about-stage-dossier',
            start: 'top 78%',
            once: true,
          },
        }
      )

      gsap.fromTo(
        '.narrative-token',
        { opacity: 0.22, y: reducedMotion ? 0 : 10 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.about-narrative-stage',
            start: 'top 80%',
            end: 'bottom 52%',
            scrub: 0.5,
          },
        }
      )

      ScrollTrigger.create({
        trigger: '.about-stage-metrics',
        start: 'top 82%',
        once: true,
        onEnter: () => {
          metrics.forEach((m, idx) => {
            const el = metricNumRefs.current[idx]
            if (!el) return
            const targetVal = parseInt(m.value, 10) || 0
            if (reducedMotion) {
              el.textContent = String(targetVal)
              return
            }
            const counter = { val: 0 }
            gsap.to(counter, {
              val: targetVal,
              duration: 1.4,
              delay: idx * 0.1,
              ease: 'power3.out',
              onUpdate: () => {
                el.textContent = String(Math.round(counter.val))
              },
            })
          })

          gsap.fromTo(
            '.metric-bar-fill',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 1.15,
              stagger: 0.1,
              ease: 'power3.out',
            }
          )
        },
      })

      if (careerLineRef.current) {
        gsap.fromTo(
          careerLineRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.about-stage-career',
              start: 'top 65%',
              end: 'bottom 70%',
              scrub: 0.4,
            },
          }
        )
      }

      gsap.utils.toArray('.career-split-card').forEach((card) => {
        gsap.fromTo(
          card,
          {
            y: reducedMotion ? 0 : 44,
            scale: reducedMotion ? 1 : 0.96,
            opacity: 0.15,
          },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 84%',
              end: 'top 55%',
              scrub: 0.35,
            },
          }
        )
      })

      gsap.fromTo(
        '.edu-split-card',
        { y: reducedMotion ? 0 : 32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.14,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.about-stage-edu-tools',
            start: 'top 82%',
            once: true,
          },
        }
      )

      if (toolsRowOneRef.current && toolsRowTwoRef.current) {
        gsap.fromTo(
          toolsRowOneRef.current,
          { xPercent: 8 },
          {
            xPercent: -12,
            ease: 'none',
            scrollTrigger: {
              trigger: '.tools-kinetic-dock',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        )

        gsap.fromTo(
          toolsRowTwoRef.current,
          { xPercent: -10 },
          {
            xPercent: 10,
            ease: 'none',
            scrollTrigger: {
              trigger: '.tools-kinetic-dock',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        )
      }
    }, rootRef)

    return () => ctx.revert()
  }, [reducedMotion])

  const handlePortraitMove = (e) => {
    if (reducedMotion || !portraitCardRef.current) return
    const rect = portraitCardRef.current.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    gsap.to(portraitCardRef.current, {
      rotateY: nx * 10,
      rotateX: -ny * 8,
      transformPerspective: 900,
      duration: 0.45,
      ease: 'power2.out',
    })
  }

  const resetPortraitTilt = () => {
    if (!portraitCardRef.current) return
    gsap.to(portraitCardRef.current, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.6,
      ease: 'power3.out',
    })
  }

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

  const extendedToolsRow1 = [...skillTools, 'ControlNet']
  const extendedToolsRow2 = [
    '激光 Mapping',
    '沉浸舞美',
    'AIGC 角色锁型',
    '商业巡展 KV',
    '画册排版',
    '信息可视化',
  ]

  return (
    <section id="about" ref={rootRef} className="about-deconstructed-wrapper">
      {/* Stage A: 人物肖像与精简自述 */}
      <div className="about-stage-dossier">
        <div className="container-1700">
          <div className="dossier-split-layout">
            <div className="dossier-portrait-col about-hero-enter">
              <div
                ref={portraitCardRef}
                className="portrait-stage-card portrait-tilt-stage"
                onPointerMove={handlePortraitMove}
                onPointerLeave={resetPortraitTilt}
              >
                <div className="portrait-mosaic-box">
                  <MosaicPortrait
                    src={profile.portrait}
                    variant="card"
                    reducedMotion={reducedMotion}
                  />
                </div>

                <div className="portrait-nameplate">
                  <div>
                    <div className="nameplate-title">
                      <strong>{profile.name}</strong>
                    </div>
                    <div className="nameplate-role">{profile.roleTitle}</div>
                  </div>
                  <span className="status-live-dot" title={profile.availability} />
                </div>
              </div>
            </div>

            <div className="dossier-manifesto-col about-hero-enter">
              <div className="about-narrative-stage">
                <p className="manifesto-scroll-text">
                  {NARRATIVE_TOKENS.map((item, i) => {
                    if (item.pill) {
                      return (
                        <span
                          key={i}
                          className="narrative-token manifesto-inline-pill"
                          style={{ backgroundColor: item.bg }}
                        >
                          {item.text}
                        </span>
                      )
                    }
                    return (
                      <span
                        key={i}
                        className="narrative-token"
                        style={item.highlight ? { color: item.color, fontWeight: 700 } : undefined}
                      >
                        {item.text}
                      </span>
                    )
                  })}
                </p>
              </div>

              <div className="dossier-contact-capsules">
                <div className="capsule-contact-card">
                  <div className="capsule-meta">
                    <span className="contact-row-label">电话 / 微信</span>
                    <a href={`tel:${profile.phoneRaw}`} className="contact-row-val">
                      {profile.phone}
                    </a>
                  </div>
                  <button
                    type="button"
                    className="copy-mini-btn"
                    onClick={() => handleCopy(profile.phoneRaw, 'phone')}
                  >
                    {copiedKey === 'phone' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedKey === 'phone' ? '已复制' : '复制'}</span>
                  </button>
                </div>

                <div className="capsule-contact-card">
                  <div className="capsule-meta">
                    <span className="contact-row-label">邮箱</span>
                    <a href={`mailto:${profile.email}`} className="contact-row-val">
                      {profile.email}
                    </a>
                  </div>
                  <button
                    type="button"
                    className="copy-mini-btn"
                    onClick={() => handleCopy(profile.email, 'email')}
                  >
                    {copiedKey === 'email' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedKey === 'email' ? '已复制' : '复制'}</span>
                  </button>
                </div>

                <div className="capsule-contact-card">
                  <div className="capsule-meta">
                    <span className="contact-row-label">Base</span>
                    <span className="contact-row-val">{profile.location}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stage B: 核心数据动态递增 */}
      <div className="about-stage-metrics">
        <div className="container-1700">
          <div className="deconstructed-metrics-row">
            {metrics.map((m, idx) => {
              const accent = METRIC_ACCENTS[idx % METRIC_ACCENTS.length]
              return (
                <div
                  key={m.label}
                  className="giant-metric-cell"
                  style={{ '--metric-accent': accent }}
                >
                  <div className="giant-metric-num">
                    <strong
                      ref={(el) => {
                        metricNumRefs.current[idx] = el
                      }}
                    >
                      {m.value}
                    </strong>
                    <span>{m.suffix}</span>
                  </div>
                  <div className="giant-metric-label">{m.label}</div>
                  <div className="metric-bar-track">
                    <span className="metric-bar-fill" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Stage C: 粘性工作经历 + 三大板块卡片 */}
      <div className="about-stage-career">
        <div className="container-1700 career-sticky-grid">
          <div className="career-sticky-left">
            <h3 className="career-company-heading">{mainExp.org}</h3>
            <div className="career-role-badge">
              <span>{mainExp.role}</span>
              <span className="career-period-mono">{mainExp.period}</span>
            </div>

            <div className="career-vertical-rail" aria-hidden="true">
              <span ref={careerLineRef} className="career-vertical-fill" />
            </div>
          </div>

          <div className="career-cards-right">
            {CAREER_MODULES.map((mod) => (
              <article
                key={mod.index}
                className="career-split-card"
                style={{ '--card-accent': mod.accent }}
              >
                <div className="career-card-top">
                  <span className="career-card-index">{mod.index}</span>
                </div>
                <h4 className="career-card-title">{mod.title}</h4>
                <p className="career-card-detail">{mod.detail}</p>
                <div className="career-card-chips">
                  {mod.highlights.map((h) => (
                    <span key={h} className="career-chip">
                      {h}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* Stage D: 教育获奖 + 工具栈横向视差滑轨 */}
      <div className="about-stage-edu-tools">
        <div className="container-1700">
          <div className="edu-dual-cards">
            {educationAndAwards.map((item, idx) => (
              <div key={item.title} className="edu-split-card">
                <span className="edu-badge-period">{item.period}</span>
                <h4 className="edu-split-title">{item.title}</h4>
                <p className="edu-split-sub">{item.subtitle}</p>
                <span
                  className="edu-corner-dot"
                  style={{ background: idx === 0 ? '#00BAE2' : '#FF8709' }}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="tools-kinetic-dock" aria-label="设计工具与专业标签">
          <div ref={toolsRowOneRef} className="tools-marquee-row">
            {extendedToolsRow1.map((tool) => (
              <span key={tool} className="tool-kinetic-pill">
                <i className="tool-dot" />
                {tool}
              </span>
            ))}
          </div>

          <div ref={toolsRowTwoRef} className="tools-marquee-row tools-row-secondary">
            {extendedToolsRow2.map((skill) => (
              <span key={skill} className="tool-kinetic-pill pill-outline">
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
