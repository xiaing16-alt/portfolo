import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { usePortfolioData } from '../cms/PortfolioDataContext'

/**
 * 可选背景音乐毛玻璃悬浮按钮
 * - 当当前打开的作品详情配置了专属 bgmUrl，或全局开启了 bgmEnabled + bgmUrl 时自动浮现
 * - 未配置任何背景音乐时返回 null，保持极简界面零多余元素
 * - 遵循 iOS Safari 音频自动播放策略：用户点击后解锁并平滑播放
 */
export default function BgmFloatingToggle({ ready = false }) {
  const { settings, activeProjectBgm } = usePortfolioData()
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)

  const effectiveUrl =
    activeProjectBgm?.url || (settings?.bgmEnabled ? settings.bgmUrl : '') || ''
  const effectiveTitle =
    activeProjectBgm?.title || settings?.bgmTitle || '背景音乐'

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!effectiveUrl) {
      audio.pause()
      setPlaying(false)
      return
    }
    if (playing) {
      audio.play().catch(() => {
        setPlaying(false)
      })
    }
  }, [effectiveUrl, playing])

  if (!effectiveUrl) return null

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    }
  }

  return (
    <>
      <audio ref={audioRef} src={effectiveUrl} loop preload="none" />
      <button
        type="button"
        className={`floating-theme-toggle floating-bgm-toggle ${ready ? 'is-ready' : ''} ${
          playing ? 'is-playing' : ''
        }`}
        onClick={togglePlay}
        aria-label={playing ? `暂停背景音乐：${effectiveTitle}` : `播放背景音乐：${effectiveTitle}`}
        title={playing ? `暂停：${effectiveTitle}` : `播放：${effectiveTitle}`}
      >
        {playing ? (
          <Volume2 size={15} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <VolumeX size={15} strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
    </>
  )
}
