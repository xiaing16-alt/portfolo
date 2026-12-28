import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  buildSeedProjectsFromLocal,
  fetchPublishedPortfolioData,
  normalizeProjectDoc,
} from './sanityClient'

const INITIAL_PROJECTS = buildSeedProjectsFromLocal().map((doc, idx) =>
  normalizeProjectDoc(doc, idx)
)

const PortfolioDataContext = createContext({
  projects: INITIAL_PROJECTS,
  settings: { bgmEnabled: false, bgmUrl: '', bgmTitle: '' },
  source: 'local-fallback',
  activeProjectBgm: null,
  setActiveProjectBgm: () => {},
  reloadPortfolioData: async () => {},
})

export function PortfolioDataProvider({ children }) {
  const [projects, setProjects] = useState(INITIAL_PROJECTS)
  const [settings, setSettings] = useState({
    bgmEnabled: false,
    bgmUrl: '',
    bgmTitle: '',
  })
  const [source, setSource] = useState('local-fallback')
  const [activeProjectBgm, setActiveProjectBgm] = useState(null)

  const reloadPortfolioData = useCallback(async () => {
    try {
      const result = await fetchPublishedPortfolioData()
      if (Array.isArray(result?.projects) && result.projects.length > 0) {
        setProjects(result.projects)
        setSettings(result.settings || { bgmEnabled: false, bgmUrl: '', bgmTitle: '' })
        setSource(result.source || 'local-fallback')
      }
    } catch {
      // 任何异常均保持当前本地兜底数据，绝不白屏
    }
  }, [])

  useEffect(() => {
    reloadPortfolioData()
  }, [reloadPortfolioData])

  const value = useMemo(
    () => ({
      projects,
      settings,
      source,
      activeProjectBgm,
      setActiveProjectBgm,
      reloadPortfolioData,
    }),
    [projects, settings, source, activeProjectBgm, reloadPortfolioData]
  )

  return (
    <PortfolioDataContext.Provider value={value}>
      {children}
    </PortfolioDataContext.Provider>
  )
}

export function usePortfolioData() {
  return useContext(PortfolioDataContext)
}
