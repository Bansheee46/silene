import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { hasFx, overload, onOverloadToggle, overloadRunning } from '../../lib/overload';
import { budget } from '../../silene/runtime';

const VERTEX = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAGMENT = (octaves: number) => `
#define OCTAVES ${octaves}
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < OCTAVES; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float t = u_time * 0.055;

  vec2 q = vec2(fbm(uv * 1.35 + t), fbm(uv * 1.35 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(
    fbm(uv * 1.5 + 3.4 * q + vec2(1.7, 9.2) + t * 0.7),
    fbm(uv * 1.5 + 3.4 * q + vec2(8.3, 2.8) - t * 0.5)
  );
  float f = fbm(uv * 1.4 + 4.0 * r);

  vec3 col = vec3(0.018, 0.018, 0.035);
  col = mix(col, vec3(0.16, 0.05, 0.28), clamp(f * f * 2.6, 0.0, 1.0));
  col = mix(col, vec3(0.03, 0.12, 0.18), clamp(length(q) * 0.9, 0.0, 1.0));
  col = mix(col, vec3(0.38, 0.92, 0.22), clamp(r.x * r.x * 0.65, 0.0, 0.42));

  float md = length(uv - u_mouse);
  col += vec3(0.12, 0.3, 0.1) * (0.018 / (md * md + 0.02));

  col *= 1.0 - 0.6 * dot(uv, uv);
  col *= 0.94 + 0.06 * sin(gl_FragCoord.y * 1.7);
  col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.03;

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function PlasmaCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasFx('plasma')) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) {
      canvas.classList.add('plasma--fallback');
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT(overload.plasmaOctaves));
    if (!vs || !fs) {
      canvas.classList.add('plasma--fallback');
      return;
    }

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.classList.add('plasma--fallback');
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_res');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const mouse = { x: 0, y: 0 };
    const start = performance.now();

    let currentDpr = 0;
    const resize = () => {
      // The canvas is stretched by CSS, so the backing store can be cheaper
      // than the display size without changing what the visitor sees.
      currentDpr = Math.min(overload.dpr, budget.tier.dprCap);
      canvas.width = Math.floor(window.innerWidth * currentDpr);
      canvas.height = Math.floor(window.innerHeight * currentDpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const onMove = (e: PointerEvent) => {
      mouse.x = (e.clientX - window.innerWidth / 2) / window.innerHeight;
      mouse.y = (window.innerHeight / 2 - e.clientY) / window.innerHeight;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove);

    let frame = 0;
    const render = (now: number) => {
      if (!overloadRunning()) return;

      // T0: no GPU work at all — a static CSS-gradient poster stands in for
      // the plasma. This is the "brick phone" contract.
      if (budget.tier.id === 0) {
        canvas.classList.add('plasma--fallback');
        if (!reduced) frame = requestAnimationFrame(render);
        return;
      }
      canvas.classList.remove('plasma--fallback');
      if (budget.tier.dprCap < currentDpr) resize();

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      const time = reduced ? 3.2 : (now - start) / 1000;

      // Only the last full-screen fbm pass is ever visible. Spending GPU time
      // on the earlier ones is pure waste on a constrained device.
      // Blending is disabled, so only the final pass ever reaches the screen.
      // All earlier passes were pure GPU waste — one pass at every tier.
      const passes = 1;
      for (let pass = 0; pass < passes; pass++) {
        gl.uniform1f(uTime, time + pass * 1.37);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!reduced) frame = requestAnimationFrame(render);
    };
    frame = requestAnimationFrame(render);
    const off = onOverloadToggle(() => {
      if (overloadRunning() && !reduced) frame = requestAnimationFrame(render);
    });

    return () => {
      cancelAnimationFrame(frame);
      off();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, [reduced]);

  return <canvas className="plasma" ref={canvasRef} aria-hidden="true" />;
}
