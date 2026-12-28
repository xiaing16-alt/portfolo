import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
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

export default function App() {
  const [inStudio, setInStudio] = useState(() => isStudioPathname())

  useEffect(() => {
    const onPopState = () => setInStudio(isStudioPathname())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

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
      <main>
        <OpeningSequence />
        <KineticTextBand />
        <ProjectsSection />
        <StrengthsSection />
      </main>
      <ContactFooter />
    </div>
  )
}
