/* ==========================================================================
   全局 Scrollytelling 连续帧级滚动驱动引擎
   - 单一 requestAnimationFrame 循环，零 React 高频重渲染开销
   - 全站指数阻尼插值（lerp），向下推进与向上回溯皆具电影级惯性阻尼
   - 统一驱动：底层 150 帧视频序列、一镜到底六幕式主舞台（首屏 -> 剪影 -> 简介 -> 艺术光圈转场 -> 11 张等尺寸海报流）、个人优势视差轨道与终章星环
   ========================================================================== */

export const VIDEO_DURATION_SEC = 19.333
export const TOTAL_VIDEO_FRAMES = 150

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

/* 一镜到底主舞台（#cinema-track · 2280vh）内部连续时间轴切分常量：大幅延长精选项目海报流行程，从容驻留不漏看 */
export const CINEMA_TIMELINE = {
  HERO_SPAN: 0.265,        // 0.000 -> 0.265（~580vh）：首屏流光字穿透 + 剪影放大 + 无框荧光信息 + 瑞士网格履历定格
  TRANSITION_START: 0.26,  // 0.260 -> 0.315（~120vh）：履历网格分幕 + 光学光圈视界开启
  TRANSITION_END: 0.315,
  PROJECTS_START: 0.285,   // 0.285 -> 1.000（~1560vh）：11 张海报拥有充裕慢速景深行程（每张逾 140vh 驻留空间）
}

class ScrollytellingEngine {
  constructor() {
    this.listeners = new Set()
    this.rafId = 0
    this.running = false

    this.state = {
      rawProgress: 0,
      smoothProgress: 0,
      cinemaProgress: 0,
      heroProgress: 0,
      transitionProgress: 0,
      projectsProgress: 0,
      strengthsProgress: 0,
      contactProgress: 0,
      velocity: 0,
      smoothVelocity: 0,
      direction: 'idle', // 'forward' | 'reverse' | 'idle'
      activeSection: 'top',
      frameIndex: 0,
      videoTime: 0,
      scrollY: 0,
    }

    this.lastScrollY = 0
    this.idleFrames = 0
    this.prefersReduced = false
  }

  subscribe(listener) {
    this.listeners.add(listener)
    listener(this.state)
    return () => {
      this.listeners.delete(listener)
    }
  }

  computeSectionRaw(vh) {
    let rawCinema = 0
    const cinemaEl = document.getElementById('cinema-track')
    if (cinemaEl) {
      const r = cinemaEl.getBoundingClientRect()
      const span = Math.max(1, r.height - vh)
      rawCinema = clamp(-r.top / span, 0, 1)
    }

    let rawStrengths = 0
    const strengthsEl = document.getElementById('strengths')
    if (strengthsEl) {
      const sr = strengthsEl.getBoundingClientRect()
      const totalTravel = Math.max(1, sr.height + vh * 0.75)
      rawStrengths = clamp((vh - sr.top) / totalTravel, 0, 1)
    }

    let rawContact = 0
    const contactEl = document.getElementById('contact')
    if (contactEl) {
      const cr = contactEl.getBoundingClientRect()
      rawContact = clamp((vh - cr.top) / Math.max(1, vh), 0, 1)
    }

    return { rawCinema, rawStrengths, rawContact }
  }

  deriveCinemaPhases(u) {
    const heroProgress = clamp(u / CINEMA_TIMELINE.HERO_SPAN, 0, 1)
    const transitionProgress = clamp(
      (u - CINEMA_TIMELINE.TRANSITION_START) /
        (CINEMA_TIMELINE.TRANSITION_END - CINEMA_TIMELINE.TRANSITION_START),
      0,
      1
    )
    const projectsProgress = clamp(
      (u - CINEMA_TIMELINE.PROJECTS_START) / (1 - CINEMA_TIMELINE.PROJECTS_START),
      0,
      1
    )
    return { heroProgress, transitionProgress, projectsProgress }
  }

  resolveActiveSection(u, rawStrengths, rawContact) {
    if (rawContact > 0.42) return 'contact'
    if (rawStrengths > 0.16) return 'strengths'
    if (u >= 0.28) return 'projects'
    if (u >= 0.1) return 'about'
    return 'top'
  }

  start() {
    if (this.running || typeof window === 'undefined') return
    this.running = true
    this.prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.lastScrollY = window.scrollY || 0

    const vhInit = window.innerHeight || 1
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vhInit)
    const initialP = clamp(this.lastScrollY / maxScroll, 0, 1)
    const initSec = this.computeSectionRaw(vhInit)
    const initPhases = this.deriveCinemaPhases(initSec.rawCinema)

