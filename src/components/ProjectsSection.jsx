import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Link2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { showcaseProjects } from '../data/portfolioData'

gsap.registerPlugin(ScrollTrigger)

const PROJECT_CHAPTERS = [
  { key: 'light', label: '光影舞美', startIdx: 0, endIdx: 3, tone: 'is-green', glowClass: 'is-glow-light' },
  { key: 'expo', label: '展陈全案', startIdx: 4, endIdx: 8, tone: 'is-yellow', glowClass: 'is-glow-expo' },
  { key: 'aigc', label: 'AIGC与画册', startIdx: 9, endIdx: 10, tone: 'is-lavender', glowClass: 'is-glow-aigc' },
  { key: 'photo', label: 'UI与摄影', startIdx: 11, endIdx: 12, tone: 'is-cyan', glowClass: 'is-glow-photo' },
]

function resolveProjectGlowClass(idx) {
  const found = PROJECT_CHAPTERS.find((ch) => idx >= ch.startIdx && idx <= ch.endIdx)
  return found ? found.glowClass : 'is-glow-light'
}

function resolveProjectToneClass(idx) {
  const found = PROJECT_CHAPTERS.find((ch) => idx >= ch.startIdx && idx <= ch.endIdx)
  return found ? found.tone : 'is-green'
}

