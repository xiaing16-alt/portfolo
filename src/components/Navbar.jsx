import { useEffect, useState } from 'react'
import { profile } from '../data/portfolioData'

const NAV_ITEMS = [
  { id: 'about', label: '个人经历' },
  { id: 'projects', label: '精选项目' },
  { id: 'capabilities', label: '个人优势' },
  { id: 'contact', label: '联系方式' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('')

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY || 0
      setScrolled(y > 32)

      const viewportMid = y + window.innerHeight * 0.38
      let current = ''
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id)
        if (el) {
          const top = window.scrollY + el.getBoundingClientRect().top
          if (top <= viewportMid) {
            current = item.id
          }
        }
      }
      setActiveSection(current)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToId = (e, id) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header className={`site-navbar ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container-1700 navbar-inner">
        <div className="navbar-left-cluster">
          <a
            href="#hero"
            className="navbar-brand"
            onClick={(e) => scrollToId(e, 'hero')}
          >
            <span className="brand-cn">{profile.name}</span>
            <span className="brand-sub">PORTFOLIO</span>
          </a>

          <nav className="navbar-links" aria-label="主导航">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => scrollToId(e, item.id)}
                className={`nav-link-item ${activeSection === item.id ? 'is-active' : ''}`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="navbar-right-cluster">
          <span className="navbar-status-hint">{profile.location}</span>
          <a
            href="#contact"
            onClick={(e) => scrollToId(e, 'contact')}
            className="nav-contact-btn"
          >
            <span>联系合作</span>
          </a>
        </div>
      </div>
    </header>
  )
}
