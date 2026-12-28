import { useCallback, useEffect, useRef } from 'react'

/**
 * 纯透明无底（0 背景色框）+ 鼠标跟随 2.5D 立体视角转动的方格马赛克人像组件：
 * 1. 无任何底色矩形或外框，正交方格像素直接悬浮于 #0e100f 暗色空间中。
 * 2. 基于原图透明蒙版计算欧氏距离场浮雕膨胀深度图 Z(u,v) + 局部明暗起伏 + 头部/躯干解剖景深权重，
 *    配合预计算三维表面法线 (nx, ny)。
 * 3. 当鼠标在屏幕移动时：
 *    - 通过双步视差遮挡采样 (Parallax Relief Sampling) 动态偏移五官、发丝与肩部采样坐标并实时重新量化为方格像素，
 *      使头部与五官相对于耳后与肩部产生真实的立体转头视角变化；
 *    - 同步根据法线与光标方向实时计算侧逆光高光流转，并叠加柔和的 CSS 3D 透视旋转。
 */
export default function MosaicPortrait({
  src = '/assets/xia-wei.png',
  reducedMotion = false,
  cols = 92,
}) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const fieldRef = useRef(null)
  const pointerRef = useRef({
    targetX: 0,
    targetY: 0,
    curX: 0,
    curY: 0,
  })

  // 预计算 260x338 高精度明暗场、2.5D 浮雕深度图与表面法线场
  const buildReliefField = useCallback((img) => {
    const fw = 260
    const fh = 338
    const off = document.createElement('canvas')
    off.width = fw
    off.height = fh
    const octx = off.getContext('2d', { willReadFrequently: true })
    if (!octx) return null

    octx.clearRect(0, 0, fw, fh)
    // 四周预留安全透明边，保证视角左右上下偏转时人像边缘绝不被画布裁切
    const drawW = fw * 1.24
    const drawH = (drawW * img.naturalHeight) / img.naturalWidth
    const drawX = fw * 0.52 - drawW * 0.41
    const drawY = fh * 0.06 - drawH * 0.15
    octx.drawImage(img, drawX, drawY, drawW, drawH)

    const rgba = octx.getImageData(0, 0, fw, fh).data
    const total = fw * fh
    const opaque = new Uint8Array(total)
    const lum = new Float32Array(total)
    const dist = new Float32Array(total)

    const INF = 9999
    for (let i = 0; i < total; i++) {
      const p = i * 4
      const a = rgba[p + 3]
      if (a >= 115) {
        opaque[i] = 1
        const r = rgba[p] / 255
        const g = rgba[p + 1] / 255
        const b = rgba[p + 2] / 255
        const rawL = Math.min(1, Math.max(0, 0.42 * r + 0.46 * g + 0.12 * b))
        lum[i] = Math.pow(rawL, 0.56)
        dist[i] = INF
      } else {
        dist[i] = 0
      }
    }

    // 双遍 Chamfer 距离变换：自动将 2D 剪影膨胀为平滑立体的 3D 人体圆雕曲面
    for (let y = 0; y < fh; y++) {
      for (let x = 0; x < fw; x++) {
        const idx = y * fw + x
        if (!opaque[idx]) continue
        let d = dist[idx]
        if (x > 0) d = Math.min(d, dist[idx - 1] + 1)
        if (y > 0) d = Math.min(d, dist[idx - fw] + 1)
        if (x > 0 && y > 0) d = Math.min(d, dist[idx - fw - 1] + 1.414)
        if (x < fw - 1 && y > 0) d = Math.min(d, dist[idx - fw + 1] + 1.414)
        dist[idx] = d
      }
    }
    let maxDist = 1
    for (let y = fh - 1; y >= 0; y--) {
      for (let x = fw - 1; x >= 0; x--) {
        const idx = y * fw + x
        if (!opaque[idx]) continue
        let d = dist[idx]
        if (x < fw - 1) d = Math.min(d, dist[idx + 1] + 1)
        if (y < fh - 1) d = Math.min(d, dist[idx + fw] + 1)
        if (x < fw - 1 && y < fh - 1) d = Math.min(d, dist[idx + fw + 1] + 1.414)
        if (x > 0 && y < fh - 1) d = Math.min(d, dist[idx + fw - 1] + 1.414)
        dist[idx] = d
        if (d > maxDist) maxDist = d
      }
    }

    // 计算 9x9 局部均值对比得分 + 融合解剖头部前突权重的 3D 深度图 Z
    const score = new Float32Array(total)
    const depth = new Float32Array(total)

    for (let y = 0; y < fh; y++) {
      const nyNorm = y / fh
      // 头部与前胸区域景深更靠前，右侧后摆手臂景深靠后，转动时产生明显空间透视差
      for (let x = 0; x < fw; x++) {
        const idx = y * fw + x
        if (!opaque[idx]) continue
        const nxNorm = x / fw

        let sum = 0
        let cnt = 0
        for (let dy = -4; dy <= 4; dy += 2) {
          const yy = y + dy
          if (yy < 0 || yy >= fh) continue
          for (let dx = -4; dx <= 4; dx += 2) {
            const xx = x + dx
            if (xx < 0 || xx >= fw) continue
            const nIdx = yy * fw + xx
            if (opaque[nIdx]) {
              sum += lum[nIdx]
              cnt += 1
            }
          }
        }
        const mean = cnt > 0 ? sum / cnt : lum[idx]
        score[idx] = lum[idx] + 1.66 * (lum[idx] - mean)

        // 球面膨胀基础体积 + 面部中心高点凸起 + 亮部微浮雕
        const dome = Math.pow(Math.min(1, dist[idx] / (maxDist * 0.72)), 0.54)
        const faceDx = (nxNorm - 0.36) / 0.22
        const faceDy = (nyNorm - 0.28) / 0.22
        const faceBump = Math.exp(-(faceDx * faceDx + faceDy * faceDy)) * 0.42
        const armRecede = nxNorm > 0.68 && nyNorm > 0.52 ? -0.22 : 0
        depth[idx] = Math.max(0, Math.min(1.25, dome * 0.72 + faceBump + lum[idx] * 0.2 + armRecede))
      }
    }

    // 计算平滑表面法线用于鼠标方向动态受光
    const normX = new Float32Array(total)
    const normY = new Float32Array(total)
    for (let y = 1; y < fh - 1; y++) {
      for (let x = 1; x < fw - 1; x++) {
        const idx = y * fw + x
        if (!opaque[idx]) continue
        const dzx = (depth[idx + 1] - depth[idx - 1]) * 2.4
        const dzy = (depth[idx + fw] - depth[idx - fw]) * 2.4
        normX[idx] = -dzx
        normY[idx] = -dzy
      }
    }

    return { fw, fh, opaque, score, depth, normX, normY }
  }, [])

  // 全局监听鼠标移动：在屏幕任意位置移动光标，人物都会自然跟随视角偏转
  useEffect(() => {
    if (reducedMotion) return undefined

    const onMove = (e) => {
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      // 归一化至 [-1, +1]
      const nx = Math.max(-1, Math.min(1, (e.clientX / vw - 0.5) * 2))
      const ny = Math.max(-1, Math.min(1, (e.clientY / vh - 0.5) * 2))
      pointerRef.current.targetX = nx
      pointerRef.current.targetY = ny
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [reducedMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let disposed = false
    let rafId = 0

    // 固定整数倍高清内部分辨率 (92 * 14 = 1288)，放大至 2.2x 全屏特写时每一枚方格依然锐利无锯齿
    const internalW = 1288
    const internalH = 1674
    canvas.width = internalW
    canvas.height = internalH

    const img = new Image()
    img.decoding = 'async'
    img.src = src
    img.onload = () => {
      if (disposed) return
      fieldRef.current = buildReliefField(img)
    }

    const t0 = performance.now()

    const render = (now) => {
      if (disposed) return
      const p = pointerRef.current
      p.curX += (p.targetX - p.curX) * 0.085
      p.curY += (p.targetY - p.curY) * 0.085

      // 叠加克制顺滑的整体 3D 空间透视朝向跟随（兼容 2.2x 巨幅特写与左栏半身双尺度）
      if (wrapRef.current && !reducedMotion) {
        const rotY = (p.curX * 5.8).toFixed(2)
        const rotX = (-p.curY * 3.8).toFixed(2)
        const shiftX = (p.curX * 10).toFixed(1)
        const shiftY = (p.curY * 6.5).toFixed(1)
        wrapRef.current.style.transform = `perspective(1200px) translate3d(${shiftX}px, ${shiftY}px, 0) rotateY(${rotY}deg) rotateX(${rotX}deg)`
      }

      // 100% 纯透明清空画布 —— 无任何背景底板！
      ctx.clearRect(0, 0, internalW, internalH)

      const f = fieldRef.current
      if (f) {
        const { fw, fh, opaque, score, depth, normX, normY } = f
        const cell = internalW / cols
        const rows = Math.ceil(internalH / cell)

        const elapsed = (now - t0) / 1000
        const quantT = reducedMotion ? 0 : Math.floor(elapsed * 9) / 9

        // 视差偏转幅度：五官等高深度部位相对后脑与肩部产生明显的立体转动位移
        const parallaxX = reducedMotion ? 0 : p.curX * 0.068
        const parallaxY = reducedMotion ? 0 : p.curY * 0.044

        for (let gy = 0; gy < rows; gy++) {
          const v = (gy + 0.5) / rows
          if (v < 0 || v >= 1) continue
          const py = Math.floor(gy * cell)
          const ch = Math.max(1, Math.floor((gy + 1) * cell) - py)

          for (let gx = 0; gx < cols; gx++) {
            const u = (gx + 0.5) / cols

            // 双步视差遮挡采样 (2-step Relief Raycast)
            const sx0 = Math.min(fw - 1, Math.max(0, Math.round(u * (fw - 1))))
            const sy0 = Math.min(fh - 1, Math.max(0, Math.round(v * (fh - 1))))
            const z0 = depth[sy0 * fw + sx0]

            const u1 = u - parallaxX * z0
            const v1 = v - parallaxY * z0
            const sx1 = Math.min(fw - 1, Math.max(0, Math.round(u1 * (fw - 1))))
            const sy1 = Math.min(fh - 1, Math.max(0, Math.round(v1 * (fh - 1))))
            const z1 = depth[sy1 * fw + sx1]

            const u2 = u - parallaxX * ((z0 + z1) * 0.55)
            const v2 = v - parallaxY * ((z0 + z1) * 0.55)
            const sx = Math.round(u2 * (fw - 1))
            const sy = Math.round(v2 * (fh - 1))

            if (sx < 0 || sx >= fw || sy < 0 || sy >= fh) continue
            const sIdx = sy * fw + sx
            if (!opaque[sIdx]) continue

            // 动态法线受光 + 极克制的边缘定格微闪烁
            const dynamicLight = reducedMotion
              ? 0
              : (p.curX * normX[sIdx] + p.curY * normY[sIdx]) * 0.14
            const phase = ((gx * 31 + gy * 57) % 23) / 23
            const shimmer = reducedMotion
              ? 0
              : Math.sin(quantT * 2.8 + phase * Math.PI * 2) * 0.015

            const s = score[sIdx] + dynamicLight + shimmer

            // 底部柔和像素消融过渡（消除腰部横切生硬边界，与 #0e100f 暗场自然融为一体）
            let alpha = 1
            if (v > 0.84) {
              const fadeT = Math.max(0, Math.min(1, (1 - v) / 0.16))
              const ditherSeed = ((gx * 73 + gy * 137) % 29) / 29
              if (fadeT * 1.18 < ditherSeed * 0.62) continue
              alpha = Math.min(1, fadeT * 1.15)
            }

            // 六阶细腻雕塑感明暗像素色阶（放大至全屏时依然精致立体，无底框生硬感）
            if (s >= 0.45) {
              ctx.fillStyle = '#F6F4E8' // 暖奶油高光块
            } else if (s >= 0.34) {
              ctx.fillStyle = '#C6CCC7' // 浅银灰高光过渡
            } else if (s >= 0.25) {
              ctx.fillStyle = '#87908B' // 中灰受光转折面
            } else if (s >= 0.17) {
              ctx.fillStyle = '#525A55' // 冷岩灰中暗部
            } else if (s >= 0.1) {
              ctx.fillStyle = '#2E3431' // 深炭灰外套体积面
            } else {
              ctx.fillStyle = '#1C211F' // 暗部轮廓边缘（柔和融入 #0e100f 底幕）
            }

            ctx.globalAlpha = alpha
            const px = Math.floor(gx * cell)
            const cw = Math.max(1, Math.floor((gx + 1) * cell) - px)
            ctx.fillRect(px, py, cw, ch)
          }
        }
        ctx.globalAlpha = 1
      }

      rafId = window.requestAnimationFrame(render)
    }

    rafId = window.requestAnimationFrame(render)

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
    }
  }, [buildReliefField, cols, reducedMotion, src])

  return (
    <div ref={wrapRef} className="mosaic-float-stage">
      <canvas ref={canvasRef} className="mosaic-transparent-canvas" />
    </div>
  )
}
