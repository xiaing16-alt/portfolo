import { useEffect, useRef } from 'react'

export const HERO_REEL_SCENES = [
  {
    id: '01',
    code: 'LASER MAPPING',
    title: '江汉关跨年激光秀',
    src: '/assets/v2/jianghan-2026-01.jpg',
    accent: [236, 188, 104],
  },
  {
    id: '02',
    code: 'IMMERSIVE STAGE',
    title: '随州博物馆沉浸舞美',
    src: '/assets/v2/suizhou-01.jpg',
    accent: [226, 98, 88],
  },
  {
    id: '03',
    code: 'COMMERCIAL EVENT KV',
    title: '车谷造 × 黄鹤楼巡展',
    src: '/assets/v2/cheguzao-billboard.jpg',
    accent: [98, 178, 255],
  },
  {
    id: '04',
    code: 'URBAN LIGHT SHOW',
    title: '武汉长江灯光秀',
    src: '/assets/projects/lightshow-cover.jpg',
    accent: [92, 225, 230],
  },
]

// 大幅拉长单幕停留与交叉溶解时间，彻底消除快速切换闪烁与缩放跳帧
const SCENE_DURATION = 14.0
const FADE_DURATION = 3.8

export default function HeroVideoBackdrop({
  customVideoSrc = '',
  activeSceneIndex = 0,
  isLockedScene = false,
  onSceneChange,
}) {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    locked: isLockedScene,
    manualIdx: activeSceneIndex,
    reportedIdx: activeSceneIndex,
  })

  stateRef.current.locked = isLockedScene
  stateRef.current.manualIdx = activeSceneIndex

  useEffect(() => {
    if (customVideoSrc) return undefined

    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return undefined

    let disposed = false
    let rafId = 0

    // 记录每张底图解码完成后的柔和渐显进度 (0 -> 1)，杜绝首帧图片刚解码完成时突然亮起的“加载闪烁感”
    const imageFade = new Float32Array(HERO_REEL_SCENES.length)
    const images = HERO_REEL_SCENES.map((scene) => {
      const img = new Image()
      img.decoding = 'async'
      img.src = scene.src
      return img
    })

    const dust = Array.from({ length: 26 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 0.75 + (i % 3) * 0.45,
      vx: ((i % 5) - 2) * 0.0018,
      vy: -0.002 - (i % 4) * 0.0011,
      phase: i * 1.13,
    }))

    const resize = () => {
      const w = Math.min(1920, Math.max(1280, window.innerWidth || 1600))
      const h = Math.min(1080, Math.max(720, window.innerHeight || 900))
      canvas.width = w
      canvas.height = h
    }
    resize()
    window.addEventListener('resize', resize)

    const drawCoverImage = (idx, w, h, progress, alpha, panDir) => {
      const img = images[idx]
      if (!img || !img.complete || !img.naturalWidth) return
      const readyAlpha = alpha * imageFade[idx]
      if (readyAlpha <= 0.002) return

      ctx.save()
      ctx.globalAlpha = readyAlpha
      const iw = img.naturalWidth
      const ih = img.naturalHeight
      const smoothWave = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)))
      const zoom = 1.045 + smoothWave * 0.045
      const scale = Math.max(w / iw, h / ih) * zoom
      const dw = iw * scale
      const dh = ih * scale
      const panX = panDir * (smoothWave - 0.5) * 22
      const panY = (0.5 - smoothWave) * 10
      const dx = (w - dw) * 0.5 + panX
      const dy = (h - dh) * 0.5 + panY
      ctx.drawImage(img, dx, dy, dw, dh)
      ctx.restore()
    }

    const t0 = performance.now()
    let prevTime = t0

    const render = (now) => {
      if (disposed) return
      const elapsed = Math.max(0, (now - t0) / 1000)
      const dt = Math.max(0, Math.min(0.05, (now - prevTime) / 1000))
      prevTime = now

      // 已解码图片以 2.2 秒余弦缓入渐显，消除瞬间弹出的加载跳闪
      for (let i = 0; i < images.length; i++) {
        const img = images[i]
        if (img.complete && img.naturalWidth > 0 && imageFade[i] < 1) {
          imageFade[i] = Math.min(1, imageFade[i] + dt / 2.2)
        }
      }

      const w = canvas.width
      const h = canvas.height

      ctx.fillStyle = '#0e100f'
      ctx.fillRect(0, 0, w, h)

      const count = HERO_REEL_SCENES.length
      let curIdx = 0
      let localProg = 0
      let accent = HERO_REEL_SCENES[0].accent

      if (stateRef.current.locked) {
        curIdx = stateRef.current.manualIdx % count
        localProg = 0.5 + 0.5 * Math.sin(elapsed * 0.14)
        drawCoverImage(curIdx, w, h, localProg, 1, curIdx % 2 === 0 ? 1 : -1)
        accent = HERO_REEL_SCENES[curIdx].accent
      } else {
        const totalCycle = count * SCENE_DURATION
        const cycleTime = elapsed % totalCycle
        curIdx = Math.floor(cycleTime / SCENE_DURATION) % count
        const localT = cycleTime - curIdx * SCENE_DURATION
        localProg = localT / SCENE_DURATION

        if (curIdx !== stateRef.current.reportedIdx) {
          stateRef.current.reportedIdx = curIdx
          onSceneChange?.(curIdx)
        }

        if (localT < FADE_DURATION && elapsed >= FADE_DURATION) {
          const prevIdx = (curIdx - 1 + count) % count
          const mix = 0.5 - 0.5 * Math.cos(Math.PI * (localT / FADE_DURATION))
          // 上一幕保持在其终点进度 1.0 平滑淡出，杜绝进度跳回 0.8 造成的画面抽动
          drawCoverImage(prevIdx, w, h, 1.0, 1, prevIdx % 2 === 0 ? 1 : -1)
          drawCoverImage(curIdx, w, h, localProg, mix, curIdx % 2 === 0 ? 1 : -1)
          const pAcc = HERO_REEL_SCENES[prevIdx].accent
          const cAcc = HERO_REEL_SCENES[curIdx].accent
          accent = [
            Math.round(pAcc[0] + (cAcc[0] - pAcc[0]) * mix),
            Math.round(pAcc[1] + (cAcc[1] - pAcc[1]) * mix),
            Math.round(pAcc[2] + (cAcc[2] - pAcc[2]) * mix),
          ]
        } else {
          drawCoverImage(curIdx, w, h, localProg, 1, curIdx % 2 === 0 ? 1 : -1)
          accent = HERO_REEL_SCENES[curIdx].accent
        }
      }

      const leftGrad = ctx.createLinearGradient(0, 0, w, 0)
      leftGrad.addColorStop(0, 'rgba(14, 16, 15, 0.95)')
      leftGrad.addColorStop(0.5, 'rgba(14, 16, 15, 0.84)')
      leftGrad.addColorStop(1, 'rgba(14, 16, 15, 0.92)')
      ctx.fillStyle = leftGrad
      ctx.fillRect(0, 0, w, h)

      const vertGrad = ctx.createLinearGradient(0, 0, 0, h)
      vertGrad.addColorStop(0, 'rgba(14, 16, 15, 0.94)')
      vertGrad.addColorStop(0.45, 'rgba(14, 16, 15, 0.72)')
      vertGrad.addColorStop(0.84, 'rgba(14, 16, 15, 0.88)')
      vertGrad.addColorStop(1, 'rgba(14, 16, 15, 1)')
      ctx.fillStyle = vertGrad
      ctx.fillRect(0, 0, w, h)

      // 极低频静谧空间柔光游走（周期约 45 秒，绝不产生频闪感）
      const sweepX = w * (0.56 + 0.2 * Math.sin(elapsed * 0.12))
      const sweepY = h * (0.46 + 0.1 * Math.cos(elapsed * 0.09))
      const glow = ctx.createRadialGradient(sweepX, sweepY, 0, sweepX, sweepY, w * 0.44)
      glow.addColorStop(0, `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, 0.085)`)
      glow.addColorStop(0.55, `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, 0.025)`)
      glow.addColorStop(1, 'rgba(6, 8, 12, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)

      // 微尘呼吸频率降至极舒缓 (0.38 rad/s)，消除颗粒闪烁感
      for (const p of dust) {
        p.x = (p.x + p.vx * dt + 1) % 1
        p.y = (p.y + p.vy * dt + 1) % 1
        const calmBreath = 0.12 + 0.14 * (0.5 + 0.5 * Math.sin(elapsed * 0.38 + p.phase))
        ctx.fillStyle = `rgba(${accent[0]}, ${accent[1]}, ${accent[2]}, ${calmBreath.toFixed(3)})`
        ctx.beginPath()
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [customVideoSrc, onSceneChange])

  return (
    <div className="hero-video-stage" aria-hidden="true">
      {customVideoSrc ? (
        <video
          className="hero-video-element"
          src={customVideoSrc}
          autoPlay
          muted
          loop
          playsInline
        />
      ) : (
        <canvas ref={canvasRef} className="hero-video-canvas" />
      )}
      <div className="hero-optical-grid" />
    </div>
  )
}
