/* ==========================================================================
   LIGHT FIELD · 光场 —— 作品集背景动态短片（极简渐变版 · WebGL2 实时渲染）

   画面语言：深空墨蓝 → 屏幕底部一道弧形「大气层边缘」辉光，伴随胶片颗粒与微尘。
   不使用粒子造型，仅以多层渐变构成；40 秒无缝循环，四个关键帧之间缓慢呼吸过渡：

     01  NIGHT     夜幕   —— 地平线压低、辉光微弱，几近全暗
     02  DAWN      破晓   —— 弧线上升，左侧出现淡薄的晨光（极轻的青绿倾向）
     03  ORBIT     环轨   —— 曲率略增，光源缓移至右侧
     04  AFTERGLOW 余晖   —— 辉光回落，回到夜幕

   - 关键帧参数以闭环 Catmull-Rom 插值，运动连续、无停顿
   - 所有随时间变化的函数周期均为 40s 的整数分之一，导出视频首尾无缝
   - 支持墨黑 / 奶油双主题
   ========================================================================== */

export const FILM_DURATION = 40
export const FILM_CHAPTERS = [
  { id: 'night', no: '01', en: 'NIGHT', cn: '夜幕' },
  { id: 'dawn', no: '02', en: 'DAWN', cn: '破晓' },
  { id: 'orbit', no: '03', en: 'ORBIT', cn: '环轨' },
  { id: 'afterglow', no: '04', en: 'AFTERGLOW', cn: '余晖' },
]

const SEG = FILM_DURATION / FILM_CHAPTERS.length
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/*
 * 关键帧参数
 *  h      地平线（弧顶）距屏幕底部的高度（占屏高比例）
 *  curve  弧线曲率（越大越弯）
 *  glow   大气辉光强度
 *  sunX   光源沿弧线的横向位置（0~1）
 *  sun    光源强度
 *  tint   青绿倾向（0 = 钢蓝，1 = 偏网站强调色）
 */
const KEYS = [
  { h: 0.1, curve: 0.34, glow: 0.62, sunX: 0.5, sun: 0.2, tint: 0.0 },
  { h: 0.2, curve: 0.3, glow: 1.0, sunX: 0.36, sun: 0.55, tint: 0.35 },
  { h: 0.15, curve: 0.44, glow: 0.82, sunX: 0.66, sun: 0.4, tint: 0.15 },
  { h: 0.11, curve: 0.38, glow: 0.62, sunX: 0.56, sun: 0.26, tint: 0.25 },
]

export function filmTimeline(t) {
  const tt = ((t % FILM_DURATION) + FILM_DURATION) % FILM_DURATION
  const a = Math.min(FILM_CHAPTERS.length - 1, Math.floor(tt / SEG))
  const b = (a + 1) % FILM_CHAPTERS.length
  const mix = (tt - a * SEG) / SEG
  return { tt, a, b, mix }
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t
  const t3 = t2 * t
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
}

function keyframeAt(tt) {
  const n = KEYS.length
  const { a, mix } = filmTimeline(tt)
  // 以关键帧为锚点、段内平滑缓动，避免匀速感
  const e = mix * mix * (3 - 2 * mix)
  const k0 = KEYS[(a - 1 + n) % n]
  const k1 = KEYS[a]
  const k2 = KEYS[(a + 1) % n]
  const k3 = KEYS[(a + 2) % n]
  const out = {}
  for (const key of Object.keys(k1)) out[key] = catmull(k0[key], k1[key], k2[key], k3[key], e)
  return out
}

/* -------------------------------------------------------------------------- */
/* 着色器                                                                       */
/* -------------------------------------------------------------------------- */
const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;      // 0..40 循环时间
uniform float uTheme;     // 0 墨黑 / 1 奶油
uniform float uGain;      // 整体强度（段落亮度 × 开场淡入）
uniform float uH;
uniform float uCurve;
uniform float uGlow;
uniform float uSunX;
uniform float uSun;
uniform float uTint;
uniform vec2 uPointer;
uniform float uGrain;
out vec4 outColor;

