import { useEffect, useRef, useState } from 'react'
import { ensureAgencyGSAP, prefersReducedMotion } from '../motion/agencyMotion'

/**
 * 首屏极简克制开场帷幕（仅保留 1px 细线与数字推进，无任何装饰废话文字）
 */
export default function AgencyPreloader({ onCurtainLift }) {
  const rootRef = useRef(null)
  const counterRef = useRef(null)
  const ruleRef = useRef(null)
  const [done, setDone] = useState(false)
  const callbackRef = useRef(onCurtainLift)
  callbackRef.current = onCurtainLift

  useEffect(() => {
    const { gsap } = ensureAgencyGSAP()

    if (prefersReducedMotion() || (window.scrollY || 0) > 80) {
      callbackRef.current?.({ instant: true })
      setDone(true)
      return undefined
    }

    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'

    const counterState = { val: 0 }
    let lifted = false

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          document.documentElement.style.overflow = prevOverflow
          setDone(true)
        },
      })

      gsap.set(ruleRef.current, { scaleX: 0, transformOrigin: 'left center' })
      gsap.set(counterRef.current, { yPercent: 110, scaleY: 1.24 })

      tl.to(
        ruleRef.current,
        {
          scaleX: 1,
          duration: 0.82,
          ease: 'agencyExpo',
        },
        0.04
      )
        .to(
          counterRef.current,
          {
            yPercent: 0,
            scaleY: 1,
            duration: 0.76,
            ease: 'agencyExpo',
          },
          0.08
        )
        .to(
          counterState,
          {
            val: 100,
            duration: 0.96,
            ease: 'power3.inOut',
            onUpdate: () => {
              if (counterRef.current) {
                counterRef.current.textContent = String(
                  Math.round(counterState.val)
                ).padStart(2, '0')
              }
            },
          },
          0.06
        )

      tl.add(() => {
        if (!lifted) {
          lifted = true
          document.documentElement.style.overflow = prevOverflow
          callbackRef.current?.({ instant: false })
        }
      }, 0.96)

      tl.to(
        counterRef.current,
        {
          yPercent: -115,
          opacity: 0,
          duration: 0.48,
          ease: 'power3.in',
        },
        0.92
      )
        .to(
          ruleRef.current,
          {
            scaleX: 0,
            transformOrigin: 'right center',
            duration: 0.46,
            ease: 'power3.inOut',
          },
          0.94
        )
        .to(
          rootRef.current,
          {
            clipPath: 'inset(0% 0% 100% 0%)',
            duration: 1.04,
            ease: 'agencyShutter',
          },
          1.02
        )
    }, rootRef)

    return () => {
      document.documentElement.style.overflow = prevOverflow
      ctx.revert()
    }
  }, [])

  if (done) return null

  return (
    <div ref={rootRef} className="agency-preloader" aria-hidden="true">
      <div className="preloader-inner container">
        <div ref={ruleRef} className="preloader-hairline" />
        <div className="preloader-counter-wrap">
          <div className="ag-line-mask">
            <span ref={counterRef} className="preloader-counter">
              00
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