function parseProjectIndexFromHash(items) {
  if (typeof window === 'undefined') return null
  const raw = (window.location.hash || '').replace(/^#\/?/, '').trim()
  if (!raw) return null
  if (raw.startsWith('project/')) {
    const slug = decodeURIComponent(raw.slice('project/'.length)).trim()
    const idx = items.findIndex((it) => it.slug === slug || `p${it.id}` === slug.toLowerCase())
    return idx >= 0 ? idx : null
  }
  const m = raw.match(/^p\.?(\d{1,2})$/i)
  if (m) {
    const code = m[1].padStart(2, '0')
    const idx = items.findIndex((it) => it.id === code)
    return idx >= 0 ? idx : null
  }
  return null
}

const frameTiltMap = new WeakMap()

function getFrameTiltState(el) {
  let st = frameTiltMap.get(el)
  if (!st) {
    st = { cx: 0, cy: 0, tx: 0, ty: 0, rafId: 0 }
    frameTiltMap.set(el, st)
  }
  return st
}

function tickFrameTilt(el, st) {
  st.cx += (st.tx - st.cx) * 0.15
  st.cy += (st.ty - st.cy) * 0.15

  if (Math.abs(st.tx - st.cx) < 0.02 && Math.abs(st.ty - st.cy) < 0.02) {
    st.cx = st.tx
    st.cy = st.ty
    st.rafId = 0
    el.style.setProperty('--rx', `${st.cx.toFixed(2)}deg`)
    el.style.setProperty('--ry', `${st.cy.toFixed(2)}deg`)
    return
  }

  el.style.setProperty('--rx', `${st.cx.toFixed(2)}deg`)
  el.style.setProperty('--ry', `${st.cy.toFixed(2)}deg`)
  st.rafId = window.requestAnimationFrame(() => tickFrameTilt(el, st))
}

function syncPointerGlowVars(e, tiltMode = 'none') {
  const el = e.currentTarget
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const px = Math.max(0, Math.min(100, (x / rect.width) * 100))
  const py = Math.max(0, Math.min(100, (y / rect.height) * 100))
  el.style.setProperty('--mx', `${x.toFixed(1)}px`)
  el.style.setProperty('--my', `${y.toFixed(1)}px`)
  el.style.setProperty('--px', `${px.toFixed(1)}%`)
  el.style.setProperty('--py', `${py.toFixed(1)}%`)

  if (tiltMode !== 'none') {
    const nx = Math.max(-1, Math.min(1, (x / rect.width - 0.5) * 2))
    const ny = Math.max(-1, Math.min(1, (y / rect.height - 0.5) * 2))
    const maxRx = tiltMode === 'active' ? 5.2 : 2.8
    const maxRy = tiltMode === 'active' ? 6.4 : 3.4
    const st = getFrameTiltState(el)
    st.tx = -ny * maxRx
    st.ty = nx * maxRy
    if (!st.rafId) {
      st.rafId = window.requestAnimationFrame(() => tickFrameTilt(el, st))
    }
  }
}

function resetPointerGlowTilt(e) {
  const el = e.currentTarget
  if (!el) return
  const st = getFrameTiltState(el)
  st.tx = 0
  st.ty = 0
  if (!st.rafId) {
    st.rafId = window.requestAnimationFrame(() => tickFrameTilt(el, st))
  }
}

/**
 * 参考上一版作品集 (silence-design-portfolio.netlify.app) 的全屏画报流项目详情页：
 * - 顶部超大 P.01 ~ P.11 项目编号 + 作品张数大字 + 右上角「← 上一项 / 下一项 ↗」
 * - 粘性细线信息栏：左侧「← 返回」，右侧精简项目名 / 职责 / 年份
 * - 双栏主体：
 *   左栏为纵向高清作品流（100% 零裁切自适应横版、竖版海报、手机 UI 与长条漫），鼠标滚轮上下滑动丝滑浏览切换，每张图随滚动渐显浮现
 *   右栏为粘性固定信息区：上方实时同步当前浏览画面序号（可点击快速定位或按 ↑/↓ 键切换），下方锚定精简项目说明
 */
function ProjectEditorialModal({ projectIndex, items, onClose, onSwitchProject }) {
  const [isClosing, setIsClosing] = useState(false)
  const [activeFrame, setActiveFrame] = useState(0)
  const [orientations, setOrientations] = useState({})
  const [decodedMap, setDecodedMap] = useState({})
  const [linkCopied, setLinkCopied] = useState(false)
  const [lightboxIdx, setLightboxIdx] = useState(null)
  const [zoomScale, setZoomScale] = useState(1)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const panDragRef = useRef({ active: false, sx: 0, sy: 0, ox: 0, oy: 0, moved: false })

  const backdropRef = useRef(null)
  const scrollerRef = useRef(null)
  const sheetRef = useRef(null)
  const figureRefs = useRef([])

  const hasProject = projectIndex !== null && projectIndex >= 0 && projectIndex < items.length
  const project = hasProject ? items[projectIndex] : null

  const triggerClose = useCallback(() => {
    setIsClosing(true)
    window.setTimeout(() => {
      setIsClosing(false)
      onClose()
    }, 320)
  }, [onClose])

  const scrollToFrame = useCallback((idx) => {
    const el = figureRefs.current[idx]
    const scroller = scrollerRef.current
    if (!el || !scroller) return
    const targetTop = el.offsetTop - 86
    scroller.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' })
  }, [])

  // 打开或切换项目时：锁定背景滚动、标记 body 状态供右侧悬浮锚点隐退、重置滚动条并播放巨字遮罩入场动效
  useEffect(() => {
    if (!project) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.dataset.projectModal = 'open'
    setActiveFrame(0)
    setLinkCopied(false)
    setLightboxIdx(null)
    setZoomScale(1)
    setPanOffset({ x: 0, y: 0 })

    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = 0
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.ec-giant-reveal',
        { yPercent: 105 },
        { yPercent: 0, duration: 0.72, stagger: 0.08, ease: 'power4.out' }
      )
    }, sheetRef)

    return () => {
      document.body.style.overflow = prevOverflow
      delete document.body.dataset.projectModal
      ctx.revert()
    }
  }, [project])

  // 鼠标滚轮上下滚动时：实时追踪当前画面序号 + 驱动每张作品无裁切渐显视差
  const handleScrollerScroll = useCallback(() => {
    const scroller = scrollerRef.current
    if (!scroller || !project) return
    const vh = scroller.clientHeight || window.innerHeight || 900
    const focusLine = vh * 0.44

    let closestIdx = 0
    let minDistance = Infinity

    const total = project.gallery?.length || 0
    for (let i = 0; i < total; i++) {
      const fig = figureRefs.current[i]
      if (!fig) continue
      const rect = fig.getBoundingClientRect()
      const figCenter = rect.top + rect.height * 0.5
      const dist = Math.abs(figCenter - focusLine)
      if (dist < minDistance) {
        minDistance = dist
        closestIdx = i
      }

      // 进入视口平滑渐显上浮（不裁切图片边缘）
      const enterProgress = Math.max(0, Math.min(1, (vh - rect.top) / (vh * 0.42)))
      const yShift = (1 - enterProgress) * 32
      const scale = 0.975 + enterProgress * 0.025
      const opacity = 0.25 + enterProgress * 0.75
      fig.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
      fig.style.opacity = opacity.toFixed(3)
    }

    setActiveFrame((prev) => (prev !== closestIdx ? closestIdx : prev))
  }, [project])

  useEffect(() => {
    if (!project) return undefined
    const raf = window.requestAnimationFrame(() => handleScrollerScroll())
    return () => window.cancelAnimationFrame(raf)
  }, [project, handleScrollerScroll])

  // 键盘交互：若全屏放大镜开启则优先控制放大镜（Esc 退出放大镜、←/→ 切图），否则控制详情页
  useEffect(() => {
    if (!project) return undefined
    const totalFrames = project.gallery?.length || 1

    const handleKey = (e) => {
      if (lightboxIdx !== null) {
        if (e.key === 'Escape') {
          e.preventDefault()
          setLightboxIdx(null)
          setZoomScale(1)
          setPanOffset({ x: 0, y: 0 })
        } else if (e.key === 'ArrowRight' && lightboxIdx < totalFrames - 1) {
          e.preventDefault()
          setLightboxIdx(lightboxIdx + 1)
          setZoomScale(1)
          setPanOffset({ x: 0, y: 0 })
        } else if (e.key === 'ArrowLeft' && lightboxIdx > 0) {
          e.preventDefault()
          setLightboxIdx(lightboxIdx - 1)
          setZoomScale(1)
          setPanOffset({ x: 0, y: 0 })
        }
        return
      }

      if (e.key === 'Escape') {
        e.preventDefault()
        triggerClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        const next = Math.min(totalFrames - 1, activeFrame + 1)
        scrollToFrame(next)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (activeFrame <= 0) {
          scrollerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
        } else {
          scrollToFrame(activeFrame - 1)
        }
      } else if (e.key === 'ArrowRight') {
        if (projectIndex < items.length - 1) {
          e.preventDefault()
          onSwitchProject(projectIndex + 1)
        }
      } else if (e.key === 'ArrowLeft') {
        if (projectIndex > 0) {
          e.preventDefault()
          onSwitchProject(projectIndex - 1)
        }
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [
    activeFrame,
    items.length,
    lightboxIdx,
    onSwitchProject,
    project,
    projectIndex,
    scrollToFrame,
    triggerClose,
  ])

  if (!project) return null

  const gallery = project.gallery || []
  const countStr = String(gallery.length).padStart(2, '0')
  const [catLabel, yearLabel] = (project.category || '').split('·').map((s) => s.trim())
  const hasPrevProject = projectIndex > 0
  const hasNextProject = projectIndex < items.length - 1
  const prevIdx = hasPrevProject ? projectIndex - 1 : null
  const nextIdx = hasNextProject ? projectIndex + 1 : null
  const nextProject = hasNextProject ? items[nextIdx] : null

  const syncImgDimensions = (src, imgEl) => {
    if (!imgEl) return
    const { naturalWidth, naturalHeight } = imgEl
    if (!naturalWidth || !naturalHeight) return
    const ratio = naturalWidth / naturalHeight
    let mode = 'is-landscape'
    if (ratio < 0.46) {
      mode = 'is-long-strip'
    } else if (ratio < 0.92) {
      mode = 'is-portrait'
    }
    setOrientations((prev) => (prev[src] === mode ? prev : { ...prev, [src]: mode }))
    setDecodedMap((prev) => (prev[src] ? prev : { ...prev, [src]: true }))
  }

  const handleImgLoad = (src, e) => {
    syncImgDimensions(src, e.currentTarget)
  }

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}#project/${project.slug}`
      await navigator.clipboard.writeText(shareUrl)
      setLinkCopied(true)
      window.setTimeout(() => setLinkCopied(false), 2000)
    } catch {
      // 忽略受限剪贴板环境
    }
  }

  // 点击详情页任意空白背景区域（左右留白、右栏下方空白区、刊头/间距空白区）直接返回作品画廊
  const handleBlankBackdropClick = (e) => {
    if (lightboxIdx !== null) return
    const sel = window.getSelection?.()
    if (sel && sel.toString().trim().length > 0) return
    const target = e.target
    if (!target || typeof target.closest !== 'function') return
    if (
      target.closest(
        'button, a, .ec-stream-img-wrap, .ec-stream-caption, .ec-info-bottom-anchor, .ec-meta-right, .ec-giant-code, .ec-count-lockup, .ec-lightbox-overlay'
      )
    ) {
      return
    }
    triggerClose()
  }

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} 项目详情`}
      className={`editorial-case-backdrop ${isClosing ? 'is-closing' : 'is-open'}`}
      onClick={handleBlankBackdropClick}
    >
      <div
        ref={scrollerRef}
        className="editorial-case-scroller"
        onScroll={handleScrollerScroll}
      >
        <div ref={sheetRef} className="editorial-case-sheet">
          {/* A. 顶部巨字刊头 (P.01 ~ P.13 + 作品张数色块 + 上/下一项色带切换) */}
          <header className="ec-masthead">
            <div className="ec-masthead-left">
              <div className="ec-giant-mask">
                <span className="ec-giant-code ec-giant-reveal">{`P.${project.id}`}</span>
              </div>
              <span className="ec-code-accent-dot" aria-hidden="true" />
            </div>

            <div className="ec-masthead-right">
              <div className="ec-count-lockup">
                <div className="ec-giant-mask">
                  <span className="ec-giant-mono ec-giant-reveal">{countStr}</span>
                </div>
                <span className="ec-count-tape">画面</span>
              </div>

              <div className="ec-top-switchers">
                {hasPrevProject && (
                  <button
                    type="button"
                    className="ec-switch-tape is-cream"
                    onClick={() => onSwitchProject(prevIdx)}
                  >
                    ← 上一项
                  </button>
                )}
                {hasNextProject && (
                  <button
                    type="button"
                    className="ec-switch-tape is-yellow"
                    onClick={() => onSwitchProject(nextIdx)}
                  >
                    下一项 ↗
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* B. 粘性无白线构成色带导航栏 */}
          <div className="ec-meta-bar">
            <div className="ec-meta-grid">
              <div className="ec-meta-left">
                <button type="button" className="ec-back-btn" onClick={triggerClose}>
                  <ArrowLeft size={15} strokeWidth={2.4} />
                  <span>返回作品</span>
                </button>
              </div>

              <div className="ec-meta-right">
                <strong className="ec-meta-title">{project.title}</strong>
                <div className="ec-meta-tapes">
                  {catLabel && <span className="ec-head-tape is-lavender">{catLabel}</span>}
                  {yearLabel && <span className="ec-head-tape is-yellow">{yearLabel}</span>}
                  <button
                    type="button"
                    className="ec-share-link-tape"
                    data-cursor="复制"
                    onClick={handleCopyShareLink}
                    title="复制当前项目独立直达链接"
                  >
                    {linkCopied ? <Check size={12} strokeWidth={2.6} /> : <Link2 size={12} strokeWidth={2.4} />}
                    <span>{linkCopied ? '已复制链接' : '直达链接'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* C. 双栏主体：左栏鼠标上下滚动高清作品流 + 右栏粘性同步导览与简介 */}
          <div className="ec-body-grid">
            <div className="ec-gallery-stream">
              {gallery.map((img, i) => {
                const idxStr = String(i + 1).padStart(2, '0')
                const orientClass = orientations[img.src] || 'is-landscape'
                const isDecoded = Boolean(decodedMap[img.src])
                return (
                  <figure
                    key={img.src}
                    ref={(el) => {
                      figureRefs.current[i] = el
                    }}
                    className={`ec-stream-figure ${i === activeFrame ? 'is-focused' : ''}`}
                  >
                    <div
                      className={`ec-stream-img-wrap ${orientClass} is-zoomable ${
                        isDecoded ? 'is-ready' : 'is-loading'
                      }`}
                      data-cursor="+"
                      role="button"
                      tabIndex={0}
                      onPointerEnter={(e) => syncPointerGlowVars(e, 'none')}
                      onPointerMove={(e) => syncPointerGlowVars(e, 'none')}
                      onClick={() => {
                        setLightboxIdx(i)
                        setZoomScale(1)
                        setPanOffset({ x: 0, y: 0 })
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setLightboxIdx(i)
                          setZoomScale(1)
                          setPanOffset({ x: 0, y: 0 })
                        }
                      }}
                    >
                      <img
                        ref={(imgEl) => {
                          if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && !isDecoded) {
                            syncImgDimensions(img.src, imgEl)
                          }
                        }}
                        src={img.src}
                        alt={img.title}
                        className={`ec-detail-img ${isDecoded ? 'is-decoded' : ''}`}
                        loading={i < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        onLoad={(e) => handleImgLoad(img.src, e)}
                      />
                    </div>
                    <figcaption className="ec-stream-caption">
                      <span className="ec-cap-index">{`${idxStr} / ${countStr}`}</span>
                      <em className="ec-cap-tag">{catLabel || '作品视图'}</em>
                      <p className="ec-cap-title">{img.title}</p>
                    </figcaption>
                  </figure>
                )
              })}

              {/* 滑到底部后可直接切入下一个项目（紫色 X 构成横梁风格） */}
              {nextProject && (
                <button
                  type="button"
                  className="ec-next-project-card"
                  onClick={() => onSwitchProject(nextIdx)}
                >
                  <div className="ec-next-purple-cap" aria-hidden="true">
                    <span>X</span>
                  </div>
                  <div className="ec-next-body">
                    <span className="ec-next-hint">{`下一项 · P.${nextProject.id}`}</span>
                    <div className="ec-next-row">
                      <strong>{nextProject.title}</strong>
                      <ArrowUpRight size={22} />
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* 右侧粘性固定栏：简洁展示项目职责、核心说明与标签 */}
            <aside className="ec-info-column">
              <div className="ec-info-sticky">
                <div className="ec-info-bottom-anchor">
                  {project.role && (
                    <div className="ec-role-strip-wrap">
                      <span className="ec-role-tape">{project.role}</span>
                    </div>
                  )}

                  <p className="ec-info-text">{project.summary}</p>

                  <div className="ec-graphic-tags">
                    <span className="ec-gtag is-green">{catLabel || project.category}</span>
                    {yearLabel && <span className="ec-gtag is-pink">{yearLabel}</span>}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>

      {/* D. 单图 100% 全屏原寸放大镜 (Lightbox · 支持滚轮无级缩放、拖拽平移与前后帧切换) */}
      {lightboxIdx !== null && gallery[lightboxIdx] && (
        <div
          className="ec-lightbox-overlay"
          onClick={(e) => {
            e.stopPropagation()
            if (!panDragRef.current.moved && e.target === e.currentTarget) {
              setLightboxIdx(null)
              setZoomScale(1)
              setPanOffset({ x: 0, y: 0 })
            }
          }}
          onWheel={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setZoomScale((prev) => {
              const next = Math.max(1, Math.min(3.2, prev - e.deltaY * 0.0022))
              if (next <= 1.02) setPanOffset({ x: 0, y: 0 })
              return Number(next.toFixed(2))
            })
          }}
        >
          <div className="ec-lightbox-topbar" onClick={(e) => e.stopPropagation()}>
            <div className="ec-lb-meta">
              <span className="ec-cap-index">
                {`${String(lightboxIdx + 1).padStart(2, '0')} / ${countStr}`}
              </span>
              <strong className="ec-lb-title">{gallery[lightboxIdx].title}</strong>
            </div>

            <div className="ec-lb-controls">
              <button
                type="button"
                className="ec-lb-btn is-yellow"
                onClick={() => {
                  setZoomScale((prev) => {
                    const next = prev > 1.05 ? 1 : 2
                    if (next === 1) setPanOffset({ x: 0, y: 0 })
                    return next
                  })
                }}
              >
                {zoomScale > 1.05 ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
                <span>{zoomScale > 1.05 ? `还原 (${Math.round(zoomScale * 100)}%)` : '放大 200%'}</span>
              </button>

              {lightboxIdx > 0 && (
                <button
                  type="button"
                  className="ec-lb-btn is-cream"
                  onClick={() => {
                    setLightboxIdx(lightboxIdx - 1)
                    setZoomScale(1)
                    setPanOffset({ x: 0, y: 0 })
                  }}
                  aria-label="上一张画面"
                >
                  <ArrowLeft size={15} strokeWidth={2.4} />
                </button>
              )}

              {lightboxIdx < gallery.length - 1 && (
                <button
                  type="button"
                  className="ec-lb-btn is-cream"
                  onClick={() => {
                    setLightboxIdx(lightboxIdx + 1)
                    setZoomScale(1)
                    setPanOffset({ x: 0, y: 0 })
                  }}
                  aria-label="下一张画面"
                >
                  <ArrowRight size={15} strokeWidth={2.4} />
                </button>
              )}

              <button
                type="button"
                className="ec-lb-btn is-green"
                onClick={() => {
                  setLightboxIdx(null)
                  setZoomScale(1)
                  setPanOffset({ x: 0, y: 0 })
                }}
              >
                <X size={15} strokeWidth={2.5} />
                <span>关闭</span>
              </button>
            </div>
          </div>

          <div
            className={`ec-lightbox-stage ${zoomScale > 1.02 ? 'is-zoomed' : ''}`}
            onPointerDown={(e) => {
              if (zoomScale <= 1.02) return
              e.stopPropagation()
              panDragRef.current = {
                active: true,
                sx: e.clientX,
                sy: e.clientY,
                ox: panOffset.x,
                oy: panOffset.y,
                moved: false,
              }
            }}
            onPointerMove={(e) => {
              const d = panDragRef.current
              if (!d.active) return
              const dx = e.clientX - d.sx
              const dy = e.clientY - d.sy
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true
              setPanOffset({ x: d.ox + dx, y: d.oy + dy })
            }}
            onPointerUp={() => {
              panDragRef.current.active = false
              window.setTimeout(() => {
                panDragRef.current.moved = false
              }, 60)
            }}
            onPointerCancel={() => {
              panDragRef.current.active = false
              panDragRef.current.moved = false
            }}
          >
            <img
              src={gallery[lightboxIdx].src}
              alt={gallery[lightboxIdx].title}
              draggable={false}
              className="ec-lightbox-img"
              onClick={(e) => {
                e.stopPropagation()
                if (panDragRef.current.moved) return
                setZoomScale((prev) => {
                  const next = prev > 1.05 ? 1 : 2
                  if (next === 1) setPanOffset({ x: 0, y: 0 })
                  return next
                })
              }}
              style={{
                transform: `translate3d(${panOffset.x.toFixed(1)}px, ${panOffset.y.toFixed(
                  1
                )}px, 0) scale(${zoomScale})`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProjectsSection() {
  const items = showcaseProjects
  const [activeIndex, setActiveIndex] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [isActiveCardHovered, setIsActiveCardHovered] = useState(false)
  const [vw, setVw] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth || 1600 : 1600
  )
  const [vh, setVh] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight || 900 : 900
  )
  const [openedProjectIdx, setOpenedProjectIdx] = useState(null)

  const sectionWrapperRef = useRef(null)
  const headingRef = useRef(null)
  const railEntryRef = useRef(null)
  const footerRef = useRef(null)
  const viewportRef = useRef(null)
  const trackRef = useRef(null)
  const slideRefs = useRef([])
  const firstMetaRenderRef = useRef(true)
  const historyPushedRef = useRef(false)
  const preloadedSetRef = useRef(new Set())

  const motionRef = useRef({
    targetX: 0,
    currentX: 0,
    targetFloatIdx: 0,
    currentFloatIdx: 0,
    rafId: 0,
    initialized: false,
  })

  const dragRef = useRef({
    active: false,
    startX: 0,
    startScrollY: 0,
    moved: false,
  })

  // 每项作品舒适浏览步幅（移动端步幅更轻巧跟手） + 首尾作品对称驻留缓冲
  const stepPx = vw <= 768 ? 260 : vw <= 1024 ? 305 : 350
  const edgePadPx = vw <= 768 ? 150 : 210
  const coreTravelPx = Math.max(0, (items.length - 1) * stepPx)
  const travelPx = coreTravelPx > 0 ? coreTravelPx + edgePadPx * 2 : 0
  const wrapperHeight = vh + travelPx

  const safeIndex = Math.min(activeIndex, Math.max(0, items.length - 1))
  const currentItem = items[safeIndex] || items[0]
  const [activeCat, activeYear] = (currentItem?.category || '')
    .split('·')
    .map((s) => s.trim())

  const computeCenterX = useCallback((idx) => {
    const viewport = viewportRef.current
    const slideEl = slideRefs.current[idx]
    if (!viewport || !slideEl) return 0
    const vw = viewport.clientWidth
    const slideCenter = slideEl.offsetLeft + slideEl.offsetWidth * 0.5
    return vw * 0.5 - slideCenter
  }, [])

  const computeInterpolatedX = useCallback(
    (floatIdx) => {
      if (items.length === 0) return 0
      const maxIdx = items.length - 1
      const clamped = Math.max(0, Math.min(maxIdx, floatIdx))
      const i0 = Math.floor(clamped)
      const i1 = Math.min(maxIdx, i0 + 1)
      const t = clamped - i0
      const x0 = computeCenterX(i0)
      if (i0 === i1 || t <= 0.0001) return x0
      const x1 = computeCenterX(i1)
      return x0 + (x1 - x0) * t
    },
    [computeCenterX, items.length]
  )

  const applyVisualFrame = useCallback(
    (xVal, floatIdxVal) => {
      const track = trackRef.current
      if (track) {
        track.style.transform = `translate3d(${xVal.toFixed(2)}px, 0, 0)`
      }
      for (let i = 0; i < items.length; i++) {
        const card = slideRefs.current[i]
        if (!card) continue
        const dist = Math.min(1, Math.abs(i - floatIdxVal))
        const scale = 1 - dist * 0.065
        const opacity = 1 - dist * 0.78
        card.style.transform = `scale(${scale.toFixed(4)})`
        card.style.opacity = opacity.toFixed(3)
      }
    },
    [items.length]
  )

  const scheduleTick = useCallback(() => {
    const m = motionRef.current
    if (m.rafId) return

    const tick = () => {
      const dx = m.targetX - m.currentX
      const df = m.targetFloatIdx - m.currentFloatIdx

      if (Math.abs(dx) < 0.25 && Math.abs(df) < 0.002) {
        m.currentX = m.targetX
        m.currentFloatIdx = m.targetFloatIdx
        m.rafId = 0
        applyVisualFrame(m.currentX, m.currentFloatIdx)
        return
      }

      m.currentX += dx * 0.2
      m.currentFloatIdx += df * 0.2
      applyVisualFrame(m.currentX, m.currentFloatIdx)
      m.rafId = window.requestAnimationFrame(tick)
    }

    m.rafId = window.requestAnimationFrame(tick)
  }, [applyVisualFrame])

  const updateTargetFromScroll = useCallback(
    (immediate = false) => {
      const wrapper = sectionWrapperRef.current
      if (!wrapper) return

      const rect = wrapper.getBoundingClientRect()
      const maxIdx = Math.max(0, items.length - 1)

      let ratio = 0
      if (coreTravelPx > 0) {
        const scrolled = Math.max(0, Math.min(travelPx, -rect.top))
        ratio = Math.max(0, Math.min(1, (scrolled - edgePadPx) / coreTravelPx))
      }

      const floatIdx = ratio * maxIdx
      const targetX = computeInterpolatedX(floatIdx)
      const m = motionRef.current

      m.targetX = targetX
      m.targetFloatIdx = floatIdx

      if (immediate || !m.initialized) {
        m.currentX = targetX
        m.currentFloatIdx = floatIdx
        m.initialized = true
        applyVisualFrame(targetX, floatIdx)
      } else {
        scheduleTick()
      }

      const nearestIdx = Math.round(floatIdx)
      setActiveIndex((prev) => (prev !== nearestIdx ? nearestIdx : prev))
    },
    [applyVisualFrame, computeInterpolatedX, coreTravelPx, edgePadPx, items.length, scheduleTick, travelPx]
  )

  useEffect(() => {
    slideRefs.current = slideRefs.current.slice(0, items.length)
    updateTargetFromScroll(true)

    const onScroll = () => updateTargetFromScroll(false)
    const onResize = () => {
      setVw(window.innerWidth || 1600)
      setVh(window.innerHeight || 900)
      updateTargetFromScroll(true)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    let ro = null
    if (typeof ResizeObserver !== 'undefined' && trackRef.current) {
      ro = new ResizeObserver(() => {
        updateTargetFromScroll(!motionRef.current.initialized)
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
  }, [items.length, updateTargetFromScroll])

  // 板块滚轮下滑进画过渡：在抵达视口正中时即完全清晰到位，绝不拖延到画面顶部
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh()
    })
    return () => window.cancelAnimationFrame(raf)
  }, [wrapperHeight])

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (headingRef.current) {
        gsap.fromTo(
          headingRef.current,
          { x: -36, y: 28, opacity: 0 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionWrapperRef.current,
              start: 'top 90%',
              end: 'top 45%',
              scrub: 0.32,
            },
          }
        )
      }

      if (railEntryRef.current) {
        gsap.fromTo(
          railEntryRef.current,
          { y: 52, scale: 0.94, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionWrapperRef.current,
              start: 'top 92%',
              end: 'top 38%',
              scrub: 0.34,
            },
          }
        )
      }

      if (footerRef.current) {
        gsap.fromTo(
          footerRef.current,
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionWrapperRef.current,
              start: 'top 80%',
              end: 'top 32%',
              scrub: 0.32,
            },
          }
        )
      }

      gsap.to('.sgh-main-strip', {
        y: -2.5,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })
    }, sectionWrapperRef)

    return () => ctx.revert()
  }, [])

  // 横向切换不同作品时：左下角彩色标签与项目标题轻盈上翻切换
  useEffect(() => {
    setIsActiveCardHovered(false)
    if (firstMetaRenderRef.current) {
      firstMetaRenderRef.current = false
      return
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.sgh-code-strip',
        { y: 10, opacity: 0.35 },
        { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }
      )
      gsap.fromTo(
        '.showcase-meta-tape-row .sc-meta-tape, .showcase-active-title',
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.34,
          stagger: 0.04,
          ease: 'power3.out',
        }
      )
    }, sectionWrapperRef)

    return () => ctx.revert()
  }, [safeIndex])

  const scrollToSlideIndex = useCallback(
    (targetIdx, smooth = true) => {
      const wrapper = sectionWrapperRef.current
      if (!wrapper || items.length === 0) return
      const maxIdx = Math.max(1, items.length - 1)
      const clamped = Math.max(0, Math.min(items.length - 1, targetIdx))
      const wrapperDocTop = window.scrollY + wrapper.getBoundingClientRect().top
      const targetScrollY =
        wrapperDocTop + (coreTravelPx > 0 ? edgePadPx + (clamped / maxIdx) * coreTravelPx : 0)

      window.scrollTo({
        top: targetScrollY,
        behavior: smooth ? 'smooth' : 'instant',
      })
    },
    [coreTravelPx, edgePadPx, items.length]
  )

  const stepSlide = useCallback(
    (delta) => {
      if (items.length <= 1) return
      const next = Math.max(0, Math.min(items.length - 1, safeIndex + delta))
      if (next === safeIndex) return
      scrollToSlideIndex(next, true)
    },
    [items.length, safeIndex, scrollToSlideIndex]
  )

  // 1. 后台空闲预加载：静默预热当前作品前 3 张详情大图及相邻项目封面，点击进入详情零等待
  useEffect(() => {
    const urlsToWarm = []
    const cur = items[safeIndex]
    if (cur?.gallery) {
      cur.gallery.slice(0, 3).forEach((g) => {
        if (g?.src) urlsToWarm.push(g.src)
      })
    }
    ;[safeIndex - 1, safeIndex + 1, safeIndex + 2].forEach((neighborIdx) => {
      const nb = items[neighborIdx]
      if (nb?.cover) urlsToWarm.push(nb.cover)
      if (nb?.gallery?.[0]?.src) urlsToWarm.push(nb.gallery[0].src)
    })

    const warmTask = () => {
      urlsToWarm.forEach((u) => {
        if (!u || preloadedSetRef.current.has(u)) return
        preloadedSetRef.current.add(u)
        const img = new Image()
        img.decoding = 'async'
        img.src = u
      })
    }

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(warmTask, { timeout: 1200 })
      return () => window.cancelIdleCallback?.(idleId)
    }
    const timerId = window.setTimeout(warmTask, 260)
    return () => window.clearTimeout(timerId)
  }, [items, safeIndex])

  // 2. 项目独立直达链接 (#project/<slug>) 与浏览器后退/触控板右滑返回同步
  const openProjectWithHistory = useCallback(
    (idx) => {
      const target = items[idx]
      if (!target) return
      setOpenedProjectIdx(idx)
      if (typeof window !== 'undefined') {
        const nextHash = `#project/${target.slug}`
        if (window.location.hash !== nextHash) {
          historyPushedRef.current = true
          window.history.pushState({ portfolioModalSlug: target.slug }, '', nextHash)
        }
      }
    },
    [items]
  )

  const switchProjectWithHistory = useCallback(
    (nextIdx) => {
      const target = items[nextIdx]
      if (!target) return
      setOpenedProjectIdx(nextIdx)
      scrollToSlideIndex(nextIdx, false)
      if (typeof window !== 'undefined') {
        window.history.replaceState(
          { portfolioModalSlug: target.slug },
          '',
          `#project/${target.slug}`
        )
      }
    },
    [items, scrollToSlideIndex]
  )

  const closeProjectWithHistory = useCallback(() => {
    setOpenedProjectIdx(null)
    if (typeof window === 'undefined') return
    if (window.location.hash.startsWith('#project/') || /^#p\.?\d/i.test(window.location.hash)) {
      if (historyPushedRef.current) {
        historyPushedRef.current = false
        window.history.back()
      } else {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        )
      }
    }
  }, [])

  useEffect(() => {
    const initialIdx = parseProjectIndexFromHash(items)
    if (initialIdx !== null) {
      setOpenedProjectIdx(initialIdx)
      window.setTimeout(() => scrollToSlideIndex(initialIdx, false), 60)
    }

    const syncFromLocation = () => {
      const matched = parseProjectIndexFromHash(items)
      if (matched === null) {
        historyPushedRef.current = false
        setOpenedProjectIdx(null)
      } else {
        setOpenedProjectIdx(matched)
        scrollToSlideIndex(matched, false)
      }
    }

    window.addEventListener('popstate', syncFromLocation)
    window.addEventListener('hashchange', syncFromLocation)
    return () => {
      window.removeEventListener('popstate', syncFromLocation)
      window.removeEventListener('hashchange', syncFromLocation)
    }
  }, [items, scrollToSlideIndex])

  // 3. 画廊主舞台键盘 ← / → 方向键切项支持（仅当处于精选项目视口且未打开弹窗时响应）
  useEffect(() => {
    if (openedProjectIdx !== null) return undefined

    const onGalleryKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const wrapper = sectionWrapperRef.current
      if (!wrapper) return
      const r = wrapper.getBoundingClientRect()
      const curVh = window.innerHeight || 900
      if (r.top <= curVh * 0.35 && r.bottom >= curVh * 0.65) {
        e.preventDefault()
        stepSlide(e.key === 'ArrowRight' ? 1 : -1)
      }
    }

    window.addEventListener('keydown', onGalleryKey)
    return () => window.removeEventListener('keydown', onGalleryKey)
  }, [openedProjectIdx, stepSlide])

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startScrollY: window.scrollY,
      moved: false,
    }
    setIsDragging(true)
  }

  const handlePointerMove = (e) => {
    const d = dragRef.current
    if (!d.active) return
    const dx = e.clientX - d.startX
    if (Math.abs(dx) > 6) d.moved = true
    if (travelPx > 0) {
      const dragGain = (window.innerWidth || 1600) <= 1024 ? 2.1 : 0.95
      window.scrollTo({
        top: d.startScrollY - dx * dragGain,
        behavior: 'instant',
      })
    }
  }

  const finishDrag = () => {
    const d = dragRef.current
    if (!d.active) return
    d.active = false
    setIsDragging(false)
    if (d.moved && items.length > 1) {
      const snapIdx = Math.round(motionRef.current.targetFloatIdx)
      scrollToSlideIndex(snapIdx, true)
    }
  }

  const handleSlideClick = (idx) => {
    if (dragRef.current.moved) return
    if (idx !== safeIndex) {
      scrollToSlideIndex(idx, true)
    } else {
      openProjectWithHistory(idx)
    }
  }

  return (
    <section
      id="projects"
      ref={sectionWrapperRef}
      className="showcase-scroll-wrapper"
      style={{ height: `${wrapperHeight}px` }}
    >
      <div className="showcase-sticky-stage">
        <div
          ref={headingRef}
          className="showcase-aligned-shell showcase-heading-overlap"
        >
          <div className="showcase-graphic-heading">
            <h2 className="sgh-main-strip">精选项目</h2>
            <div className="sgh-index-stack" aria-hidden="true">
              <span className="sgh-code-strip">{`P.${currentItem?.id || '01'}`}</span>
              <span className="sgh-total-strip">{`/ ${String(items.length).padStart(2, '0')}`}</span>
            </div>
          </div>

          {/* 极简构成色块分类快跳锚点（点击直达对应章节，滚轮滑动时实时同步高亮） */}
          <nav className="showcase-chapter-jumps" aria-label="项目分类快速定位">
            {PROJECT_CHAPTERS.map((ch) => {
              const isChapterActive =
                safeIndex >= ch.startIdx && safeIndex <= ch.endIdx
              return (
                <button
                  key={ch.key}
                  type="button"
                  className={`sc-chapter-chip ${ch.tone} ${
                    isChapterActive ? 'is-current' : ''
                  }`}
                  onClick={() => scrollToSlideIndex(ch.startIdx, true)}
                >
                  {ch.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div ref={railEntryRef} className="showcase-rail-entry-wrap">
          <div
            ref={viewportRef}
            className={`showcase-rail-viewport ${isDragging ? 'is-dragging' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerLeave={finishDrag}
            onPointerCancel={finishDrag}
          >
            <div ref={trackRef} className="showcase-rail-track">
              {items.map((item, idx) => {
                const isActive = idx === safeIndex
                const glowClass = resolveProjectGlowClass(idx)
                return (
                  <figure
                    key={item.slug}
                    ref={(el) => {
                      slideRefs.current[idx] = el
                    }}
                    className={`showcase-slide-card ${glowClass} ${
                      isActive ? 'is-active' : 'is-peeking'
                    }`}
                    onClick={() => handleSlideClick(idx)}
                  >
                    <div
                      className="showcase-img-frame"
                      onPointerEnter={(e) => {
                        const mode = isDragging ? 'none' : isActive ? 'active' : 'peek'
                        syncPointerGlowVars(e, mode)
                        if (isActive) setIsActiveCardHovered(true)
                      }}
                      onPointerMove={(e) => {
                        const mode = isDragging ? 'none' : isActive ? 'active' : 'peek'
                        syncPointerGlowVars(e, mode)
                      }}
                      onPointerLeave={(e) => {
                        resetPointerGlowTilt(e)
                        if (isActive) setIsActiveCardHovered(false)
                      }}
                    >
                      {/* 克制细微的边缘背光漫射 */}
                      <span className="showcase-edge-aura" aria-hidden="true" />

                      <img
                        src={item.cover}
                        alt={item.title}
                        className="showcase-native-img"
                        draggable={false}
                        onLoad={() => updateTargetFromScroll(!motionRef.current.initialized)}
                      />

                      {/* 跟随倾斜角度的轻微表面光泽反射 */}
                      <span className="showcase-inner-sheen" aria-hidden="true" />

                      {/* 1px 细腻追光微边 */}
                      <span className="showcase-edge-rim" aria-hidden="true" />
                    </div>
                  </figure>
                )
              })}
            </div>
          </div>
        </div>

        <div
          ref={footerRef}
          className="showcase-aligned-shell showcase-minimal-footer"
        >
          {currentItem && (
            <div className="showcase-footer-left">
              <div
                className={`showcase-graphic-meta ${
                  isActiveCardHovered ? 'is-card-hovered' : ''
                }`}
                onClick={() => openProjectWithHistory(safeIndex)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openProjectWithHistory(safeIndex)
                  }
                }}
              >
                <div className="showcase-meta-tape-row">
                  <span className="sc-meta-tape is-lavender">
                    {activeCat || currentItem.category}
                  </span>
                  {activeYear && (
                    <span className="sc-meta-tape is-yellow">{activeYear}</span>
                  )}
                  <span className="sc-meta-tape is-green">
                    查看详情 <ArrowUpRight size={13} strokeWidth={2.5} />
                  </span>
                </div>
                <h3 className="showcase-active-title">{currentItem.title}</h3>
              </div>
            </div>
          )}

          {/* 13 格极细几何进度刻度尺：零常驻文字干扰，悬停浮现序号并可单点直达任意一项 */}
          <div className="showcase-micro-ruler" role="tablist" aria-label="13 组代表作品进度刻度">
            {items.map((it, idx) => {
              const isCurrent = idx === safeIndex
              const toneClass = resolveProjectToneClass(idx)
              return (
                <button
                  key={it.slug}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`P.${it.id} ${it.title}`}
                  className={`smr-tick-btn ${toneClass} ${isCurrent ? 'is-current' : ''}`}
                  onClick={() => scrollToSlideIndex(idx, true)}
                >
                  <span className="smr-tooltip" aria-hidden="true">{`P.${it.id}`}</span>
                  <span className="smr-bar" aria-hidden="true" />
                </button>
              )
            })}
          </div>

          <div className="showcase-right-arrows">
            <button
              type="button"
              className="showcase-graphic-arrow prev"
              onClick={() => stepSlide(-1)}
              disabled={safeIndex <= 0}
              aria-label="上一个项目"
            >
              <ArrowLeft size={18} strokeWidth={2.2} />
            </button>

            <button
              type="button"
              className="showcase-graphic-arrow next"
              onClick={() => stepSlide(1)}
              disabled={safeIndex >= items.length - 1}
              aria-label="下一个项目"
            >
              <ArrowRight size={18} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>

      <ProjectEditorialModal
        projectIndex={openedProjectIdx}
        items={items}
        onClose={closeProjectWithHistory}
        onSwitchProject={switchProjectWithHistory}
      />
    </section>
  )
}
