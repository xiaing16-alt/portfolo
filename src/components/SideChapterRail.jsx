import { useEffect, useState } from 'react'

const CHAPTER_ANCHORS = [
  { id: 'about', label: '简介', tone: 'is-lavender' },
  { id: 'projects', label: '项目', tone: 'is-green' },
  { id: 'capabilities', label: '优势', tone: 'is-yellow' },
  { id: 'contact', label: '联系', tone: 'is-cyan' },
]

/**
 * 右侧边缘极简悬浮章节刻度锚点：
 * - 常态仅为 4 颗克制的微型几何刻度线，不抢夺任何无导航沉浸感
 * - 鼠标移入时向左滑出构成主义彩色小色带（简介 / 项目 / 优势 / 联系），一键平滑直达
 * - 自动感知暗场 (#0e100f) 与亮场 (#f5fbf2) 切换反差，并在打开项目详情弹窗时自动隐退
 */
export default function SideChapterRail() {
  const [activeId, setActiveId] = useState('about')
  const [onLightBg, setOnLightBg] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    const syncState = () => {
      setModalOpen(document.body.dataset.projectModal === 'open')

      const vh = window.innerHeight || 900
      const probeY = vh * 0.48

      // 判断当前视口中线是否已进入亮色章节（个人优势亮底区或底部联系页）
      const lightCapEl = document.querySelector('.gsap-light-capabilities-zone')
      const contactEl = document.getElementById('contact')
      let light = false
      if (lightCapEl) {
        const r = lightCapEl.getBoundingClientRect()
        if (r.top <= probeY && r.bottom >= probeY) light = true
      }
      if (!light && contactEl) {
        const r = contactEl.getBoundingClientRect()
        if (r.top <= probeY) light = true
      }
      setOnLightBg(light)

      // 计算当前激活章节
      let current = 'about'
      for (const ch of CHAPTER_ANCHORS) {
        const el = document.getElementById(ch.id)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= vh * 0.52) {
          current = ch.id
        }
      }
      setActiveId(current)
    }

    syncState()
    window.addEventListener('scroll', syncState, { passive: true })
    window.addEventListener('resize', syncState)

    const mo = new MutationObserver(syncState)
    mo.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-project-modal'],
    })

    return () => {
      window.removeEventListener('scroll', syncState)
      window.removeEventListener('resize', syncState)
      mo.disconnect()
    }
  }, [])

  const jumpToChapter = (id) => {
    const el = document.getElementById(id)
    if (!el) return
    const top = window.scrollY + el.getBoundingClientRect().top
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  }

  return (
    <nav
      aria-label="页面章节快捷定位"
      className={`side-chapter-rail ${onLightBg ? 'is-on-light' : ''} ${
        modalOpen ? 'is-hidden' : ''
      }`}
    >
      {CHAPTER_ANCHORS.map((ch) => {
        const isCurrent = activeId === ch.id
        return (
          <button
            key={ch.id}
            type="button"
            className={`scr-item ${ch.tone} ${isCurrent ? 'is-current' : ''}`}
            onClick={() => jumpToChapter(ch.id)}
            aria-label={`跳转至${ch.label}`}
            aria-current={isCurrent ? 'true' : undefined}
          >
            <span className="scr-label">{ch.label}</span>
            <span className="scr-tick" aria-hidden="true" />
          </button>
        )
      })}
    </nav>
  )
}
