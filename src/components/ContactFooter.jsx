import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUp, ArrowUpRight, Check, Copy, Download } from 'lucide-react'
import { profile } from '../data/portfolioData'

gsap.registerPlugin(ScrollTrigger)

export default function ContactFooter() {
  const [copiedField, setCopiedField] = useState('')
  const footerRef = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      // 尾页位于文档最底部，禁止使用 scrub + blur（否则滚到底部无法滚过终点会导致卡片半透明虚化卡死）；
      // 改为进入视口即自动完整播放至 100% 清晰度的干脆进画时间轴（零 blur 滤镜残留）
      const entryTl = gsap.timeline({
        scrollTrigger: {
          trigger: footerRef.current,
          start: 'top 88%',
          toggleActions: 'play none none none',
        },
      })

      entryTl
        .fromTo(
          '.is-contact-top',
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.44, ease: 'power3.out' },
          0
        )
        .fromTo(
          '.closing-strip-line',
          { x: (i) => (i % 2 === 0 ? -36 : 36), y: 18, opacity: 0 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.07,
            ease: 'power3.out',
          },
          0.06
        )
        .fromTo(
          '.closing-starburst-mark',
          { scale: 0.35, rotation: -75, opacity: 0 },
          {
            scale: 1,
            rotation: 0,
            opacity: 1,
            duration: 0.54,
            ease: 'back.out(1.7)',
          },
          0.12
        )
        .fromTo(
          '.cg-module',
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.52,
            stagger: 0.08,
            ease: 'power3.out',
          },
          0.18
        )
        .fromTo(
          '.closing-bottom-bar',
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.42, ease: 'power2.out' },
          0.28
        )

      // 默认常态微动效：星芒太阳旋转、叠圆漂浮、翠绿阶梯律动
      gsap.to('.closing-starburst-mark polygon', {
        rotation: 360,
        transformOrigin: '60px 60px',
        duration: 18,
        repeat: -1,
        ease: 'none',
      })

      gsap.to('.cg-mini-orbs span', {
        y: (i) => (i % 2 === 0 ? -4 : 4),
        duration: 2.1,
        stagger: 0.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })

      gsap.to('.cg-stepped-badge span', {
        scaleY: 0.86,
        transformOrigin: 'bottom center',
        duration: 1.7,
        stagger: 0.22,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      })
    }, footerRef)

    return () => ctx.revert()
  }, [])

  const copyValue = async (val, key) => {
    try {
      await navigator.clipboard.writeText(val)
      setCopiedField(key)
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? '' : prev))
      }, 2000)
    } catch {
      // 忽略剪贴板受限环境
    }
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer id="contact" ref={footerRef} className="closing-contact-screen">
      <div className="closing-lime-aura" aria-hidden="true" />

      <div className="container-1700 closing-inner">
        {/* 顶栏极简索引胶囊 + 轻量五色构成刻度（无黑框割裂，自然承接亮色长卷） */}
        <div className="poster-sheet-nav-tags is-contact-top">
          <span className="poster-outline-pill">
            <i />
            联系合作
          </span>
          <div className="closing-inline-color-ticks" aria-hidden="true">
            <span className="cts-green" />
            <span className="cts-yellow" />
            <span className="cts-lavender" />
            <span className="cts-cyan" />
            <span className="cts-orange" />
          </div>
        </div>

        <div className="closing-center-stage">
          {/* 中心主字标：DOOSAN 平铺多色色带 + popo 星芒圆盘组合 */}
          <div className="closing-poster-headline-wrap">
            <div className="closing-ribbon-headline">
              <div className="closing-strip-line">
                <span className="c-strip cs-lavender">LET&apos;S CREATE</span>
                <span className="c-strip cs-pink">✦</span>
              </div>
              <div className="closing-strip-line">
                <span className="c-strip cs-yellow">联系与项目合作</span>
                <span className="c-strip cs-green">OPEN</span>
              </div>
            </div>

            <svg
              className="closing-starburst-mark"
              viewBox="0 0 120 120"
              aria-hidden="true"
            >
              <polygon
                fill="#FFD41F"
                points="60,4 67,11 76,6 81,15 91,12 93,22 103,22 102,32 112,35 108,45 116,50 110,59 116,67 108,74 112,84 102,88 103,98 93,98 91,108 81,105 76,114 67,109 60,116 53,109 44,114 39,105 29,108 27,98 17,98 18,88 8,84 12,74 4,67 10,59 4,50 12,45 8,35 18,32 17,22 27,22 29,12 39,15 44,6 53,11"
              />
            </svg>
          </div>

          {/* 三组非模板化构成主义联系模块：切口紫条 / 多彩叠圆 / 阶梯翠绿模块 */}
          <div className="closing-graphic-modules">
            {/* 模块 1：APIECEOF 紫色 X 横梁 + 电话/微信 */}
            <div className="cg-module cg-mod-apiece">
              <div className="cg-apiece-cap" aria-hidden="true">
                <span>X</span>
              </div>
              <div className="cg-mod-body">
                <span className="cg-mod-tag">电话 / 微信</span>
                <a href={`tel:${profile.phoneRaw}`} className="cg-mod-value">
                  {profile.phone}
                </a>
                <button
                  type="button"
                  className="cg-copy-tape tape-green"
                  data-cursor="复制"
                  onClick={() => copyValue(profile.phoneRaw, 'phone')}
                >
                  {copiedField === 'phone' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedField === 'phone' ? '已复制号码' : '一键复制'}</span>
                </button>
              </div>
            </div>

            {/* 模块 2：BIOBLITZ 叠圆点缀 + 邮箱 */}
            <div className="cg-module cg-mod-bioblitz">
              <div className="cg-mini-orbs" aria-hidden="true">
                <span className="cmo-y" />
                <span className="cmo-b" />
                <span className="cmo-o" />
                <span className="cmo-g" />
              </div>
              <div className="cg-mod-body">
                <span className="cg-mod-tag">电子邮箱</span>
                <a href={`mailto:${profile.email}`} className="cg-mod-value">
                  {profile.email}
                </a>
                <button
                  type="button"
                  className="cg-copy-tape tape-yellow"
                  data-cursor="复制"
                  onClick={() => copyValue(profile.email, 'email')}
                >
                  {copiedField === 'email' ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedField === 'email' ? '已复制邮箱' : '一键复制'}</span>
                </button>
              </div>
            </div>

            {/* 模块 3：阶梯翠绿方块簇 + Base 贵阳 */}
            <div className="cg-module cg-mod-emerald">
              <div className="cg-stepped-badge" aria-hidden="true">
                <span className="csb-1" />
                <span className="csb-2" />
                <span className="csb-3" />
              </div>
              <div className="cg-mod-body">
                <span className="cg-mod-tag">常驻城市</span>
                <div className="cg-mod-value">{profile.location}</div>
                <div className="cg-action-tapes-row">
                  <span className="cg-availability-tape">{profile.availability}</span>
                  <a
                    href="/assets/xia-wei-resume.pdf"
                    download="夏炜-视觉设计师-简历.pdf"
                    target="_blank"
                    rel="noreferrer"
                    className="cg-copy-tape tape-cyan"
                    data-cursor="简历"
                  >
                    <Download size={14} />
                    <span>下载 PDF 简历</span>
                    <ArrowUpRight size={13} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 底栏极简落款 */}
        <div className="closing-bottom-bar">
          <div className="closing-colophon">
            <strong>{profile.name} · XIA WEI</strong>
          </div>

          <div className="closing-colophon-right">
            <button type="button" className="back-to-top-pill" onClick={scrollToTop}>
              <span>顶部</span>
              <ArrowUp size={15} />
            </button>
            <span className="closing-year-mark">©2026</span>
          </div>
        </div>
      </div>

      {/* 页面最底缘极细五色收官封边（零黑框突兀感，干净收束整页） */}
      <div className="closing-bottom-color-seal" aria-hidden="true">
        <span className="cts-green" />
        <span className="cts-yellow" />
        <span className="cts-lavender" />
        <span className="cts-cyan" />
        <span className="cts-orange" />
      </div>
    </footer>
  )
}
