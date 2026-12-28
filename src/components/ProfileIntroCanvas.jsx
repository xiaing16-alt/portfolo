import { useState } from 'react'
import { profile } from '../data/portfolioData'

const profileRows = [
  { prefix: '夏炜', main: 'XIA WEI', right: '2022-2026' },
  { prefix: '04+', main: '实战设计经验', right: '贵州·遵义' },
  { prefix: '11', main: '完整项目档案', right: '' },
  { prefix: '02', main: '国家级竞赛奖', right: '2021-2022' },
]

export default function ProfileIntroCanvas() {
  const [copiedKey, setCopiedKey] = useState(null)

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(null), 1600)
    } catch {
      // 忽略剪贴板受限环境
    }
  }

  return (
    <div className="raw-silhouette-hud">
      {/* 左侧浅灰胶片留白区：极简几何字标（对应参考图2左侧 SA） */}
      <span className="raw-left-monogram" aria-hidden="true">
        XW
      </span>

      {/* 无边框、无底色、直接印于黑色剪影胸膛上的克制微距排版（1:1 对应参考图2布局） */}
      <div className="raw-spec-cluster">
        <div className="raw-spec-header">
          <div className="raw-spec-domains">
            <span>文旅视觉</span>
            <span>展览展示</span>
            <span>活动创意</span>
          </div>
          <span className="raw-spec-stamp">01/2000</span>
        </div>

        <div className="raw-spec-table" role="list" aria-label="个人简介核心信息">
          {profileRows.map((row) => (
            <div className="raw-spec-row" role="listitem" key={row.main}>
              <span className="raw-col-num">{row.prefix}</span>
              <span className="raw-col-title">{row.main}</span>
              <span className="raw-col-meta">{row.right}</span>
            </div>
          ))}

          <div className="raw-spec-row" role="listitem">
            <span className="raw-col-num">TEL</span>
            <button
              type="button"
              className="raw-col-link"
              onClick={() => handleCopy('phone', profile.phoneRaw)}
              title="点击复制电话号码"
            >
              {copiedKey === 'phone' ? 'COPIED ✓' : profile.phone}
            </button>
            <span className="raw-col-meta" />
          </div>

          <div className="raw-spec-row" role="listitem">
            <span className="raw-col-num">MAIL</span>
            <button
              type="button"
              className="raw-col-link"
              onClick={() => handleCopy('email', profile.email)}
              title="点击复制邮箱地址"
            >
              {copiedKey === 'email' ? 'COPIED ✓' : profile.email}
            </button>
            <span className="raw-col-meta" />
          </div>
        </div>
      </div>
    </div>
  )
}
