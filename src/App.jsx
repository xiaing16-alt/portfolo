import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import OpeningSequence from './components/OpeningSequence'
import KineticTextBand from './components/KineticTextBand'
import ProjectsSection from './components/ProjectsSection'
import StrengthsSection from './components/StrengthsSection'
import ContactFooter from './components/ContactFooter'
import CustomCursor from './components/CustomCursor'
import SideChapterRail from './components/SideChapterRail'
import { PortfolioDataProvider } from './cms/PortfolioDataContext'

const StudioApp = lazy(() => import('./studio/StudioApp'))

function isStudioPathname() {
  if (typeof window === 'undefined') return false
  const p = window.location.pathname.replace(/\/+$/, '')
  return p === '/studio' || p.startsWith('/studio/')
}

gsap.registerPlugin(ScrollTrigger)

export default function App() {
  const [inStudio, setInStudio] = useState(() => isStudioPathname())
  const mainRef = useRef(null)

  useEffect(() => {
    const onPopState = () => setInStudio(isStudioPathname())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // 全局高度变动自动校准 ScrollTrigger：确保上方动态滑轨 (KineticTextBand / ProjectsSection) 高度收敛后，
  // 下方个人优势与联系页的所有触发坐标 100% 精准对齐视口正中，绝不滞后到画面顶部
  useEffect(() => {
    if (inStudio) return undefined
    let timer = 0
    let lastHeight = 0

    const scheduleRefresh = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        ScrollTrigger.refresh()
      }, 90)
    }

    let ro = null
    if (typeof ResizeObserver !== 'undefined' && mainRef.current) {
      ro = new ResizeObserver((entries) => {
        const h = entries[0]?.contentRect?.height || 0
        if (Math.abs(h - lastHeight) >= 3) {
          lastHeight = h
          scheduleRefresh()
        }
      })
      ro.observe(mainRef.current)
    }

    window.addEventListener('load', scheduleRefresh)
    scheduleRefresh()

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('load', scheduleRefresh)
      ro?.disconnect()
    }
  }, [inStudio])

  const handleExitStudio = useCallback(() => {
    window.history.pushState({}, '', '/')
    window.scrollTo(0, 0)
    setInStudio(false)
  }, [])

  if (inStudio) {
    return (
      <PortfolioDataProvider>
        <Suspense
          fallback={
            <div
              style={{
                minHeight: '100vh',
                background: '#07090c',
                color: '#63ff54',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 13,
              }}
            >
              LOADING STUDIO...
            </div>
          }
        >
          <StudioApp onExitStudio={handleExitStudio} />
        </Suspense>
      </PortfolioDataProvider>
    )
  }

  return (
    <div className="portfolio-app">
      <CustomCursor />
      <SideChapterRail />
      <main ref={mainRef}>
        <OpeningSequence />
        <KineticTextBand />
        <ProjectsSection />
        <StrengthsSection />
      </main>
      <ContactFooter />
    </div>
  )
}
