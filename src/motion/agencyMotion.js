import { createElement } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'

let registered = false

export function ensureAgencyGSAP() {
  if (registered || typeof window === 'undefined') return { gsap, ScrollTrigger }
  gsap.registerPlugin(ScrollTrigger, CustomEase)

  /* 创意机构级无弹跳丝绸缓动曲线：高速爆发切入 + 超长阻尼滑行归位（零回弹廉价感） */
  CustomEase.create('agencyOut', '0.16, 1, 0.3, 1')
  CustomEase.create('agencyExpo', '0.19, 1, 0.22, 1')
  CustomEase.create('agencySilk', '0.22, 1, 0.36, 1')
  CustomEase.create('agencyShutter', '0.76, 0, 0.24, 1')

  gsap.config({ force3D: true, nullTargetWarn: false })
  ScrollTrigger.config({ ignoreMobileResize: true })

  registered = true
  return { gsap, ScrollTrigger }
}

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  )
}

/**
 * 将英文大标题拆分为纯 GPU transform 驱动的「基线遮罩 + 横向间距压缩归位」字符结构
 * 使用 createElement 保持纯 .js 模块兼容，零 Vite JSX 解析报错，锁帧 60/120fps。
 */
export function renderKineticChars(text, charClass = 'ag-char') {
  const chars = Array.from(text)
  const mid = (chars.length - 1) * 0.5
  return chars.map((ch, idx) =>
    createElement(
      'span',
      {
        className: 'ag-char-clip',
        key: `${idx}-${ch}`,
        'aria-hidden': 'true',
      },
      createElement(
        'span',
        {
          className: charClass,
          'data-char-offset': (idx - mid).toFixed(2),
        },
        ch === ' ' ? '\u00A0' : ch
      )
    )
  )
}

export { gsap, ScrollTrigger }
