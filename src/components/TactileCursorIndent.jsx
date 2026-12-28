import { useEffect, useRef } from 'react'

const VS_QUAD = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`

/* ==========================================================================
   Simulation Pass：Ping-Pong RGBA16F 双时间尺度各向同性热扩散高度场
   - R 通道 (h)：圆润平底硅胶指腹压垫（快速回弹，时刻紧随指尖保持饱满杯口）
   - B 通道 (w)：全宽丝绸尾调记忆层（每帧 4 轮 9 点高斯扩散，尾调随时间自然扩宽、雾化消散）
   ========================================================================== */
const FS_SIM = `#version 300 es
precision highp float;

uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform float uAspect;
uniform int uMode;          // 0 = 笔触压入 + 首轮扩散衰减，1 = 纯各向同性高斯羽化扩散
uniform float uDecayH;
uniform float uDecayW;
uniform vec2 uP0;           // 上一帧平滑位置 (UV 0..1)
uniform vec2 uPCtrl;        // 二阶贝塞尔切线控制点 (UV 0..1)
uniform vec2 uP1;           // 当前帧平滑指尖位置 (UV 0..1)
uniform float uRadius;      // 屏高归一化指腹半径
uniform float uWakeDepth;   // 连续滑动尾迹深度
uniform float uHeadDepth;   // 指腹前端压垫深度

out vec4 outState;

/* C1 平滑单向接触压入：x <= 0 时严格恒等于 0（零全局底色漂移），x > 0 时柔顺渐近目标深度不堆叠 */
float softRamp(float x) {
  if (x <= 0.0) return 0.0;
  return (x * x) / (x + 0.03);
}

