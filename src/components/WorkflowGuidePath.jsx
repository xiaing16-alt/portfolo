import { useEffect, useRef } from 'react'
import { toolStack } from '../data/portfolioData'
import { ensureAgencyGSAP, prefersReducedMotion } from '../motion/agencyMotion'

/* G1 连续曲率 S 型蜿蜒路径（viewBox: 1400 × 840），严格穿过 01 / 02 / 03 三个圆章圆心 */
const GUIDE_PATH_D =
  'M 1160 12 C 1160 112, 1036 168, 840 226 C 614 293, 420 356, 420 480 C 420 612, 520 704, 690 718 C 850 731, 955 720, 1085 696 C 1225 670, 1320 648, 1412 626'

/* 移动端竖向微曲率 S 型荧光导轨（viewBox: 64 × 640），保留手机端滚动绘制动效 */
const MOBILE_GUIDE_PATH_D =
  'M 22 10 C 44 96, 8 184, 22 280 C 36 376, 8 476, 22 628'

const WORKFLOW_NODES = [
  {
    code: '01',
    cx: 840,
    cy: 226,
    title: toolStack[0]?.group || '平面与版式',
    tools: (toolStack[0]?.items || []).join('  ·  '),
    desc: '大型文旅主视觉体系构图、展馆大尺幅立面制版与导视规范输出。',
    layoutClass: 'wf-cluster-01',
  },
  {
    code: '02',
    cx: 690,
    cy: 718,
    title: toolStack[1]?.group || '影像与动态',
    tools: (toolStack[1]?.items || []).join('  ·  '),
    desc: '展项现场纪实空间调色、城市灯光秀与动态视觉节奏剪辑。',
    layoutClass: 'wf-cluster-02',
  },
  {
    code: '03',
    cx: 1085,
    cy: 696,
    title: toolStack[2]?.group || '交互与 AIGC',
    tools: (toolStack[2]?.items || []).join('  ·  '),
    desc: '结合 AIGC 加速前期空间概念推演与互动装置界面原型构建。',
    layoutClass: 'wf-cluster-03',
  },
]

export default function WorkflowGuidePath() {
  const wrapRef = useRef(null)
  const activePathRef = useRef(null)
  const mobileActivePathRef = useRef(null)
  const nodeGroupRefs = useRef([])
  const clusterRefs = useRef([])

  useEffect(() => {
    const wrap = wrapRef.current
    const pathEl = activePathRef.current
    const mobilePathEl = mobileActivePathRef.current
    if (!wrap || !pathEl) return undefined

    let totalLen = 2100
    let mobileLen = 640
    try {
      totalLen = pathEl.getTotalLength()
      pathEl.style.strokeDasharray = `${totalLen.toFixed(2)}`
      pathEl.style.strokeDashoffset = prefersReducedMotion()
        ? `${(totalLen * 0.06).toFixed(2)}`
        : `${totalLen.toFixed(2)}`
      if (mobilePathEl) {
        mobileLen = mobilePathEl.getTotalLength()
        mobilePathEl.style.strokeDasharray = `${mobileLen.toFixed(2)}`
        mobilePathEl.style.strokeDashoffset = prefersReducedMotion()
          ? `${(mobileLen * 0.06).toFixed(2)}`
          : `${mobileLen.toFixed(2)}`
      }
    } catch {
      // 忽略极端环境 SVG 测量异常
    }

    if (prefersReducedMotion()) {
      nodeGroupRefs.current.forEach((b) => b?.classList.add('is-reached'))
      return undefined
    }

    const { gsap } = ensureAgencyGSAP()
    const ctx = gsap.context(() => {
      /* 1. S 型荧光引导线随滚动丝滑绘制 + 01 / 02 / 03 节点点亮 */
      const scrubProxy = { p: 0 }
      gsap.to(scrubProxy, {
        p: 0.94,
        ease: 'none',
        scrollTrigger: {
          trigger: wrap,
          start: 'top 76%',
          end: 'top 8%',
          scrub: 0.9,
        },
        onUpdate: () => {
          const offset = totalLen * (1 - scrubProxy.p)
          pathEl.style.strokeDashoffset = `${offset.toFixed(2)}`
          if (mobilePathEl) {
            const mOffset = mobileLen * (1 - scrubProxy.p)
            mobilePathEl.style.strokeDashoffset = `${mOffset.toFixed(2)}`
          }

          const thresholds = [0.2, 0.56, 0.78]
          thresholds.forEach((th, idx) => {
            const badge = nodeGroupRefs.current[idx]
            if (!badge) return
            const reached = scrubProxy.p >= th
            badge.classList.toggle('is-reached', reached)
            const s = reached ? 1 : 0.84
            badge.style.transform = `scale(${s})`
          })
        },
      })

      /* 2. 三组工作流模块依次错峰遮罩揭开与纵深滑入 */
      const clusters = clusterRefs.current.filter(Boolean)
      gsap.fromTo(
        clusters,
        {
          y: 48,
          opacity: 0,
          clipPath: 'inset(0% 0% 100% 0%)',
        },
        {
          y: 0,
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 1.36,
          stagger: 0.18,
          ease: 'agencyExpo',
          scrollTrigger: {
            trigger: wrap,
            start: 'top 68%',
            toggleActions: 'play none none reverse',
          },
        }
      )
    }, wrap)

    return () => ctx.revert()
  }, [])

  return (
    <div ref={wrapRef} className="workflow-guide-stage" aria-label="专业软件与 AIGC 工作流">
      {/* S 型蜿蜒双层动态引导线 + 线上圆章编号（纯净极简构图，无冗余英文标题干扰） */}
      <svg
        className="workflow-guide-svg"
        viewBox="0 0 1400 840"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <path
          d={GUIDE_PATH_D}
          className="workflow-track-base"
          strokeWidth="18"
          strokeLinecap="round"
        />

        <path
          ref={activePathRef}
          d={GUIDE_PATH_D}
          className="workflow-track-active"
          strokeWidth="18"
          strokeLinecap="round"
        />

        {WORKFLOW_NODES.map((node, idx) => (
          <g
            key={node.code}
            transform={`translate(${node.cx}, ${node.cy})`}
          >
            <g
              ref={(el) => {
                nodeGroupRefs.current[idx] = el
              }}
              className="workflow-node-badge"
            >
              <circle r="28" className="workflow-node-circle" />
              <text
                x="0"
                y="1"
                textAnchor="middle"
                dominantBaseline="central"
                className="workflow-node-num"
              >
                {node.code}
              </text>
            </g>
          </g>
        ))}
      </svg>

      {/* 移动端竖向微曲率动态荧光导轨：在手机端完整保留随滚动绘制的流光引导动效 */}
      <svg
        className="workflow-mobile-svg"
        viewBox="0 0 64 640"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d={MOBILE_GUIDE_PATH_D}
          className="workflow-track-base"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          ref={mobileActivePathRef}
          d={MOBILE_GUIDE_PATH_D}
          className="workflow-track-active"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </svg>

      {/* 沿 S 型曲线弯道错落排布的工作流文字组 */}
      <div className="workflow-clusters-layer">
        {WORKFLOW_NODES.map((node, idx) => (
          <article
            key={node.code}
            ref={(el) => {
              clusterRefs.current[idx] = el
            }}
            className={`workflow-text-cluster ${node.layoutClass}`}
          >
            <span className="wf-mobile-num">{node.code}</span>
            <h3 className="wf-cluster-title">{node.title}</h3>
            <p className="wf-cluster-tools">{node.tools}</p>
            <p className="wf-cluster-desc">{node.desc}</p>
          </article>
        ))}
      </div>
    </div>
  )
}