    this.state = {
      ...this.state,
      rawProgress: initialP,
      smoothProgress: initialP,
      cinemaProgress: initSec.rawCinema,
      heroProgress: initPhases.heroProgress,
      transitionProgress: initPhases.transitionProgress,
      projectsProgress: initPhases.projectsProgress,
      strengthsProgress: initSec.rawStrengths,
      contactProgress: initSec.rawContact,
      activeSection: this.resolveActiveSection(
        initSec.rawCinema,
        initSec.rawStrengths,
        initSec.rawContact
      ),
      scrollY: this.lastScrollY,
    }

    const damp = (prev, target, factor) =>
      Math.abs(target - prev) < 0.00004 ? target : prev + (target - prev) * factor

    const tick = () => {
      if (!this.running) return

      const scrollY = window.scrollY || 0
      const docHeight = document.documentElement.scrollHeight
      const vh = window.innerHeight || 1
      const maxScrollable = Math.max(1, docHeight - vh)

      const rawProgress = clamp(scrollY / maxScrollable, 0, 1)
      const prevSmooth = this.state.smoothProgress

      const globalDamp = this.prefersReduced ? 1 : 0.115
      const stageDamp = this.prefersReduced ? 1 : 0.135

      const nextSmooth = damp(prevSmooth, rawProgress, globalDamp)
      const delta = nextSmooth - prevSmooth
      const rawDeltaY = scrollY - this.lastScrollY
      this.lastScrollY = scrollY

      /* 平滑惯性速度（用于卡片与海报的滚动倾角物理反馈） */
      const targetVel = clamp(rawDeltaY / 42, -1.35, 1.35)
      const smoothVelocity = this.prefersReduced
        ? 0
        : this.state.smoothVelocity + (targetVel - this.state.smoothVelocity) * 0.16

      let direction = this.state.direction
      if (delta > 0.00008 || rawDeltaY > 0.5) {
        direction = 'forward'
        this.idleFrames = 0
      } else if (delta < -0.00008 || rawDeltaY < -0.5) {
        direction = 'reverse'
        this.idleFrames = 0
      } else {
        this.idleFrames += 1
        if (this.idleFrames > 18) {
          direction = 'idle'
        }
      }

      const { rawCinema, rawStrengths, rawContact } = this.computeSectionRaw(vh)

      /* 在海报流区间采用更柔和的阻尼（0.086），防止鼠标滚轮快拨时一次掠过多张海报 */
      const activeCinemaDamp = this.prefersReduced
        ? 1
        : rawCinema >= CINEMA_TIMELINE.PROJECTS_START
          ? 0.086
          : stageDamp
      const cinemaProgress = damp(this.state.cinemaProgress, rawCinema, activeCinemaDamp)
      const strengthsProgress = damp(this.state.strengthsProgress, rawStrengths, stageDamp)
      const contactProgress = damp(this.state.contactProgress, rawContact, stageDamp)

      const { heroProgress, transitionProgress, projectsProgress } =
        this.deriveCinemaPhases(cinemaProgress)

      const activeSection = this.resolveActiveSection(
        cinemaProgress,
        strengthsProgress,
        contactProgress
      )

      const frameIndex = clamp(
        Math.round(nextSmooth * (TOTAL_VIDEO_FRAMES - 1)),
        0,
        TOTAL_VIDEO_FRAMES - 1
      )
      const videoTime = nextSmooth * VIDEO_DURATION_SEC

      this.state = {
        rawProgress,
        smoothProgress: nextSmooth,
        cinemaProgress,
        heroProgress,
        transitionProgress,
        projectsProgress,
        strengthsProgress,
        contactProgress,
        velocity: delta * 1000,
        smoothVelocity: Math.abs(smoothVelocity) < 0.001 ? 0 : smoothVelocity,
        direction,
        activeSection,
        frameIndex,
        videoTime,
        scrollY,
      }

      const rootStyle = document.documentElement.style
      rootStyle.setProperty('--scroll-p', nextSmooth.toFixed(5))
      rootStyle.setProperty('--cinema-p', cinemaProgress.toFixed(5))
      rootStyle.setProperty('--hero-p', heroProgress.toFixed(5))

      this.updateDomChoreography(vh)

      this.listeners.forEach((fn) => fn(this.state))
      this.rafId = window.requestAnimationFrame(tick)
    }

    this.rafId = window.requestAnimationFrame(tick)
  }

  updateDomChoreography(vh) {
    const reveals = document.querySelectorAll('[data-reveal]')
    for (let i = 0; i < reveals.length; i++) {
      const el = reveals[i]
      if (this.prefersReduced) {
        el.classList.add('is-visible')
        continue
      }
      const rect = el.getBoundingClientRect()
      if (rect.top < vh * 0.93 && rect.bottom > -40) {
        el.classList.add('is-visible')
      } else if (rect.top > vh * 1.06) {
        el.classList.remove('is-visible')
      }
    }
  }

  stop() {
    this.running = false
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId)
      this.rafId = 0
    }
  }
}

export const scrollytellingEngine = new ScrollytellingEngine()