/* 圆润平底硅胶软垫核：中心柔和舒展 (u < 0.26)，外围宽幅 C2 五次多项式倒角 (0.26..1.48) */
float padStamp(float u) {
  if (u >= 1.48) return 0.0;
  float t = clamp((1.48 - u) / (1.48 - 0.26), 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

/* 宽幅丝绸尾槽钟形核 */
float wakeBell(float u) {
  if (u >= 1.52) return 0.0;
  float t = clamp(1.0 - u / 1.52, 0.0, 1.0);
  float s = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  return exp(-u * u * 0.68) * s;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdQuadBezierApprox(vec2 p, vec2 p0, vec2 pc, vec2 p1) {
  float d = 1e6;
  vec2 prev = p0;
  const int STEPS = 5;
  for (int i = 1; i <= STEPS; i++) {
    float t = float(i) / float(STEPS);
    float it = 1.0 - t;
    vec2 cur = it * it * p0 + 2.0 * it * t * pc + t * t * p1;
    d = min(d, sdSegment(p, prev, cur));
    prev = cur;
  }
  return d;
}

void main() {
  vec2 uv = gl_FragCoord.xy * uTexel;

  /* 9 点各向同性高斯-拉普拉斯核（任意角度滑动均完美圆润，无十字方向伪影） */
  vec4 c  = texture(uPrev, uv);
  vec4 n  = texture(uPrev, uv + vec2(0.0, uTexel.y));
  vec4 s  = texture(uPrev, uv - vec2(0.0, uTexel.y));
  vec4 e  = texture(uPrev, uv + vec2(uTexel.x, 0.0));
  vec4 w  = texture(uPrev, uv - vec2(uTexel.x, 0.0));
  vec4 ne = texture(uPrev, uv + uTexel);
  vec4 nw = texture(uPrev, uv + vec2(-uTexel.x, uTexel.y));
  vec4 se = texture(uPrev, uv + vec2(uTexel.x, -uTexel.y));
  vec4 sw = texture(uPrev, uv - uTexel);

  vec4 avg9 = (n + s + e + w) * 0.15 + (ne + nw + se + sw) * 0.05 + c * 0.20;
  float lapH = avg9.r - c.r;
  float lapW = avg9.b - c.b;

  if (uMode == 1) {
    /* 纯高斯羽化扩散子步：令尾调越往后越宽柔雾化，彻底消除硬边与竹节水波纹 */
    float hSmooth = c.r + lapH * 0.36;
    float wSmooth = c.b + lapW * 0.65;
    outState = vec4(hSmooth, 0.0, wSmooth, 1.0);
    return;
  }

  float hNext = (c.r + lapH * 0.36) * uDecayH;
  float wNext = (c.b + lapW * 0.65) * uDecayW;

  if (uHeadDepth > 0.0004 || uWakeDepth > 0.0004) {
    vec2 p  = vec2(uv.x * uAspect, uv.y);
    vec2 q0 = vec2(uP0.x * uAspect, uP0.y);
    vec2 qc = vec2(uPCtrl.x * uAspect, uPCtrl.y);
    vec2 q1 = vec2(uP1.x * uAspect, uP1.y);

    /* 1. 全宽二阶贝塞尔丝绸尾槽（与指腹同宽，拒绝细棍/蝌蚪感，末端经多轮扩散雾化消散） */
    float dStroke = sdQuadBezierApprox(p, q0, qc, q1);
    float wakeTarget = uWakeDepth * wakeBell(dStroke / max(uRadius * 1.02, 0.001));
    float curWake = max(0.0, -wNext);
    curWake += softRamp(wakeTarget - curWake) * 0.80;
    wNext = -curWake;

    /* 2. 前端圆润硅胶软垫压痕（沿末段子步微线段平滑压入，高速移动亦零离散环纹） */
    vec2 qHead0 = mix(q0, q1, 0.35);
    float dHead = sdSegment(p, qHead0, q1);
    float cupTarget = uHeadDepth * padStamp(dHead / max(uRadius, 0.001));
    float curCup = max(0.0, -hNext);
    curCup += softRamp(cupTarget - curCup) * 0.90;
    hNext = -curCup;
  }

  outState = vec4(hNext, 0.0, wNext, 1.0);
}
`

/* ==========================================================================
   Display Pass：保零 C∞ 平滑高度并集 + 平均曲率凹缘遮蔽 + 运动自适应柔光箱浮雕
   ========================================================================== */
const FS_DISPLAY = `#version 300 es
precision highp float;

uniform sampler2D uField;
uniform vec2 uRes;
uniform vec2 uSimTexel;
uniform vec2 uMoveDir; // 平滑单位运动方向 (aspect 空间)
uniform float uTheme;  // 0 = dark, 1 = cream
uniform float uAcid;   // 1 when over #63ff54 finale top

out vec4 outColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

/* 保零 C∞ 平滑并集：a=0 或 b=0 时精确恒等于另一项，交界处无限阶可导零折痕 */
float smoothMax0(float a, float b) {
  return 0.5 * (a + b + sqrt((a - b) * (a - b) + 0.14 * a * b));
}

float sampleHeight(vec2 uv) {
  vec4 s = texture(uField, uv);
  float hPos = max(0.0, -s.r);
  float wPos = max(0.0, -s.b) * 0.52;
  return -smoothMax0(hPos, wPos);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;

  vec4 raw = texture(uField, uv);
  float hVal = max(0.0, -raw.r);
  float wVal = max(0.0, -raw.b);
  float hC = -smoothMax0(hVal, wVal * 0.52);

  /* 双尺度宽幅柔光箱梯度 + 二阶平均曲率 (Laplacian) */
  vec2 s1 = uSimTexel * 1.6;
  vec2 s2 = uSimTexel * 4.4;

  float hE1 = sampleHeight(uv + vec2(s1.x, 0.0));
  float hW1 = sampleHeight(uv - vec2(s1.x, 0.0));
  float hN1 = sampleHeight(uv + vec2(0.0, s1.y));
  float hS1 = sampleHeight(uv - vec2(0.0, s1.y));

  float hE2 = sampleHeight(uv + vec2(s2.x, 0.0));
  float hW2 = sampleHeight(uv - vec2(s2.x, 0.0));
  float hN2 = sampleHeight(uv + vec2(0.0, s2.y));
  float hS2 = sampleHeight(uv - vec2(0.0, s2.y));

  vec2 g1 = vec2(hE1 - hW1, hN1 - hS1) * 0.5;
  vec2 g2 = vec2(hE2 - hW2, hN2 - hS2) * 0.18;
  vec2 grad = mix(g1, g2, 0.55) * 5.2;

  float mag = abs(hC) * 0.4 + length(grad);
  if (mag < 0.0003) {
    outColor = vec4(0.0);
    return;
  }

  /* 平均曲率：克制勾勒微凹内缘与半月受光弧，保持极简呼吸感不抢视觉主体 */
  float lap = ((hE2 + hW2 + hN2 + hS2) * 0.25 - hC) * 6.8;

  vec3 n = normalize(vec3(-grad.x, -grad.y, 1.0));
  vec3 lightDir = normalize(vec3(uMoveDir.x * 0.76 - 0.22, uMoveDir.y * 0.76 + 0.26, 0.64));
  float deltaL = dot(n, lightDir) - lightDir.z;

  float lightBoost = mix(0.72, 1.05, max(uTheme, uAcid * 0.8));
  float pillowGlow = (hVal * 0.032 + wVal * 0.018) * mix(1.0, 0.45, uTheme);

  float rimShadow = max(0.0, -deltaL) * 0.24 + max(0.0, lap) * 0.13 + wVal * 0.016;
  float meniscusHi = (max(0.0, deltaL) * 0.28 + max(0.0, -lap) * 0.16) * lightBoost + pillowGlow;

  float sh = clamp(rimShadow / (1.0 + rimShadow * 2.4), 0.0, 0.095);
  float hi = clamp(meniscusHi / (1.0 + meniscusHi * 2.2), 0.0, 0.15);

  /* 微弱防色带抖动，确保低对比尾调过渡细腻无断层 */
  float dither = (hash12(gl_FragCoord.xy) - 0.5) * (0.8 / 255.0) * smoothstep(0.0, 0.015, mag);
  hi = clamp(hi + max(0.0, dither), 0.0, 0.16);
  sh = clamp(sh + max(0.0, -dither), 0.0, 0.10);

  float outA = sh + hi - sh * hi;
  vec3 hiCol = mix(vec3(0.96, 0.97, 0.98), vec3(1.0, 0.996, 0.99), max(uTheme, uAcid));
  outColor = vec4(hiCol * hi, outA);
}
`

function compileShader(gl, type, source) {
  const sh = gl.createShader(type)
  gl.shaderSource(sh, source)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh)
    return null
  }
  return sh
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function createSimTarget(gl, w, h) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)

  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
  if (ok) {
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.bindTexture(gl.TEXTURE_2D, null)

  if (!ok) {
    gl.deleteFramebuffer(fbo)
    gl.deleteTexture(tex)
    return null
  }
  return { tex, fbo, w, h }
}

/**
 * 全站鼠标滑动 3D 柔性凹陷与丝滑雾化尾调层（4 子步各向同性高斯扩散 + 平均曲率半月高光浮雕）
 */
export default function TactileCursorIndent({ theme = 'dark' }) {
  const canvasRef = useRef(null)
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const reduce =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduce) return undefined

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    })
    if (!gl) return undefined

    const extFloat =
      gl.getExtension('EXT_color_buffer_float') ||
      gl.getExtension('EXT_color_buffer_half_float')
    gl.getExtension('OES_texture_half_float_linear')
    if (!extFloat) return undefined

    const simProg = createProgram(gl, VS_QUAD, FS_SIM)
    const dispProg = createProgram(gl, VS_QUAD, FS_DISPLAY)
    if (!simProg || !dispProg) return undefined

    const vao = gl.createVertexArray()

    const simUniforms = {
      uPrev: gl.getUniformLocation(simProg, 'uPrev'),
      uTexel: gl.getUniformLocation(simProg, 'uTexel'),
      uAspect: gl.getUniformLocation(simProg, 'uAspect'),
      uMode: gl.getUniformLocation(simProg, 'uMode'),
      uDecayH: gl.getUniformLocation(simProg, 'uDecayH'),
      uDecayW: gl.getUniformLocation(simProg, 'uDecayW'),
      uP0: gl.getUniformLocation(simProg, 'uP0'),
      uPCtrl: gl.getUniformLocation(simProg, 'uPCtrl'),
      uP1: gl.getUniformLocation(simProg, 'uP1'),
      uRadius: gl.getUniformLocation(simProg, 'uRadius'),
      uWakeDepth: gl.getUniformLocation(simProg, 'uWakeDepth'),
      uHeadDepth: gl.getUniformLocation(simProg, 'uHeadDepth'),
    }

    const dispUniforms = {
      uField: gl.getUniformLocation(dispProg, 'uField'),
      uRes: gl.getUniformLocation(dispProg, 'uRes'),
      uSimTexel: gl.getUniformLocation(dispProg, 'uSimTexel'),
      uMoveDir: gl.getUniformLocation(dispProg, 'uMoveDir'),
      uTheme: gl.getUniformLocation(dispProg, 'uTheme'),
      uAcid: gl.getUniformLocation(dispProg, 'uAcid'),
    }

    let vw = window.innerWidth || 1440
    let vh = window.innerHeight || 900
    let dpr = 1
    let width = 1
    let height = 1
    let aspect = vw / vh
    let simW = 288
    let simH = 180
    let targetA = null
    let targetB = null

    const destroyTargets = () => {
      if (targetA) {
        gl.deleteFramebuffer(targetA.fbo)
        gl.deleteTexture(targetA.tex)
        targetA = null
      }
      if (targetB) {
        gl.deleteFramebuffer(targetB.fbo)
        gl.deleteTexture(targetB.tex)
        targetB = null
      }
    }

    const resize = () => {
      vw = Math.max(1, window.innerWidth || 1440)
      vh = Math.max(1, window.innerHeight || 900)
      aspect = vw / vh
      dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      width = Math.max(1, Math.round(vw * dpr))
      height = Math.max(1, Math.round(vh * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }

      const nextSimH = 232
      const nextSimW = Math.max(128, Math.round(nextSimH * aspect))
      if (!targetA || !targetB || simW !== nextSimW || simH !== nextSimH) {
        destroyTargets()
        simW = nextSimW
        simH = nextSimH
        targetA = createSimTarget(gl, simW, simH)
        targetB = createSimTarget(gl, simW, simH)
      }
    }
    resize()
    if (!targetA || !targetB) {
      destroyTargets()
      return undefined
    }

    const pointer = {
      tx: 0.5,
      ty: 0.5,
      x: 0.5,
      y: 0.5,
      vx: 0,
      vy: 0,
      dirX: -0.82,
      dirY: 0.57,
      initialized: false,
      isDown: false,
      glideEnergy: 0,
      headPressure: 0,
      activeRemainSec: 0,
    }

    let rafId = 0
    let lastTs = 0
    let disposed = false

    const wakeLoop = () => {
      pointer.activeRemainSec = 3.0
      if (disposed || rafId) return
      lastTs = 0
      rafId = window.requestAnimationFrame(tick)
    }

    const clearAll = () => {
      for (const t of [targetA, targetB]) {
        if (!t) continue
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo)
        gl.viewport(0, 0, t.w, t.h)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }

    const tick = (now) => {
      if (disposed || !targetA || !targetB) return
      const dt = lastTs ? Math.min(0.045, (now - lastTs) / 1000) : 0.016
      lastTs = now

      const prevX = pointer.x
      const prevY = pointer.y
      const prevVx = pointer.vx
      const prevVy = pointer.vy

      /* 二阶临界阻尼弹簧跟随：兼顾指尖柔顺弹性与无折角贝塞尔切线 */
      const omega = 32.0
      const ax = (pointer.tx - pointer.x) * (omega * omega) - pointer.vx * (2.0 * omega)
      const ay = (pointer.ty - pointer.y) * (omega * omega) - pointer.vy * (2.0 * omega)
      pointer.vx += ax * dt
      pointer.vy += ay * dt
      pointer.x += pointer.vx * dt
      pointer.y += pointer.vy * dt

      const dx = (pointer.x - prevX) * aspect
      const dy = pointer.y - prevY
      const dLen = Math.hypot(dx, dy)
      if (dLen > 0.00018) {
        const dirBlend = 1 - Math.exp(-dt * 14.0)
        pointer.dirX += (dx / dLen - pointer.dirX) * dirBlend
        pointer.dirY += (dy / dLen - pointer.dirY) * dirBlend
        const dn = Math.hypot(pointer.dirX, pointer.dirY) || 1
        pointer.dirX /= dn
        pointer.dirY /= dn
      }

      const ctrlX = prevX + prevVx * dt * 0.5
      const ctrlY = prevY + prevVy * dt * 0.5

      const stepSpeed = dLen / Math.max(dt, 0.004)
      const targetGlide = Math.min(1.0, stepSpeed * 0.95)

      const glideRate =
        targetGlide > pointer.glideEnergy
          ? 1 - Math.exp(-dt * 11.0)
          : 1 - Math.exp(-dt * 2.2)
      pointer.glideEnergy += (targetGlide - pointer.glideEnergy) * glideRate

      const targetHead = pointer.isDown
        ? 0.88
        : Math.min(0.82, pointer.glideEnergy * 0.86)
      const headRate =
        targetHead > pointer.headPressure
          ? 1 - Math.exp(-dt * 11.0)
          : 1 - Math.exp(-dt * 3.2)
      pointer.headPressure += (targetHead - pointer.headPressure) * headRate

      if (pointer.headPressure > 0.01 || pointer.glideEnergy > 0.01) {
        pointer.activeRemainSec = 1.8
      } else {
        pointer.activeRemainSec -= dt
      }

      if (pointer.activeRemainSec <= 0) {
        clearAll()
        rafId = 0
        return
      }

      const decayH = Math.exp(-dt * 10.5)
      const decayW = Math.exp(-dt * 2.45)
      const radiusNorm = Math.max(0.036, Math.min(0.048, 38 / vh))
      const wakeDepth = pointer.glideEnergy * 0.38 + (pointer.isDown ? 0.14 : 0)
      const headDepth = pointer.headPressure * 0.78

      gl.disable(gl.BLEND)
      gl.useProgram(simProg)
      gl.bindVertexArray(vao)
      gl.uniform2f(simUniforms.uTexel, 1 / simW, 1 / simH)
      gl.uniform1f(simUniforms.uAspect, aspect)
      gl.uniform1f(simUniforms.uDecayH, decayH)
      gl.uniform1f(simUniforms.uDecayW, decayW)
      gl.uniform2f(simUniforms.uP0, prevX, prevY)
      gl.uniform2f(simUniforms.uPCtrl, ctrlX, ctrlY)
      gl.uniform2f(simUniforms.uP1, pointer.x, pointer.y)
      gl.uniform1f(simUniforms.uRadius, radiusNorm)
      gl.uniform1f(simUniforms.uWakeDepth, wakeDepth)
      gl.uniform1f(simUniforms.uHeadDepth, headDepth)

      gl.viewport(0, 0, simW, simH)
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform1i(simUniforms.uPrev, 0)

      /* Sub-step 0: targetA -> targetB（压痕注入 + 第一轮扩散） */
      gl.bindFramebuffer(gl.FRAMEBUFFER, targetB.fbo)
      gl.bindTexture(gl.TEXTURE_2D, targetA.tex)
      gl.uniform1i(simUniforms.uMode, 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      /* Sub-steps 1..3: 连续三轮 9 点各向同性高斯羽化扩散 (B->A, A->B, B->A) */
      gl.uniform1i(simUniforms.uMode, 1)

      gl.bindFramebuffer(gl.FRAMEBUFFER, targetA.fbo)
      gl.bindTexture(gl.TEXTURE_2D, targetB.tex)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      gl.bindFramebuffer(gl.FRAMEBUFFER, targetB.fbo)
      gl.bindTexture(gl.TEXTURE_2D, targetA.tex)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      gl.bindFramebuffer(gl.FRAMEBUFFER, targetA.fbo)
      gl.bindTexture(gl.TEXTURE_2D, targetB.tex)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      /* Display Pass: 全屏渲染丝绒柔光箱凹陷与雾化尾调 */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)

      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(dispProg)
      gl.bindTexture(gl.TEXTURE_2D, targetA.tex)
      gl.uniform1i(dispUniforms.uField, 0)
      gl.uniform2f(dispUniforms.uRes, width, height)
      gl.uniform2f(dispUniforms.uSimTexel, 1 / simW, 1 / simH)
      gl.uniform2f(dispUniforms.uMoveDir, pointer.dirX, pointer.dirY)
      gl.uniform1f(dispUniforms.uTheme, themeRef.current === 'cream' ? 1 : 0)
      gl.uniform1f(
        dispUniforms.uAcid,
        document.documentElement.hasAttribute('data-on-acid') ? 1 : 0
      )
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindVertexArray(null)

      rafId = window.requestAnimationFrame(tick)
    }

    const toUv = (clientX, clientY) => [
      clientX / Math.max(1, vw),
      1.0 - clientY / Math.max(1, vh),
    ]

    const updateFromClient = (clientX, clientY, freshStroke = false) => {
      const [ux, uy] = toUv(clientX, clientY)
      if (!pointer.initialized || freshStroke) {
        pointer.x = ux
        pointer.y = uy
        pointer.px = ux
        pointer.py = uy
        pointer.ppx = ux
        pointer.ppy = uy
        pointer.vx = 0
        pointer.vy = 0
        pointer.initialized = true
      }
      pointer.tx = ux
      pointer.ty = uy
      wakeLoop()
    }

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return
      updateFromClient(e.clientX, e.clientY, false)
    }

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch') return
      pointer.isDown = true
      updateFromClient(e.clientX, e.clientY, false)
    }

    const onPointerUp = () => {
      pointer.isDown = false
      wakeLoop()
    }

    const onTouchStart = (e) => {
      const t = e.touches?.[0]
      if (!t) return
      pointer.isDown = true
      /* 每次手指重新落屏视为独立新笔触，避免两次跨屏点按之间拉出连线 */
      updateFromClient(t.clientX, t.clientY, true)
    }

    const onTouchMove = (e) => {
      const t = e.touches?.[0]
      if (!t) return
      pointer.isDown = true
      updateFromClient(t.clientX, t.clientY, false)
    }

    const onTouchEnd = () => {
      pointer.isDown = false
      pointer.initialized = false
      wakeLoop()
    }

    const onPointerLeave = () => {
      pointer.isDown = false
    }

    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    document.addEventListener('mouseleave', onPointerLeave)

    return () => {
      disposed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      document.removeEventListener('mouseleave', onPointerLeave)
      destroyTargets()
      gl.deleteVertexArray(vao)
      gl.deleteProgram(simProg)
      gl.deleteProgram(dispProg)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="tactile-indent-canvas"
      aria-hidden="true"
    />
  )
}