const float W0 = 0.15707963; // 2π / 40s

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float asp = uRes.x / uRes.y;

  // 以屏高为单位的坐标，x 居中
  vec2 p = vec2((uv.x - 0.5) * asp, uv.y);
  p += uPointer * vec2(0.012, 0.008);

  // 巨大圆弧：圆心位于屏幕下方很远处
  float R = 1.0 / max(uCurve, 0.05) * asp * 0.5 + 0.6;
  vec2 c = vec2(0.0, uH - R);
  float d = length(p - c) - R;      // >0 在大气之上（天空），<0 在弧面之下

  // 光源：沿弧线横移的柔和亮区
  float sx = (uSunX - 0.5) * asp;
  float sunMask = exp(-pow((p.x - sx) / (0.55 * asp), 2.0));

  // 缓慢漂移的大气纹理
  float drift = uTime * W0;
  vec2 np = vec2(p.x * 1.6 + sin(drift) * 0.35, d * 5.0 + cos(drift) * 0.25);
  float haze = fbm(np * 1.4);

  // ---------- 墨黑主题 ----------
  vec3 skyTop = vec3(0.020, 0.025, 0.034);
  vec3 skyLow = vec3(0.036, 0.048, 0.064);
  vec3 steel = vec3(0.43, 0.56, 0.66);
  vec3 mint = vec3(0.36, 0.66, 0.62);
  vec3 glowCol = mix(steel, mint, uTint);
  vec3 rimCol = mix(vec3(0.66, 0.76, 0.82), vec3(0.62, 0.84, 0.78), uTint);

  float sky = smoothstep(0.0, 1.0, uv.y);
  vec3 col = mix(skyLow, skyTop, sky);

  float g = uGlow * uGain;
  float above = max(d, 0.0);
  float below = max(-d, 0.0);
  // 天空中的大气散射：宽、柔、随光源增强
  float scatter = exp(-above / 0.16) * (0.32 + 0.68 * sunMask * (0.6 + uSun));
  float scatterWide = exp(-above / 0.42) * 0.22;
  // 弧线边缘的细亮线（极克制）
  float rim = exp(-abs(d) / 0.016) * (0.25 + 0.75 * sunMask) * (0.35 + uSun);
  // 弧面之下：被照亮的云海，越往下越沉
  float surface = smoothstep(-0.01, 0.07, below) * exp(-below / 0.24);
  float surfaceLit = surface * (0.55 + 0.45 * sunMask) * (0.82 + 0.36 * haze);

  vec3 dark = col;
  dark += glowCol * (scatter * 0.18 + scatterWide * 0.06) * g;
  dark += glowCol * surfaceLit * 0.34 * g;
  dark += rimCol * rim * 0.16 * g;
  // 光源处的一缕暖意（几乎察觉不到）
  dark += vec3(0.20, 0.13, 0.08) * exp(-above / 0.05) * sunMask * uSun * 0.05 * g;

  // ---------- 奶油主题：晨雾般的低对比 ----------
  vec3 paperTop = vec3(0.957, 0.937, 0.902);
  vec3 paperLow = vec3(0.936, 0.914, 0.874);
  vec3 cream = mix(paperLow, paperTop, sky);
  vec3 mist = mix(vec3(0.60, 0.66, 0.68), vec3(0.50, 0.66, 0.60), uTint);
  float mistAmt = (scatter * 0.08 + scatterWide * 0.03 + surfaceLit * 0.14) * g;
  cream = mix(cream, mist, clamp(mistAmt, 0.0, 1.0));
  cream += vec3(1.0, 0.98, 0.94) * rim * 0.03 * g;

  vec3 outc = mix(dark, cream, uTheme);

  // 暗角
  float vig = smoothstep(1.35, 0.25, length((uv - vec2(0.5, 0.45)) * vec2(asp * 0.7, 1.0)));
  outc *= mix(mix(0.72, 0.94, uTheme), 1.0, vig);

  // 微尘：极稀疏、极暗的星点，缓慢明灭
  vec2 cell = floor(frag / 3.0);
  float star = step(0.9993, hash12(cell));
  float tw = 0.5 + 0.5 * sin(uTime * W0 * (2.0 + floor(hash12(cell + 7.0) * 4.0)) + hash12(cell + 3.0) * 6.283);
  outc += mix(vec3(0.55, 0.62, 0.68) * 0.22, vec3(-0.06), uTheme) * star * tw * smoothstep(0.08, 0.5, uv.y) * uGain;

  // 胶片颗粒（24 帧跳动），亮部更明显
  float frame = floor(uTime * 24.0);
  float n = hash12(frag + vec2(frame * 37.0, frame * 91.0)) + hash12(frag * 1.37 + frame * 13.0) - 1.0;
  float lum = dot(outc, vec3(0.299, 0.587, 0.114));
  float grainAmt = mix(0.018 + lum * 0.09, 0.03, uTheme) * uGrain;
  outc += n * grainAmt;

  outColor = vec4(clamp(outc, 0.0, 1.0), 1.0);
}
`

function compile(gl, type, src) {
  const sh = gl.createShader(type)
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh)
    gl.deleteShader(sh)
    throw new Error(`LightField shader 编译失败：${log}`)
  }
  return sh
}

function link(gl) {
  const prog = gl.createProgram()
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS))
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(`LightField program 链接失败：${gl.getProgramInfoLog(prog)}`)
  }
  const uniforms = {}
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(prog, i)
    uniforms[info.name] = gl.getUniformLocation(prog, info.name)
  }
  return { prog, uniforms }
}

/* -------------------------------------------------------------------------- */
/* 主入口（API 与旧版保持一致）                                                 */
/* -------------------------------------------------------------------------- */
export function createLightFieldFilm(canvas, options = {}) {
  const opts = {
    theme: 'dark',
    intensity: 1,
    dprCap: 1.25,
    autoplay: true,
    startTime: 0,
    intro: true,
    grain: 1,
    preserveDrawingBuffer: false,
    onFrame: null,
    ...options,
  }

  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    preserveDrawingBuffer: opts.preserveDrawingBuffer,
  })
  if (!gl) return null

  let program
  try {
    program = link(gl)
  } catch (err) {
    console.warn(err)
    return null
  }
  const vao = gl.createVertexArray()

  const state = {
    time: opts.startTime,
    playing: false,
    rafId: 0,
    last: 0,
    width: 1,
    height: 1,
    theme: opts.theme === 'cream' ? 1 : 0,
    themeTarget: opts.theme === 'cream' ? 1 : 0,
    intensity: opts.intensity,
    targetIntensity: opts.intensity,
    pointer: [0, 0],
    pointerSmooth: [0, 0],
    scrollVel: 0,
    scrollVelSmooth: 0,
    timeScale: 1,
    intro: opts.intro ? 0 : 1,
    destroyed: false,
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, opts.dprCap)
    const w = Math.max(1, Math.round((rect.width || canvas.clientWidth || 1) * dpr))
    const h = Math.max(1, Math.round((rect.height || canvas.clientHeight || 1) * dpr))
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w
      canvas.height = h
    }
    state.width = w
    state.height = h
  }

  function draw(t) {
    const tl = filmTimeline(t)
    const k = keyframeAt(tl.tt)
    const introE = state.intro * state.intro * (3 - 2 * state.intro)
    const u = program.uniforms

    gl.viewport(0, 0, state.width, state.height)
    gl.useProgram(program.prog)
    gl.bindVertexArray(vao)
    gl.uniform2f(u.uRes, state.width, state.height)
    gl.uniform1f(u.uTime, tl.tt)
    gl.uniform1f(u.uTheme, state.theme)
    gl.uniform1f(u.uGain, state.intensity * introE)
    // 开场：地平线自屏幕下方缓缓升起
    gl.uniform1f(u.uH, k.h - (1 - introE) * 0.12)
    gl.uniform1f(u.uCurve, k.curve)
    gl.uniform1f(u.uGlow, k.glow)
    gl.uniform1f(u.uSunX, k.sunX)
    gl.uniform1f(u.uSun, k.sun)
    gl.uniform1f(u.uTint, k.tint)
    gl.uniform2f(u.uPointer, state.pointerSmooth[0], -state.pointerSmooth[1])
    gl.uniform1f(u.uGrain, opts.grain)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindVertexArray(null)

    if (opts.onFrame) {
      opts.onFrame({ time: tl.tt, chapter: tl.mix < 0.5 ? tl.a : tl.b, mix: tl.mix, from: tl.a, to: tl.b })
    }
  }

  function step(now) {
    if (state.destroyed || !state.playing) return
    const dt = state.last ? Math.min(0.1, (now - state.last) / 1000) : 0.016
    state.last = now

    const k = 1 - Math.exp(-dt * 1.6)
    state.pointerSmooth[0] += (state.pointer[0] - state.pointerSmooth[0]) * k
    state.pointerSmooth[1] += (state.pointer[1] - state.pointerSmooth[1]) * k
    state.scrollVelSmooth += (state.scrollVel - state.scrollVelSmooth) * (1 - Math.exp(-dt * 3))
    state.scrollVel *= Math.exp(-dt * 2)
    state.intensity += (state.targetIntensity - state.intensity) * (1 - Math.exp(-dt * 1.8))
    state.theme += (state.themeTarget - state.theme) * (1 - Math.exp(-dt * 5))
    if (Math.abs(state.themeTarget - state.theme) < 0.002) state.theme = state.themeTarget
    if (state.intro < 1) state.intro = Math.min(1, state.intro + dt / 3.2)

    // 滚动时短片略微加速（最多 1.6 倍），保持克制
    const speed = state.timeScale * (1 + Math.min(0.6, Math.abs(state.scrollVelSmooth) * 0.6))
    state.time += dt * speed

    draw(state.time)
    state.rafId = window.requestAnimationFrame(step)
  }

  const ro =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          resize()
          if (!state.playing) draw(state.time)
        })
      : null
  if (ro) ro.observe(canvas)
  else window.addEventListener('resize', resize)

  const onLost = (e) => {
    e.preventDefault()
    state.playing = false
    window.cancelAnimationFrame(state.rafId)
  }
  canvas.addEventListener('webglcontextlost', onLost)

  resize()

  const api = {
    play() {
      if (state.playing || state.destroyed) return
      state.playing = true
      state.last = 0
      state.rafId = window.requestAnimationFrame(step)
    },
    pause() {
      state.playing = false
      window.cancelAnimationFrame(state.rafId)
    },
    get playing() {
      return state.playing
    },
    renderAt(t, { intro = 1 } = {}) {
      resize()
      state.intro = intro
      state.intensity = state.targetIntensity
      state.theme = state.themeTarget
      state.time = t
      draw(t)
    },
    seek(t) {
      state.time = t
      if (!state.playing) draw(t)
    },
    getTime() {
      return state.time
    },
    setTheme(theme, immediate = false) {
      state.themeTarget = theme === 'cream' ? 1 : 0
      if (immediate || !state.playing) {
        state.theme = state.themeTarget
        if (!state.playing) draw(state.time)
      }
    },
    setIntensity(v, immediate = false) {
      state.targetIntensity = clamp(v, 0, 1.5)
      if (immediate) state.intensity = state.targetIntensity
    },
    setPointer(x, y) {
      state.pointer[0] = clamp(x, -1, 1)
      state.pointer[1] = clamp(y, -1, 1)
    },
    setScrollVelocity(v) {
      if (Math.abs(v) > Math.abs(state.scrollVel)) state.scrollVel = clamp(v, -1.5, 1.5)
    },
    setTimeScale(v) {
      state.timeScale = v
    },
    resize,
    destroy() {
      state.destroyed = true
      state.playing = false
      window.cancelAnimationFrame(state.rafId)
      if (ro) ro.disconnect()
      else window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(program.prog)
    },
  }

  if (opts.autoplay) api.play()
  else draw(state.time)
  return api
}
