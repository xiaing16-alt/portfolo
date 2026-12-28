import { forwardRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import {
  awardsHistory,
  educationHistory,
  metrics,
  profile,
  workExperience,
} from '../data/portfolioData'
import { usePortfolioData } from '../cms/PortfolioDataContext'

const PopOutProfileCards = forwardRef(function PopOutProfileCards(
  { card1Ref, card2Ref, card3Ref, slotCaptionRef },
  portraitSlotRef
) {
  const { projects } = usePortfolioData()
  const [copiedKey, setCopiedKey] = useState(null)

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(null), 1800)
    } catch {
      // 忽略剪贴板受限环境
    }
  }

  const primaryJob = workExperience[0]
  const primaryEdu = educationHistory[0]

  return (
    <div className="act4-cards-stage">
      <div className="container swiss-profile-frame">
        {/* 左栏：零圆角瑞士画幅人像剪影停靠槽 + 极简身份铭牌 */}
        <div className="act4-portrait-dock">
          <div ref={portraitSlotRef} className="act4-portrait-slot">
            <div ref={slotCaptionRef} className="swiss-portrait-plaque">
              <strong className="plaque-accent">
                {profile.name} · {profile.englishName}
              </strong>
              <span className="plaque-sub">{profile.birth}</span>
            </div>
          </div>
        </div>

        {/* 右栏：1px 正交网格线构建的极简瑞士履历矩阵（去除冗余装饰前缀与无意义英文编号） */}
        <div className="swiss-dossier-matrix">
          {/* 区块 01：个人简介 × 右侧 2×2 十字正交核心数据 */}
          <article ref={card1Ref} className="swiss-zone swiss-zone-top">
            <header className="swiss-zone-bar">
              <span className="swiss-bar-title">个人简介</span>
            </header>

            <div className="swiss-top-split">
              <div className="swiss-bio-cell">
                <p className="swiss-kicker">{profile.roleTitle}</p>
                <h3 className="swiss-headline">{profile.aboutLead}</h3>
                <p className="swiss-paragraph">{profile.aboutBio}</p>

                <div className="swiss-contact-ledger">
                  <div className="swiss-ledger-item">
                    <a href={`tel:${profile.phoneRaw}`}>{profile.phone}</a>
                    <button
                      type="button"
                      className="swiss-copy-trigger"
                      onClick={() => handleCopy('phone', profile.phoneRaw)}
                      aria-label="复制手机号"
                    >
                      {copiedKey === 'phone' ? <Check size={11} /> : <Copy size={11} />}
                    </button>
                  </div>

                  <div className="swiss-ledger-item">
                    <a href={`mailto:${profile.email}`}>{profile.email}</a>
                    <button
                      type="button"
                      className="swiss-copy-trigger"
                      onClick={() => handleCopy('email', profile.email)}
                      aria-label="复制邮箱"
                    >
                      {copiedKey === 'email' ? <Check size={11} /> : <Copy size={11} />}
                    </button>
                  </div>

                  <div className="swiss-ledger-item">
                    <span>{profile.hometown}</span>
                  </div>
                </div>
              </div>

              <div className="swiss-metrics-cross">
                {metrics.map((m) => {
                  const val =
                    m.label === '完整项目档案'
                      ? String(projects.length).padStart(2, '0')
                      : m.value
                  return (
                    <div className="swiss-metric-cell" key={m.label}>
                      <strong className="metric-cell-num">
                        {val}
                        {m.suffix && <em>{m.suffix}</em>}
                      </strong>
                      <span className="metric-cell-label">{m.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </article>

          {/* 区块 02：工作经历 */}
          {primaryJob && (
            <article ref={card2Ref} className="swiss-zone swiss-zone-left">
              <header className="swiss-zone-bar">
                <span className="swiss-bar-title">工作经历</span>
                <span className="swiss-bar-meta">{primaryJob.period}</span>
              </header>

              <div className="swiss-work-content">
                <div className="swiss-company-row">
                  <h4>{primaryJob.company}</h4>
                  <span>{primaryJob.location}</span>
                </div>
                <p className="swiss-role-line">{primaryJob.role}</p>
                <p className="swiss-work-desc">{primaryJob.summary}</p>

                <div className="swiss-spec-rows">
                  {primaryJob.highlights.map((h) => (
                    <div className="swiss-spec-item is-minimal" key={h.tag}>
                      <span className="spec-tag">{h.tag}</span>
                      <span className="spec-detail">{h.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          )}

          {/* 区块 03：教育与获奖 */}
          <article ref={card3Ref} className="swiss-zone swiss-zone-right">
            <header className="swiss-zone-bar">
              <span className="swiss-bar-title">教育与获奖</span>
            </header>

            {primaryEdu && (
              <div className="swiss-edu-section">
                <div className="swiss-company-row">
                  <h4>{primaryEdu.school}</h4>
                  <span className="swiss-period-accent">{primaryEdu.period}</span>
                </div>
                <p className="swiss-edu-deg">{primaryEdu.degree}</p>
                <p className="swiss-edu-focus">{primaryEdu.focus}</p>
              </div>
            )}

            <div className="swiss-honors-section">
              <div className="swiss-awards-table">
                {awardsHistory.map((aw) => (
                  <div className="swiss-award-row" key={`${aw.year}-${aw.title}`}>
                    <span className="aw-date">{aw.year}</span>
                    <div className="aw-name">
                      <strong>{aw.title}</strong>
                      <span>{aw.scope}</span>
                    </div>
                    <span className="aw-rect-tag">{aw.rank}</span>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
})

export default PopOutProfileCards
